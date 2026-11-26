const dashboardMain = document.getElementById('user-dashboard-main');
const dashboardHomeMarkup = dashboardMain?.innerHTML;
const dashboardNav = document.querySelector('nav[data-active-classes]');
if (dashboardNav && !dashboardNav.querySelector('a[href="/location-search"]')) {
  const link = document.createElement('a');
  link.href = '/location-search';
  link.textContent = 'Tìm nơi nộp';
  link.className = 'h-9 px-space-md flex items-center text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface rounded font-label-lg text-label-lg transition-colors';
  dashboardNav.append(link);
}
const dashboardActiveClasses = dashboardNav?.dataset.activeClasses.split(/\s+/) ?? [];
const dashboardNavLinks = dashboardNav
  ? [...dashboardNav.querySelectorAll('[data-path]')].map((link) => ({
      link,
      markup: [...link.classList]
        .filter((className) => !dashboardActiveClasses.includes(className))
        .join(' '),
      path: link.dataset.path
    }))
  : [];

let applicationViewPromise;
let activeContentView = 'tong-quan-ho-so';
let applicationInteractionsLoaded = false;

const applicationColorClasses = {
  'bg-primary': 'bg-red-700',
  'bg-primary-container': 'bg-red-900',
  'bg-primary-hover': 'bg-red-800',
  'hover:bg-primary-hover': 'hover:bg-red-800',
  'text-primary': 'text-red-700',
  'text-primary-container': 'text-red-900',
  'hover:text-primary': 'hover:text-red-700',
  'border-primary': 'border-red-700',
  'text-secondary': 'text-slate-600',
  'text-on-surface': 'text-slate-900',
  'text-on-surface-variant': 'text-slate-600',
  'bg-surface-panel': 'bg-white',
  'bg-surface-subtle': 'bg-slate-50',
  'border-border-subtle': 'border-slate-200',
  'text-state-success': 'text-green-700',
  'bg-state-success': 'bg-green-600',
  'text-tertiary-fixed': 'text-amber-400'
};

function setActiveNavigation(activePath = 'tong-quan-ho-so') {
  dashboardNavLinks.forEach(({ link, markup, path }) => {
    link.className = markup;
    const isCurrent = path === activePath;

    if (isCurrent) {
      link.classList.add(...dashboardActiveClasses);
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

function recolorApplicationMarkup(root) {
  root.querySelectorAll('[class]').forEach((element) => {
    [...element.classList].forEach((className) => {
      const replacement = applicationColorClasses[className];
      if (replacement) {
        element.classList.remove(className);
        element.classList.add(replacement);
      }
    });
  });
}

async function loadApplicationView() {
  if (!applicationViewPromise) {
    applicationViewPromise = fetch('/api/application-submission-view')
      .then(async (response) => {
        if (!response.ok) throw new Error('Không tải được nội dung nộp hồ sơ.');
        const documentPage = new DOMParser().parseFromString(await response.text(), 'text/html');
        const submissionMain = documentPage.getElementById('application-submission-main');
        const successModal = documentPage.getElementById('success-modal');
        const interactions = documentPage.querySelector('script[data-application-interactions]');

        if (!submissionMain || !successModal || !interactions) {
          throw new Error('Nội dung nộp hồ sơ chưa sẵn sàng.');
        }

        return {
          content: submissionMain.innerHTML,
          modal: successModal.outerHTML,
          interactions: interactions.textContent
        };
      })
      .catch((error) => {
        applicationViewPromise = undefined;
        throw error;
      });
  }

  return applicationViewPromise;
}

// Hiệu ứng (tia vàng khi bấm, bìa hồ sơ khi tạo xong) chỉ tải lúc trình duyệt rảnh, sau khi form đã hiện.
function enhanceApplicationWhenIdle() {
  const run = () => {
    if (!document.querySelector('link[href="/motion-kit.css"]')) {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = '/motion-kit.css';
      document.head.append(css);
    }
    import('/motion-kit.js').then(({ enhanceSubmission }) => enhanceSubmission(dashboardMain)).catch(() => {});
  };
  // Chờ 2 giây cho form dựng xong rồi mới tải, để không tranh CPU với lúc hiện form.
  setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 3000 }) : run()), 2000);
}

async function showApplicationView() {
  if (!dashboardMain) return;

  activeContentView = 'nop-ho-so-truc-tuyen';
  document.title = 'Tạo hồ sơ - AI Legal Assistant';
  setActiveNavigation('document-storages'); // trang Tạo hồ sơ mở từ Mẫu đơn, không có mục riêng trên navbar
  dashboardMain.innerHTML = '<div class="mx-auto max-w-7xl px-4 py-12 text-center text-slate-600">Đang mở biểu mẫu nộp hồ sơ...</div>';

  try {
    const view = await loadApplicationView();
    dashboardMain.innerHTML = `<div class="mx-auto w-full max-w-7xl px-4 py-6 lg:px-8">${view.content}</div>${view.modal}`;
    recolorApplicationMarkup(dashboardMain);
    activeContentView = 'nop-ho-so-truc-tuyen';

    if (!applicationInteractionsLoaded) {
      const script = document.createElement('script');
      script.textContent = view.interactions;
      document.body.append(script);
      applicationInteractionsLoaded = true;
    }
    enhanceApplicationWhenIdle();

    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (error) {
    dashboardMain.innerHTML = `<div role="alert" class="mx-auto max-w-7xl px-4 py-12 text-center text-red-700">${error.message}</div>`;
    activeContentView = 'nop-ho-so-truc-tuyen';
  }
}

function showDashboardView() {
  if (!dashboardMain || activeContentView === 'tong-quan-ho-so') return;
  if (window.location.pathname !== '/user-dashboard') {
    window.location.assign('/user-dashboard');
    return;
  }
  dashboardMain.innerHTML = dashboardHomeMarkup;
  activeContentView = 'tong-quan-ho-so';
  document.title = 'Tổng quan hồ sơ - AI Legal Assistant';
  setActiveNavigation('tong-quan-ho-so');
  // Khung HTML vừa được thay lại: báo user-dashboard-data.js điền dữ liệu thật.
  window.dispatchEvent(new Event('user-dashboard:shown'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.addEventListener('click', (event) => {
  const dashboardLink = event.target.closest('a[href="/user-dashboard"]');
  if (dashboardLink && dashboardMain && activeContentView !== 'tong-quan-ho-so') {
    event.preventDefault();
    showDashboardView();
  }
});

// Tải sớm, song song với khung form: module form, danh mục thủ tục và mẫu đơn cần mở.
// Script form gọi lại đúng các hàm này nên dùng chung request đang chạy / kết quả đã nhớ.
function prefetchApplicationData() {
  ['/field-rules.js', '/form-renderer.js', '/form-blocks.js'].forEach((url) => import(url).catch(() => {}));
  const params = new URLSearchParams(window.location.search);
  const templateId = params.get('template');
  const requested = String(params.get('procedure') || params.get('templateId') || '').trim().toUpperCase();
  const templates = import('/form-template-service.js').then((m) => m.formTemplates);
  if (templateId) templates.then((api) => api.getPublished(templateId)).catch(() => {});
  import('/auth-api.js').then(async ({ fetchProcedures }) => {
    const lists = await Promise.all(['land', 'business'].map((domain) => fetchProcedures(domain).catch(() => [])));
    const procedure = lists.flat().find((item) => String(item.code || '').toUpperCase() === requested);
    if (procedure?.form_template_id) (await templates).getPublished(procedure.form_template_id).catch(() => {});
  }).catch(() => {});
}

if (window.location.pathname === '/application-submission') {
  prefetchApplicationData();
  showApplicationView();
}
