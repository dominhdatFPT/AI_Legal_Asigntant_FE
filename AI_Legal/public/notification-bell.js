// Chuông thông báo trên header: user-header (người dân, luật sư) và admin-topbar (quản trị viên).
// Theo thiết kế PHẦN 10.3: GET /api/notifications (before, limit), /unread-count, PATCH /{id}/read, POST /read-all,
// DELETE /{id}, SSE /stream; mất realtime thì hỏi lại số chưa đọc mỗi 60 giây.
import { apiRequest, withQuery, fetchReportSummary, seedReportSummaryCache, setPendingReportSummary } from '/support-api.js';
import { fetchCurrentUser } from '/auth-api.js';
import { openAuthenticatedEventSource } from '/auth-stream.js';

const PAGE = 10;
const POLL_MS = 60000;
const BELL = 'M12 3a6 6 0 0 0-6 6v3.5L4.5 15v1.5h15V15L18 12.5V9a6 6 0 0 0-6-6Zm-2 15.5a2 2 0 0 0 4 0';
const ICONS = {
  flag: 'M5 21V4m0 0h11l-2 4 2 4H5',
  document: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Zm0 0v5h5M9 13h6M9 17h4',
  campaign: 'M4 10v4h3l7 4V6l-7 4H4Zm14-1.5a4.5 4.5 0 0 1 0 7',
  check: 'M12 3l7 3v5c0 4.6-3 8.5-7 10-4-1.5-7-5.4-7-10V6l7-3Zm-3 9 2 2 4-4',
  alert: 'M12 4 2.5 20h19L12 4Zm0 6v4m0 3v.5',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 8v5m0-8v.5'
};
const ICON_ALIASES = {
  'file-text': 'document',
  'file-check': 'check',
  'clipboard-check': 'check',
  award: 'check',
  'check-circle': 'check',
  'shield-check': 'check',
  'file-x': 'alert',
  'alert-circle': 'alert',
  'alert-triangle': 'alert',
  'alert-octagon': 'alert',
  'x-circle': 'alert',
  trash: 'alert',
  megaphone: 'campaign',
  bell: 'info'
};

const svg = (d, size) => {
  const ns = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(ns, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('width', size);
  icon.setAttribute('height', size);
  icon.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.8');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  icon.append(path);
  return icon;
};
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
};
const safeHref = (item) => {
  const url = item?.action_url;
  if (typeof url !== 'string' || !url.startsWith('/') || url.startsWith('//')) return null;
  if (item?.event_type === 'broadcast.published' && url === '/') return null;
  return url;
};
const timeAgo = (iso) => {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (!Number.isFinite(minutes)) return '';
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} giờ trước`;
  if (minutes < 60 * 48) return 'Hôm qua';
  return new Date(iso).toLocaleDateString('vi-VN');
};
const formatFullTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('vi-VN');
};

// ---------------------------------------------------------------- Nguồn dữ liệu
function createSource() {
  return {
    mode: { api: 'full', local: false },
    fetchPage: (before, beforeId) => apiRequest('GET', withQuery('/api/notifications', {
      limit: PAGE,
      before,
      before_id: beforeId,
      ...(before ? { include_unread_count: false } : {})
    })),
    unreadCount: async () => {
      const data = await apiRequest('GET', '/api/notifications/unread-count');
      return data.count ?? data.unread_count;
    },
    markRead: (item) => apiRequest('PATCH', `/api/notifications/${encodeURIComponent(item.id)}/read`),
    hide: (item) => apiRequest('DELETE', `/api/notifications/${encodeURIComponent(item.id)}`),
    canHide: () => true,
    markAll: () => apiRequest('POST', '/api/notifications/read-all')
  };
}

// ---------------------------------------------------------------- Giao diện
// Dữ liệu thông báo riêng tư chỉ giữ trong RAM của tab (không lưu nội dung vào sessionStorage/localStorage).
function mount(root, role, source) {
  if (root.dataset.mounted) return;
  root.dataset.mounted = 'true';
  const openOnMount = root.dataset.openOnMount === 'true';
  delete root.dataset.openOnMount;
  delete root.dataset.placeholder;
  root.replaceChildren();
  try { sessionStorage.removeItem('ai_legal_notif_cache_v1'); } catch {}

  let items = [];
  let hasMore = false;
  let nextBefore = null;
  let nextBeforeId = null;
  let unread = 0;
  let loading = true;
  let loadError = '';
  let markingAll = false;
  const seen = new Set();

  const button = el('button', 'nbell-button');
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'true');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', `nbell-panel-${role}`);
  const badge = el('span', 'nbell-badge');
  badge.setAttribute('aria-hidden', 'true');
  button.append(svg(BELL, 20), badge);

  const panel = el('section', 'nbell-panel');
  panel.id = `nbell-panel-${role}`;
  panel.setAttribute('aria-label', 'Thông báo');
  panel.hidden = true;
  const head = el('div', 'nbell-head');
  const markAll = el('button', 'nbell-mark-all', 'Đánh dấu đã đọc hết');
  markAll.type = 'button';
  head.append(el('h2', 'nbell-title', 'Thông báo'), markAll);
  const list = el('ul', 'nbell-list');
  const more = el('button', 'nbell-more', 'Xem thêm');
  more.type = 'button';
  panel.append(head, list, more);
  const live = el('p', 'nbell-live');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  root.append(button, panel, live);
  root.hidden = false;

  const renderBadge = () => {
    badge.textContent = unread > 99 ? '99+' : String(unread);
    badge.hidden = unread === 0;
    button.setAttribute('aria-label', unread ? `Thông báo, ${unread} chưa đọc` : 'Thông báo');
    markAll.disabled = markingAll || unread === 0;
  };

  const render = () => {
    renderBadge();
    more.hidden = !hasMore;
    list.replaceChildren();
    if (loading && !items.length) {
      list.append(el('li', 'nbell-empty', 'Đang tải thông báo…'));
      return;
    }
    if (loadError && !items.length) {
      const errLi = el('li', 'nbell-empty nbell-error');
      const retry = el('button', 'nbell-retry', 'Thử lại');
      retry.type = 'button';
      retry.addEventListener('click', () => { void refreshSafely({ announce: false }); });
      errLi.append(el('span', '', loadError), retry);
      list.append(errLi);
      return;
    }
    if (!items.length) {
      list.append(el('li', 'nbell-empty', 'Chưa có thông báo nào.'));
      return;
    }
    for (const item of items) {
      const prioClass = item.priority === 'critical' ? ' is-critical' : (item.priority === 'high' ? ' is-high' : '');
      const li = el('li', `nbell-item${item.is_read ? '' : ' is-unread'}${prioClass}`);
      const href = safeHref(item);
      const action = el(href ? 'a' : 'button', 'nbell-link');
      if (href) action.href = href; else action.type = 'button';
      const iconName = ICONS[item.icon] ? item.icon : (ICON_ALIASES[item.icon] || 'info');
      const icon = el('span', `nbell-icon nbell-icon--${iconName}`);
      icon.append(svg(ICONS[iconName], 18));
      const text = el('span', 'nbell-text');
      const titleRow = el('span', 'nbell-item-head');
      titleRow.append(el('strong', 'nbell-item-title', item.title));
      if (item.priority === 'critical' || item.priority === 'high') {
        titleRow.append(el('span', `nbell-priority-badge nbell-priority-badge--${item.priority}`, item.priority === 'critical' ? 'Khẩn cấp' : 'Cao'));
      }
      const timeEl = el('span', 'nbell-time', timeAgo(item.created_at));
      const fullTime = formatFullTime(item.created_at);
      if (fullTime) timeEl.setAttribute('title', fullTime);
      text.append(titleRow, el('span', 'nbell-item-body', item.message), timeEl);
      action.append(icon, text);
      if (!item.is_read) {
        const dot = el('span', 'nbell-dot');
        dot.setAttribute('aria-label', 'Chưa đọc');
        action.append(dot);
      }
      action.addEventListener('click', (event) => {
        if (item.is_read) return;
        item.is_read = true;
        unread = Math.max(0, unread - 1);
        const request = source.markRead(item).catch(() => {});
        const modifiedClick = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
        if (href && !modifiedClick) {
          event.preventDefault();
          renderBadge();
          setOpen(false);
          Promise.race([request, new Promise((resolve) => setTimeout(resolve, 600))])
            .finally(() => { window.location.href = href; });
        } else {
          render();
        }
      });
      li.append(action);
      if (source.canHide(item)) {
        const hide = el('button', 'nbell-hide');
        hide.type = 'button';
        hide.setAttribute('aria-label', `Ẩn thông báo: ${item.title}`);
        hide.append(svg('M6 6l12 12M18 6 6 18', 14));
        hide.addEventListener('click', async () => {
          hide.disabled = true;
          try {
            await source.hide(item);
          } catch (error) {
            if (error?.status !== 404) {
              hide.disabled = false;
              live.textContent = 'Không ẩn được thông báo, vui lòng thử lại.';
              return;
            }
          }
          items = items.filter((n) => n !== item);
          if (!item.is_read) unread = Math.max(0, unread - 1);
          render();
          button.focus();
        });
        li.append(hide);
      }
      list.append(li);
    }
  };

  // Thông báo khẩn cho admin (vd. báo cáo bảo mật): rung chuông + toast đỏ (thiết kế mục A1).
  const alertCritical = (fresh) => {
    if (role !== 'admin') return;
    const critical = fresh.find((n) => n.priority === 'critical' && !n.is_read);
    if (!critical) return;
    button.classList.remove('is-ringing');
    void button.offsetWidth;
    button.classList.add('is-ringing');
    let toast = document.querySelector('.nbell-toast');
    if (!toast) {
      toast = el('div', 'nbell-toast');
      toast.setAttribute('role', 'alert');
      document.body.append(toast);
    }
    toast.replaceChildren(el('strong', '', critical.title), el('span', '', critical.message));
    toast.hidden = false;
    clearTimeout(alertCritical.timer);
    alertCritical.timer = setTimeout(() => { toast.hidden = true; }, 8000);
  };

  let refreshInFlight = null;
  let incomingDuringRefresh = [];
  let streamConnected = false;

  const refresh = ({ announce = true } = {}) => {
    if (refreshInFlight) return refreshInFlight;
    if (!items.length) loading = true;
    loadError = '';
    incomingDuringRefresh = [];
    refreshInFlight = (async () => {
      try {
        const page = await source.fetchPage();
        const pageItems = page.items || [];
        const pageIds = new Set(pageItems.map((n) => n.id));
        const pendingExtra = incomingDuringRefresh.filter((n) => !pageIds.has(n.id));
        const fresh = pageItems.filter((n) => !seen.has(n.id));
        pageItems.forEach((n) => seen.add(n.id));
        items = [...pendingExtra, ...pageItems];
        hasMore = Boolean(page.has_more);
        nextBefore = page.next_before ?? null;
        nextBeforeId = page.next_before_id ?? null;
        const extraUnread = pendingExtra.filter((n) => !n.is_read).length;
        unread = typeof page.unread_count === 'number'
          ? page.unread_count + extraUnread
          : items.filter((n) => !n.is_read).length;
        loading = false;
        loadError = '';
        if (page?.report_summary && typeof page.report_summary === 'object') {
          seedReportSummaryCache(page.report_summary);
          applyReportBadge(page.report_summary);
        }
        render();
        if (announce && fresh.length) {
          live.textContent = `Có ${fresh.length} thông báo mới`;
          alertCritical(fresh);
        }
        return page;
      } catch (err) {
        loading = false;
        loadError = 'Không tải được thông báo.';
        render();
        throw err;
      }
    })().finally(() => {
      refreshInFlight = null;
      incomingDuringRefresh = [];
    });
    return refreshInFlight;
  };

  const handleIncoming = (payload) => {
    if (role === 'admin' && (!payload || payload.event_type === 'report.created')) {
      void updateReportBadge({ force: true });
    }
    if (!payload || typeof payload !== 'object' || !payload.id) {
      return refreshSafely();
    }
    if (seen.has(payload.id)) return Promise.resolve();
    seen.add(payload.id);
    const item = { ...payload, is_read: Boolean(payload.is_read) };
    if (refreshInFlight) incomingDuringRefresh.unshift(item);
    items = [item, ...items.filter((n) => n.id !== item.id)];
    if (!item.is_read) unread += 1;
    loading = false;
    loadError = '';
    render();
    live.textContent = `Có 1 thông báo mới: ${item.title || ''}`.trim();
    alertCritical([item]);
    return Promise.resolve();
  };

  more.addEventListener('click', async () => {
    more.disabled = true;
    try {
      const page = await source.fetchPage(nextBefore, nextBeforeId);
      const pageItems = page.items || [];
      pageItems.forEach((n) => seen.add(n.id));
      items = [...items, ...pageItems.filter((n) => !items.some((m) => m.id === n.id))];
      hasMore = Boolean(page.has_more);
      nextBefore = page.next_before ?? null;
      nextBeforeId = page.next_before_id ?? null;
      render();
    } catch {
      live.textContent = 'Không tải thêm được thông báo.';
    } finally {
      more.disabled = false;
    }
  });

  markAll.addEventListener('click', async () => {
    if (markingAll) return;
    markingAll = true;
    renderBadge();
    try {
      await source.markAll(items);
      items.forEach((n) => { n.is_read = true; });
      unread = 0;
    } catch {
      live.textContent = 'Không đánh dấu đã đọc hết được.';
    } finally {
      markingAll = false;
      render();
    }
  });

  // Không để bảng tràn khỏi mép trái màn hình hẹp hoặc đè dưới sidebar admin.
  const keepInView = () => {
    panel.style.right = '0px';
    const rect = panel.getBoundingClientRect?.();
    if (!rect) return;
    const sidebar = document.querySelector?.('.admin-sidebar');
    const sidebarRight = sidebar?.getBoundingClientRect?.().right || 0;
    const minLeft = Math.max(12, sidebarRight + 12);
    if (rect.left < minLeft) panel.style.right = `${rect.left - minLeft}px`;
  };
  const setOpen = (open) => {
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) keepInView();
  };
  button.addEventListener('click', () => setOpen(panel.hidden));
  document.addEventListener('click', (event) => {
    // composedPath: mục vừa bấm có thể đã bị render() gỡ khỏi DOM, root.contains(target) sẽ sai.
    if (!panel.hidden && !event.composedPath().includes(root)) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      setOpen(false);
      button.focus();
    }
  });
  window.addEventListener('resize', () => { if (!panel.hidden) keepInView(); });

  const refreshSafely = (options) => refresh(options).catch(() => render());
  const pollTimer = setInterval(() => {
    if (!document.hidden && !streamConnected) void refreshSafely();
  }, POLL_MS);
  const stopStream = source.mode.api === 'full' && 'EventSource' in window
    ? openAuthenticatedEventSource('/api/notifications/stream', {
      onNotification: handleIncoming,
      onOpen: ({ isReconnect } = {}) => {
        streamConnected = true;
        if (isReconnect) void refreshSafely({ announce: false });
      },
      onClose: () => {
        streamConnected = false;
      }
    })
    : () => {};
  window.addEventListener('ai-legal:session-ended', () => {
    clearInterval(pollTimer);
    stopStream();
    items = [];
    seen.clear();
    unread = 0;
    list.replaceChildren();
    root.hidden = true;
  }, { once: true });
  window.addEventListener('ai-legal:notifications-refresh', () => { void refreshSafely(); });
  render();
  const initialRefresh = refreshSafely({ announce: false });
  if (role === 'admin') {
    setPendingReportSummary(initialRefresh.then((page) => page?.report_summary || null));
  }
  if (openOnMount) {
    setOpen(true);
  }
  return initialRefresh;
}

// Badge "Báo cáo & Hỗ trợ" trên sidebar admin = số báo cáo chờ + đang xem xét (thiết kế mục A2).
function applyReportBadge(summary) {
  const badges = document.querySelectorAll('[data-report-badge]');
  if (!badges.length) return;
  const open = (summary?.pending || 0) + (summary?.in_review || 0);
  badges.forEach((node) => {
    node.textContent = open > 99 ? '99+' : String(open);
    node.hidden = open === 0;
    node.setAttribute('aria-label', `${open} báo cáo chưa xử lý`);
  });
}

async function updateReportBadge(options) {
  const badges = document.querySelectorAll('[data-report-badge]');
  if (!badges.length) return;
  const summary = await fetchReportSummary(options).catch(() => null);
  applyReportBadge(summary);
}

async function init() {
  const roots = document.querySelectorAll('[data-notification-bell]');
  if (!roots.length) return;
  const user = await fetchCurrentUser().catch(() => null);
  if (!user) return; // trang công khai, chưa đăng nhập: không có chuông
  const source = createSource();
  const initialLoads = Array.from(roots, (root) => mount(root, root.dataset.role || user.role, source));
  if (user.role === 'admin') {
    Promise.allSettled(initialLoads).then((results) => {
      const hadSummary = results.some((r) => r.status === 'fulfilled' && r.value?.report_summary);
      if (!hadSummary) void updateReportBadge();
    });
    const badgeTimer = setInterval(() => {
      if (!document.hidden) void updateReportBadge();
    }, POLL_MS);
    const onRefreshBadge = () => { void updateReportBadge({ force: true }); };
    window.addEventListener('ai-legal:notifications-refresh', onRefreshBadge);
    window.addEventListener('ai-legal:session-ended', () => {
      clearInterval(badgeTimer);
      window.removeEventListener('ai-legal:notifications-refresh', onRefreshBadge);
    }, { once: true });
  }
}

init().catch(() => {});
