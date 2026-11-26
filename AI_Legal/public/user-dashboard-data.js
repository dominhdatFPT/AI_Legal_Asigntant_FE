// Điền dữ liệu thật cho trang tổng quan của người dùng (citizen/lawyer).
// Mọi dữ liệu lấy từ Backend theo token đăng nhập; trang không chứa số liệu cứng.
// Trang chỉ hiện loại hồ sơ và thời gian tạo, không hiện chi tiết đơn của người dùng.
import {
  escapeHtml,
  fetchCurrentUser,
  fetchMyApplications,
  fetchMyCitizenProfile,
  fetchProcedureNames
} from '/auth-api.js';

const PAGE_SIZE = 10;
const state = { page: 1, domain: '', q: '' };

const $ = (selector) => document.querySelector(selector);

const formatDateTime = (iso) => (iso
  ? new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  : '—');

const errorBox = (message, retryId) =>
  `<div role="alert" class="flex flex-col items-start gap-space-xs text-error font-body-sm text-body-sm">${escapeHtml(message)}<button type="button" id="${retryId}" class="text-primary font-semibold hover:underline">Thử lại</button><button type="button" class="rui-link" data-report="quick" data-report-feature="USER_DASHBOARD" data-report-reason="QE_CANNOT_LOAD">Báo lỗi</button></div>`;

// Trang 1 khi không lọc: bảng và số mẫu đơn đã tạo dùng chung 1 request.
let dashboardPromise = null;
let featuredObserver = null;
let formsCountFrame = 0;

function renderFormsCreatedCount(total) {
  const count = $('#forms-created-count');
  if (!count) return;
  cancelAnimationFrame(formsCountFrame);
  if (!total) {
    count.textContent = '';
    return;
  }

  const format = (value) => `(${Math.round(value).toLocaleString('vi-VN')})`;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    count.textContent = format(total);
    return;
  }

  const startedAt = performance.now();
  const duration = 560;
  const tick = (now) => {
    const progress = Math.min(1, (now - startedAt) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    count.textContent = format(total * eased);
    if (progress < 1) formsCountFrame = requestAnimationFrame(tick);
  };
  formsCountFrame = requestAnimationFrame(tick);
}

function loadDashboardData() {
  if (!dashboardPromise) dashboardPromise = fetchMyApplications({ pageSize: PAGE_SIZE });
  return dashboardPromise;
}

const scheduleIdle = (callback) => {
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(callback, { timeout: 1200 });
  } else {
    setTimeout(callback, 120);
  }
};

// "hôm nay" / "2 ngày trước" cho thẻ hồ sơ gần nhất
const relativeDay = (iso) => {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return days < 1 ? 'hôm nay' : new Intl.RelativeTimeFormat('vi', { numeric: 'auto' }).format(-days, 'day');
};

// Hồ sơ chỉ là lịch sử tạo: thẻ này nhắc hồ sơ vừa làm và dẫn sang tìm nơi nộp.
function renderLatest(item) {
  const box = $('#latest-application');
  if (!box) return;
  $('.next-panel')?.classList.toggle('has-latest', Boolean(item));
  if (!item) { box.innerHTML = ''; return; }
  box.innerHTML = `
    <div class="latest-app__info">
      <span class="latest-app__eyebrow">Hồ sơ gần nhất</span>
      <strong class="latest-app__name">${escapeHtml(item.procedure_name || item.procedure_code || 'Hồ sơ')}</strong>
      <span class="latest-app__time">Tạo ${escapeHtml(relativeDay(item.created_at))} · ${formatDateTime(item.created_at)}</span>
    </div>
    <div class="latest-app__actions">
      <a class="latest-app__btn latest-app__btn--primary" href="/location-search"><span class="material-symbols-outlined" aria-hidden="true">location_on</span>Tìm nơi nộp</a>
    </div>`;
}

async function renderSummary() {
  const box = $('#next-action');
  try {
    const applications = await loadDashboardData();
    if (box === $('#next-action')) {
      const total = applications?.pagination?.total || 0;
      renderFormsCreatedCount(total);
      renderLatest(applications?.items?.[0]);
    }
  } catch {
    if (box === $('#next-action')) renderLatest(null);
  }

  // Trì hoãn kiểm tra nhắc cập nhật CCCD sang lúc rảnh; ưu tiên dùng cờ has_citizen_profile từ /users/me để khỏi gọi thêm request.
  scheduleIdle(async () => {
    if (box !== $('#next-action')) return;
    try {
      const user = await fetchCurrentUser();
      if (box !== $('#next-action')) return;
      const missingProfile = typeof user?.has_citizen_profile === 'boolean'
        ? !user.has_citizen_profile
        : !(await fetchMyCitizenProfile());
      if (box !== $('#next-action')) return;
      box.innerHTML = missingProfile
        ? `<h2 class="font-title-lg text-title-lg text-on-surface font-bold">Việc tiếp theo: cập nhật thông tin CCCD</h2>
          <p class="font-body-sm text-body-sm text-on-surface-variant">Thông tin này được điền sẵn vào đơn, nên bạn cần cập nhật trước khi tạo hồ sơ.</p>
          <a class="h-11 px-space-md rounded-lg transition-all flex items-center justify-center font-title-sm text-title-sm whitespace-nowrap bg-primary-container text-on-primary hover:bg-primary" href="/detail-information">Cập nhật thông tin</a>`
        : '';
      $('.next-panel')?.classList.toggle('has-action', missingProfile);
    } catch {
      // Không tải được thông tin CCCD thì không báo là thiếu.
    }
  });
}

function clearTableFilters() {
  state.domain = '';
  state.q = '';
  state.page = 1;
  $('#domain-filter').value = '';
  $('#dashboard-search-input').value = '';
  renderTable();
}

// Người chưa có hồ sơ: 3 bước thay cho bảng trống.
const FIRST_STEPS = `
  <div class="first-steps">
    <div class="folder-float" data-folder-float>
      <div class="folder-float__items">
        <a class="folder-float__item" href="/form-library"><span class="folder-float__drift"><b>1</b>Chọn thủ tục</span></a>
        <a class="folder-float__item" href="/application-submission"><span class="folder-float__drift"><b>2</b>Điền đơn</span></a>
        <a class="folder-float__item" href="/location-search"><span class="folder-float__drift"><b>3</b>Tìm nơi nộp</span></a>
      </div>
      <div class="folder-float__folder">
        <span class="folder-float__back" aria-hidden="true"></span>
        <span class="folder-float__paper" aria-hidden="true"></span>
        <span class="folder-float__front" aria-hidden="true"><span class="folder-float__label">Hồ sơ của bạn</span><span class="folder-float__sub">Chưa có hồ sơ nào</span></span>
        <button type="button" class="folder-float__trigger" aria-expanded="false" aria-label="Hồ sơ của bạn: xem 3 bước làm hồ sơ đầu tiên"></button>
      </div>
    </div>
    <p class="first-steps__lead">Bạn chưa tạo hồ sơ nào. Làm hồ sơ đầu tiên chỉ với 3 bước:</p>
    <ol class="first-steps__list">
      <li><span class="first-steps__num">1</span><strong>Chọn thủ tục</strong><span>Ví dụ sang tên sổ đỏ, mở hộ kinh doanh.</span></li>
      <li><span class="first-steps__num">2</span><strong>Điền đơn cùng trợ lý AI</strong><span>Thông tin CCCD được điền sẵn, chỗ nào chưa rõ thì hỏi trợ lý.</span></li>
      <li><span class="first-steps__num">3</span><strong>Tìm nơi nộp</strong><span>Xem cơ quan tiếp nhận gần bạn và cách đi tới đó.</span></li>
    </ol>
    <a class="first-steps__cta" href="/application-submission">Bắt đầu tạo hồ sơ <span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></a>
  </div>`;

async function renderTable() {
  const body = $('#my-applications-body');
  try {
    const { page, domain, q } = state;
    const filtered = Boolean(domain || q);
    const res = !filtered && page === 1
      ? await loadDashboardData()
      : await fetchMyApplications({ domain, q, page, pageSize: PAGE_SIZE });
    const items = res.items || [];
    const total = res.pagination?.total || 0;

    body.innerHTML = items.length
      ? items.map((item) => {
        const official = item.procedure_name || item.procedure_code || 'Hồ sơ';
        const everyday = EVERYDAY_NAMES[item.procedure_code];
        return `
        <tr class="app-row hover:bg-surface-container-low transition-colors">
          <td class="py-space-md px-space-md"><span class="app-name">${escapeHtml(everyday || official)}</span>${everyday ? `<span class="app-official">${escapeHtml(official)}</span>` : ''}
            <button type="button" class="rui-link font-body-sm text-body-sm text-on-surface-variant font-normal" data-report="ticket" data-report-category="PROCEDURE" data-report-target-type="procedure_record" data-report-target-id="${escapeHtml(item.id || item.code || '')}" data-report-heading="Báo cáo vấn đề hồ sơ">Báo cáo vấn đề</button></td>
          <td class="py-space-md px-space-md whitespace-nowrap text-right">${formatDateTime(item.created_at)}</td>
        </tr>`;
      }).join('')
      : `<tr><td class="py-space-lg px-space-md text-center text-on-surface-variant" colspan="2">${
          filtered
            ? 'Không có hồ sơ phù hợp. <button type="button" id="table-clear-filters" class="text-primary font-semibold hover:underline">Xóa bộ lọc</button>'
            : FIRST_STEPS
        }</td></tr>`;

    $('#table-clear-filters')?.addEventListener('click', clearTableFilters);
    if (!items.length && !filtered) {
      import('/folder-float.js').catch(() => {});
    }

    const totalPages = Math.ceil(total / PAGE_SIZE) || 1;
    const from = total ? (page - 1) * PAGE_SIZE + 1 : 0;
    const to = Math.min(page * PAGE_SIZE, total);
    $('#my-applications-range').parentElement.classList.toggle('hidden', !total);
    $('#my-applications-range').textContent = `Hiển thị ${from} - ${to} trong tổng số ${total} hồ sơ`;
    $('#my-applications-page').textContent = `${page} / ${totalPages}`;
    $('#my-applications-prev').disabled = page <= 1;
    $('#my-applications-next').disabled = page >= totalPages;
  } catch {
    body.innerHTML = `<tr><td class="py-space-lg px-space-md" colspan="2">${errorBox('Không tải được hồ sơ, thử lại sau.', 'table-retry')}</td></tr>`;
    $('#table-retry').addEventListener('click', () => {
      dashboardPromise = null;
      renderTable();
    });
  }
}

// Thủ tục người dân hay làm nhất, hiện trước trong "Thủ tục bắt đầu nhanh".
const FEATURED_CODES = ['DD-001', 'DD-004', 'HKD-001', 'DN-004'];

// Tên đời thường; thủ tục không có trong bảng thì giữ tên chính thức.
const EVERYDAY_NAMES = {
  'DD-001': 'Sang tên sổ đỏ khi mua bán đất',
  'DD-002': 'Đổi sổ đỏ bị rách, hư hỏng',
  'DD-003': 'Tách hoặc gộp thửa đất',
  'DD-004': 'Làm sổ đỏ lần đầu',
  'DD-005': 'Làm lại sổ đỏ bị mất',
  'DD-006': 'Nhận thừa kế, tặng cho đất',
  'DD-008': 'Chuyển đất nông nghiệp sang đất ở',
  'DD-010': 'Thế chấp sổ đỏ để vay vốn',
  'DD-011': 'Giải chấp sổ đỏ',
  'HKD-001': 'Mở hộ kinh doanh',
  'HKD-002': 'Đổi thông tin hộ kinh doanh',
  'DN-003': 'Thành lập công ty cổ phần',
  'DN-004': 'Thành lập công ty TNHH',
  'DN-005': 'Thành lập doanh nghiệp tư nhân',
  'DN-009': 'Giải thể doanh nghiệp'
};

// Ưu tiên FEATURED_CODES, thiếu thì lấy thêm thủ tục có tên đời thường, rồi tới các thủ tục còn lại.
const pickFeatured = (all) => {
  const picks = FEATURED_CODES.map((code) => all.find((p) => p.code === code)).filter(Boolean);
  const rest = all.filter((p) => !picks.includes(p))
    .sort((a, b) => (b.code in EVERYDAY_NAMES) - (a.code in EVERYDAY_NAMES));
  return [...picks, ...rest].slice(0, 4);
};

const procedureIcon = (p) => (p.domain === 'land' ? 'landscape' : String(p.code).startsWith('HKD') ? 'storefront' : 'apartment');

async function renderFeatured() {
  const box = $('#featured-procedures');
  if (!box) return;
  try {
    // Gọi 1 request gọn nhẹ /domains/all/names thay vì 2 request đầy đủ land + business
    const allProcedures = await fetchProcedureNames('all').catch(() => []);
    if (box !== $('#featured-procedures')) return;
    const picks = pickFeatured(allProcedures);
    box.innerHTML = picks.length
      ? `<div class="quick-grid">${picks.map((procedure) => {
        const everyday = EVERYDAY_NAMES[procedure.code];
        return `
        <a class="quick-card" href="/application-submission?procedure=${encodeURIComponent(procedure.code)}">
          <span class="quick-card__icon material-symbols-outlined" aria-hidden="true">${procedureIcon(procedure)}</span>
          <span class="quick-card__text">
            <span class="quick-card__name">${escapeHtml(everyday || procedure.name)}</span>
            ${everyday ? `<span class="quick-card__meta">${escapeHtml(procedure.name)}</span>` : ''}
          </span>
          <span class="quick-card__arrow material-symbols-outlined" aria-hidden="true">arrow_forward</span>
        </a>`;
      }).join('')}</div>`
      : '<p class="font-body-sm text-body-sm text-on-surface-variant">Chưa có thủ tục nào.</p>';
  } catch {
    box.innerHTML = errorBox('Không tải được danh mục thủ tục.', 'featured-retry');
    $('#featured-retry')?.addEventListener('click', renderFeatured);
  }
}

function observeFeatured() {
  const box = $('#featured-procedures');
  if (!box) return;
  featuredObserver?.disconnect();
  if (!('IntersectionObserver' in window)) {
    renderFeatured();
    return;
  }
  featuredObserver = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      featuredObserver?.disconnect();
      featuredObserver = null;
      renderFeatured();
    }
  }, { rootMargin: '150px 0px' });
  featuredObserver.observe(box);
}

// Gắn sự kiện mỗi lần khung tổng quan được vẽ lại (user-dashboard-navigation.js thay lại HTML gốc).
function render() {
  if (!$('#my-applications-body')) return; // đang ở màn hình tạo hồ sơ
  $('#domain-filter').value = state.domain;
  $('#domain-filter').addEventListener('change', (event) => {
    state.domain = event.target.value;
    state.page = 1;
    renderTable();
  });
  $('#my-applications-prev').addEventListener('click', () => { state.page -= 1; renderTable(); });
  $('#my-applications-next').addEventListener('click', () => { state.page += 1; renderTable(); });

  // Mỗi lần khung được vẽ lại phải lấy dữ liệu mới, vì có thể vừa tạo thêm hồ sơ ở màn hình tạo hồ sơ.
  dashboardPromise = null;
  renderSummary();
  renderTable();
  observeFeatured();

  const searchBtn = $('#dashboard-search-btn');
  const searchInput = $('#dashboard-search-input');
  if (searchBtn && !searchBtn.dataset.bound) {
    searchBtn.dataset.bound = 'true';
    searchBtn.addEventListener('click', handleSearch);
  }
  if (searchInput && !searchInput.dataset.bound) {
    searchInput.dataset.bound = 'true';
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleSearch();
    });
  }
}

// Ô tìm ở đầu trang tìm mẫu đơn (như trang Mẫu đơn), không lọc bảng hồ sơ.
// domain/procedure rỗng để bỏ bộ lọc cũ trang Mẫu đơn còn nhớ trong sessionStorage.
const handleSearch = () => {
  const q = $('#dashboard-search-input').value.trim();
  window.location.href = q
    ? `/document-storages?${new URLSearchParams({ q, domain: '', procedure: '', page: '1' })}`
    : '/document-storages';
};

// Ô "Hỏi trợ lý AI": mở khung chat AI (admin-ai-chat.js) và gửi luôn câu hỏi.
const askAi = (question) => {
  const q = String(question || '').trim();
  if (!q) { $('#ask-ai-input')?.focus(); return; }
  document.dispatchEvent(new CustomEvent('admin-ai:open', { detail: { prompt: q, send: true } }));
  if ($('#ask-ai-input')) $('#ask-ai-input').value = '';
};
document.addEventListener('submit', (event) => {
  if (event.target.id !== 'ask-ai-form') return;
  event.preventDefault();
  askAi($('#ask-ai-input')?.value);
});
document.addEventListener('click', (event) => {
  const chip = event.target.closest('[data-ask]');
  if (chip) askAi(chip.dataset.ask);
});

window.addEventListener('user-dashboard:shown', render);
render();
