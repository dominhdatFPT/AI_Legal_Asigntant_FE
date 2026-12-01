// Navbar chung: trang được bảo vệ đã gọi protectPage (điền tên, gắn đăng xuất) nên ở đây không làm gì.
// Trang công khai (kho mẫu, xem mẫu) có data-public: tự điền người dùng nếu đã đăng nhập, chưa thì hiện nút Đăng nhập.
// Đồng thời quản lý lazy-load cho report-ui (chỉ tải khi bấm "Báo lỗi" hoặc có lỗi API) và notification-bell
// (hiển thị placeholder ngay, chỉ tải module đầy đủ khi bấm chuông hoặc sau khi trang vẽ xong lúc rảnh).
import { clearSession, confirmLogout, displayName, fetchCurrentUser, roleLabel } from '/auth-api.js';

// Màn hình hẹp: cuộn thanh menu ngang tới mục đang chọn (không cuộn cả trang).
const revealActiveLink = () => {
  const links = document.querySelector('.unav-links');
  const active = links?.querySelector('.is-active');
  if (!active || links.scrollWidth <= links.clientWidth) return;
  links.scrollLeft = active.getBoundingClientRect().left - links.getBoundingClientRect().left + links.scrollLeft
    - (links.clientWidth - active.offsetWidth) / 2;
};
revealActiveLink();
window.addEventListener('load', revealActiveLink, { once: true });

// ---------- Helper nạp stylesheet 1 lần (dùng cho lazy-load report-ui & notification-bell) ----------
const ensureCss = (href) => {
  if (document.querySelector(`link[href="${href}"]`)) return Promise.resolve();
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.onload = resolve;
    link.onerror = resolve;
    document.head.append(link);
  });
};

const readCachedUser = () => {
  try { return JSON.parse(sessionStorage.getItem('ai_legal_user') || 'null'); }
  catch { return null; }
};

// ---------- Lazy-load Report UI (tiết kiệm 4 request: report-ui.css/js, support-api.js, support-catalog.js) ----------
const CRUMB_KEY = 'ai_legal_breadcrumbs';
const pushCrumb = (text) => {
  try {
    const crumbs = JSON.parse(sessionStorage.getItem(CRUMB_KEY) || '[]');
    sessionStorage.setItem(CRUMB_KEY, JSON.stringify([...crumbs, text.slice(0, 60)].slice(-20)));
  } catch {}
};
pushCrumb(`open ${location.pathname}`);

let reportUiPromise = null;
let reportUiReady = false;
const loadReportUi = () => {
  if (!reportUiPromise) {
    reportUiPromise = Promise.all([
      ensureCss('/report-ui.css'),
      import('/report-ui.js')
    ]).then(([, mod]) => {
      reportUiReady = true;
      return mod;
    }).catch((err) => {
      reportUiPromise = null;
      throw err;
    });
  }
  return reportUiPromise;
};

const syncCanReport = (user) => {
  if (['citizen', 'lawyer'].includes(user?.role)) {
    document.documentElement.dataset.canReport = 'true';
    document.documentElement.dataset.reportRole = user.role;
    document.dispatchEvent(new Event('ai-legal:report-ready'));
  } else if (user === null) {
    delete document.documentElement.dataset.canReport;
    delete document.documentElement.dataset.reportRole;
  }
};

const cachedUserOnBoot = readCachedUser();
if (cachedUserOnBoot) syncCanReport(cachedUserOnBoot);

window.addEventListener('ai-legal:user-ready', (event) => {
  syncCanReport(event.detail);
  scheduleBellLoad();
});
window.addEventListener('ai-legal:session-ended', () => syncCanReport(null));

document.addEventListener('click', (event) => {
  if (!reportUiReady) {
    const clickable = event.target.closest?.('button, a, [role="button"]');
    const label = (clickable?.getAttribute('aria-label') || clickable?.textContent || '').replace(/\s+/g, ' ').trim();
    if (label) pushCrumb(`click ${label}`);
  }
  const trigger = event.target.closest?.('[data-report]');
  if (!trigger || reportUiReady || document.documentElement.dataset.canReport !== 'true') return;
  event.preventDefault();
  const d = trigger.dataset;
  const listFrom = (value) => (value ? value.split(',').map((s) => s.trim()).filter(Boolean) : undefined);
  const common = { target_type: d.reportTargetType, target_id: d.reportTargetId };
  void loadReportUi().then((rui) => {
    if (d.report === 'ticket') {
      return rui.openTicket({ ...common, category: d.reportCategory, reasons: listFrom(d.reportReasons), heading: d.reportHeading });
    }
    return rui.openQuickError({ ...common, feature_code: d.reportFeature, action: d.reportAction, reason: d.reportReason });
  }).catch(() => {});
}, true);

window.addEventListener('ai-legal:api-error', (event) => {
  if (reportUiReady || document.documentElement.dataset.canReport !== 'true') return;
  const detail = event.detail;
  void loadReportUi().then(() => {
    window.dispatchEvent(new CustomEvent('ai-legal:api-error', { detail }));
  }).catch(() => {});
});

// ---------- Lazy-load Notification Bell (placeholder tức thì, nạp đầy đủ khi bấm hoặc khi rảnh sau vẽ trang) ----------
const bellRoot = document.querySelector('[data-notification-bell]');
let bellLoaded = false;
let bellPromise = null;

const loadNotificationBell = ({ openAfter = false } = {}) => {
  if (!bellRoot || bellLoaded) return bellPromise || Promise.resolve();
  if (openAfter) bellRoot.dataset.openOnMount = 'true';
  if (!bellPromise) {
    bellPromise = Promise.all([
      ensureCss('/notification-bell.css'),
      import('/notification-bell.js')
    ]).then(() => {
      bellLoaded = true;
    }).catch(() => {
      bellPromise = null;
    });
  }
  return bellPromise;
};

const renderBellPlaceholder = () => {
  if (!bellRoot || bellRoot.dataset.mounted || bellRoot.dataset.placeholder) return;
  bellRoot.dataset.placeholder = 'true';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'nbell-button';
  btn.setAttribute('aria-haspopup', 'true');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-label', 'Thông báo');
  btn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.5L4.5 15v1.5h15V15L18 12.5V9a6 6 0 0 0-6-6Zm-2 15.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const badge = document.createElement('span');
  badge.className = 'nbell-badge';
  badge.setAttribute('aria-hidden', 'true');
  badge.hidden = true;
  btn.append(badge);
  btn.addEventListener('pointerenter', () => { void loadNotificationBell({ openAfter: false }); }, { once: true });
  btn.addEventListener('click', () => { void loadNotificationBell({ openAfter: true }); }, { once: true });
  bellRoot.append(btn);
  bellRoot.hidden = false;
};

let bellScheduled = false;
const scheduleBellLoad = () => {
  if (!bellRoot || bellLoaded) return;
  renderBellPlaceholder();
  if (bellScheduled) return;
  bellScheduled = true;
  const trigger = () => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => { void loadNotificationBell(); }, { timeout: 2500 });
    } else {
      window.setTimeout(() => { void loadNotificationBell(); }, 1200);
    }
  };
  if (document.readyState === 'complete') trigger();
  else window.addEventListener('load', trigger, { once: true });
};

if (cachedUserOnBoot && bellRoot) {
  scheduleBellLoad();
}

// ---------- Trang công khai (header[data-public]) ----------
const header = document.querySelector('header.unav[data-public]');

if (header) {
  const applyAdminNav = () => {
    const brand = header.querySelector('.unav-brand');
    if (brand) brand.href = '/dashboard';
    const accountLink = header.querySelector('[data-account-link]');
    if (accountLink) {
      accountLink.href = '/dashboard';
      accountLink.title = 'Về trang quản trị';
    }
    const navLinks = header.querySelector('.unav-links');
    if (!navLinks || navLinks.dataset.roleNav === 'admin') return;
    navLinks.dataset.roleNav = 'admin';
    const from = new URLSearchParams(location.search).get('from');
    const activePath = (from === 'businessforms' || from === 'business-form-templates')
      ? 'ho-so-ho-kinh-doanh'
      : 'ho-so-dat-dai';
    navLinks.innerHTML = [
      ['tong-quan', '/dashboard', 'Tổng quan'],
      ['ho-so-dat-dai', '/land-form-templates', 'Hồ sơ đất đai'],
      ['ho-so-ho-kinh-doanh', '/business-form-templates', 'Hồ sơ hộ kinh doanh'],
      ['quan-ly-nguoi-dung', '/user-management', 'Quản lý người dùng'],
      ['quan-ly-van-ban-luat', '/admin-legal-documents', 'Quản lý văn bản luật']
    ].map(([p, href, label]) => (
      `<a class="unav-link${p === activePath ? ' is-active' : ''}"${p === activePath ? ' aria-current="page"' : ''} data-path="${p}" href="${href}">${label}</a>`
    )).join('');
  };

  const fromParam = new URLSearchParams(location.search).get('from');
  if (fromParam === 'land-form-templates' || fromParam === 'landforms' || fromParam === 'land-forms' || fromParam === 'businessforms' || fromParam === 'business-form-templates') {
    applyAdminNav();
  }

  const fill = (user) => {
    if (user?.role === 'admin') applyAdminNav();
    const values = { name: displayName(user), role: roleLabel(user.role) };
    header.querySelectorAll('[data-user-field]').forEach((element) => {
      element.textContent = values[element.dataset.userField] ?? '';
    });
  };
  if (cachedUserOnBoot) fill(cachedUserOnBoot);
  const user = await fetchCurrentUser().catch(() => null);
  if (user) {
    fill(user);
    syncCanReport(user);
    scheduleBellLoad();
    header.querySelector('[data-logout]').addEventListener('click', () => confirmLogout(user));
  } else {
    clearSession(); // hết phiên: bỏ tên nhớ tạm
    syncCanReport(null);
    if (bellRoot) bellRoot.hidden = true;
    header.querySelector('[data-account-link]').hidden = true;
    header.querySelector('[data-logout]').hidden = true;
    header.querySelector('.unav-login').hidden = false;
  }
}
