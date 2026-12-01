// Trang Thông báo hệ thống: soạn và xem thông báo đã gửi.
// Nội dung chỉ render bằng textContent / createElement.
import { formatUpperFullName, protectPage } from '/auth-api.js';
import { apiRequest, withQuery, createBroadcast, fetchBroadcasts } from '/support-api.js';
import { AUDIENCE_LABELS, PRIORITY_LABELS } from '/support-catalog.js';

await protectPage(['admin']);

const $ = (id) => document.getElementById(id);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
};
const formatTime = (iso) => (iso ? new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '');
const LINKS = {
  '': 'Không gắn liên kết', '/document-storages': 'Mẫu đơn', '/user-dashboard': 'Tổng quan hồ sơ', '/location-search': 'Tìm nơi nộp',
  '/chatbox': 'Hỗ trợ trực tuyến', '/support': 'Trung tâm hỗ trợ', '/lawyer-registration': 'Đăng ký luật sư', '/dashboard': 'Trang quản trị'
};
const STATUS = { queued: 'Đang xếp hàng', sending: 'Đang gửi', sent: 'Đã gửi', cancelled: 'Đã hủy', failed: 'Gửi lỗi' };
const ROLE_NAMES = { citizen: 'Người dùng', lawyer: 'Luật sư', admin: 'Quản trị viên' };

const form = $('ab-form');
const dialog = $('ab-dialog');
const submitBtn = form.querySelector('button[type="submit"]');
const state = { page: 1, draft: null, listSeq: 0, submitting: false };

let toastTimer;
const toast = (message) => {
  const box = $('as-toast');
  box.textContent = message;
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.hidden = true; }, 4000);
};

const card = (b) => {
  const box = el('div', 'ab-card');
  const meta = el('div', 'as-meta');
  let targetLabel = AUDIENCE_LABELS[b.audience] || b.audience || 'Tất cả';
  const labels = b.stats?.recipient_labels;
  if (b.stats?.recipient_count && b.stats.recipient_count > 1) {
    targetLabel = Array.isArray(labels) && labels.length
      ? `${b.stats.recipient_count} người nhận (${labels.slice(0, 2).join(', ')}${labels.length > 2 ? ', …' : ''})`
      : `${b.stats.recipient_count} người nhận cụ thể`;
  } else if (Array.isArray(labels) && labels.length === 1) {
    targetLabel = labels[0];
  } else if (b.recipient_id) {
    targetLabel = b.recipient_id;
  }
  meta.append(el('span', `as-pill as-pill--${b.status || 'draft'}`, STATUS[b.status] || 'Bản nháp'), el('span', 'as-kind', `Gửi tới: ${targetLabel}`));
  if (b.priority && b.priority !== 'normal') meta.append(el('span', `as-priority as-priority--${b.priority}`, PRIORITY_LABELS[b.priority]));
  box.append(meta, el('strong', 'ab-card-title', b.title), el('p', 'ab-card-body', b.content));
  const foot = [];
  if (b.sent_at) foot.push(`Gửi lúc: ${formatTime(b.sent_at)}`);
  else if (!b.status) foot.push('Gửi ngay khi xác nhận');
  if (b.action_url && b.action_url !== '/') foot.push(`Mở trang: ${LINKS[b.action_url] || b.action_url}`);
  if (b.read_count !== undefined) foot.push(`${b.read_count} người đã đọc`);
  box.append(el('span', 'ab-card-foot', foot.join(' · ')));
  return box;
};

async function loadList() {
  const seq = ++state.listSeq;
  try {
    const data = await fetchBroadcasts({ status: $('ab-status').value, page: state.page, page_size: 10 });
    if (seq !== state.listSeq) return;
    $('ab-stat-sent').textContent = data.summary?.sent ?? data.items.filter((b) => b.status === 'sent').length;
    $('ab-empty').textContent = data.items.length ? '' : 'Chưa có thông báo nào.';
    $('ab-list').replaceChildren(...data.items.map((b) => {
      const li = el('li', 'ab-item');
      li.dataset.id = b.id;
      li.append(card(b));
      return li;
    }));
    const { page, total_pages: pages } = data.pagination || { page: 1, total_pages: 1 };
    $('ab-pager').hidden = pages <= 1;
    $('ab-page').textContent = `Trang ${page}/${pages}`;
    $('ab-prev').disabled = page <= 1;
    $('ab-next').disabled = page >= pages;
  } catch (error) {
    if (seq !== state.listSeq) return;
    $('ab-empty').textContent = error.backendMessage || 'Không tải được danh sách thông báo.';
  }
}

const setError = (id, message) => {
  $(id).textContent = message;
  $(id).hidden = !message;
};

// Quản lý người nhận cụ thể (1 hoặc nhiều người)
const selectedRecipients = new Map(); // id -> user object
let lastAudience = 'all';
let searchTimer;
let searchVersion = 0;

const input = $('ab-recipient');
const results = $('ab-recipient-results');
const status = $('ab-recipient-status');
const audienceChoices = $('ab-audience-choices');
const audienceNote = $('ab-audience-note');
const recipientSelected = $('ab-recipient-selected');
const recipientChips = $('ab-recipient-chips');
const recipientCount = $('ab-recipient-count');
const audienceRadios = form.querySelectorAll('[name="audience"]');

function updateAudienceAvailability() {
  const hasSpecificRecipients = selectedRecipients.size > 0;
  if (hasSpecificRecipients) {
    audienceRadios.forEach((radio) => {
      radio.disabled = true;
      radio.checked = false;
    });
    if (audienceChoices) audienceChoices.classList.add('is-disabled');
    if (audienceNote) {
      audienceNote.hidden = false;
      audienceNote.textContent = `Đang chọn ${selectedRecipients.size} người nhận cụ thể (3 tùy chọn nhóm bên trên đã bị vô hiệu hóa).`;
    }
  } else {
    audienceRadios.forEach((radio) => {
      radio.disabled = false;
      if (radio.value === (lastAudience || 'all')) {
        radio.checked = true;
      }
    });
    if (audienceChoices) audienceChoices.classList.remove('is-disabled');
    if (audienceNote) {
      audienceNote.hidden = true;
      audienceNote.textContent = '';
    }
  }
}

function renderRecipientChips() {
  recipientChips.replaceChildren();
  if (selectedRecipients.size === 0) {
    recipientSelected.hidden = true;
    updateAudienceAvailability();
    return;
  }

  recipientSelected.hidden = false;
  recipientCount.textContent = `Đã chọn ${selectedRecipients.size} người nhận cụ thể`;

  for (const [id, user] of selectedRecipients.entries()) {
    const chip = el('div', 'ab-chip');
    const roleVi = ROLE_NAMES[user.role] || user.role || 'Người dùng';
    const label = el('span', null, `${formatUpperFullName(user.full_name) || user.email} (${user.email} · ${roleVi})`);
    const removeBtn = el('button', 'ab-chip-remove', '✕');
    removeBtn.type = 'button';
    removeBtn.title = 'Bỏ chọn người này';
    removeBtn.addEventListener('click', () => {
      selectedRecipients.delete(id);
      renderRecipientChips();
      input.focus();
    });
    chip.append(label, removeBtn);
    recipientChips.append(chip);
  }

  updateAudienceAvailability();
}

function clearAllRecipients() {
  selectedRecipients.clear();
  renderRecipientChips();
  clearSearch();
  input.value = '';
}

function clearSearch() {
  searchVersion += 1;
  clearTimeout(searchTimer);
  results.replaceChildren();
  results.hidden = true;
  status.textContent = '';
}

function addRecipient(user) {
  selectedRecipients.set(user.id, user);
  clearSearch();
  input.value = '';
  renderRecipientChips();
  input.focus();
}

input.addEventListener('input', () => {
  clearSearch();
  const keyword = input.value.trim();
  if (!keyword) return;
  const version = searchVersion;
  searchTimer = setTimeout(async () => {
    status.textContent = 'Đang tìm người nhận…';
    try {
      const data = await apiRequest('GET', withQuery('/api/users', {
        q: keyword, status: 'active', page: 1, page_size: 10
      }));
      if (version !== searchVersion) return;
      const users = data.items || [];
      results.replaceChildren(...users.map((user) => {
        const li = el('li');
        const roleVi = ROLE_NAMES[user.role] || user.role || 'Người dùng';
        const isAdded = selectedRecipients.has(user.id);
        const button = el('button', 'as-button', `${formatUpperFullName(user.full_name) || user.email} · ${user.email} · ${roleVi}${isAdded ? ' (Đã chọn)' : ''}`);
        button.type = 'button';
        if (isAdded) {
          button.disabled = true;
        } else {
          button.addEventListener('click', () => addRecipient(user));
        }
        li.append(button);
        return li;
      }));
      results.hidden = users.length === 0;
      status.textContent = users.length ? '' : 'Không tìm thấy người nhận.';
    } catch (error) {
      if (version !== searchVersion) return;
      results.hidden = true;
      status.textContent = error.backendMessage || 'Không tìm được người nhận.';
    }
  }, 250);
});

$('ab-recipient-clear-all').addEventListener('click', () => {
  clearAllRecipients();
  input.focus();
});

audienceRadios.forEach((radio) => radio.addEventListener('change', () => {
  if (radio.checked) {
    lastAudience = radio.value;
  }
}));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = $('ab-title-input').value.trim();
  const content = $('ab-content').value.trim();

  let titleError = '';
  if (!title) titleError = 'Hãy nhập tiêu đề.';
  else if (title.length < 5) titleError = 'Tiêu đề phải có ít nhất 5 ký tự.';

  let contentError = '';
  if (!content) contentError = 'Hãy nhập nội dung.';
  else if (content.length < 10) contentError = 'Nội dung phải có ít nhất 10 ký tự.';

  setError('ab-title-error', titleError);
  setError('ab-content-error', contentError);
  setError('ab-form-error', '');

  if (titleError || contentError) {
    if (titleError) $('ab-title-input').focus();
    else $('ab-content').focus();
    return;
  }
  if (input.value.trim() && selectedRecipients.size === 0) {
    setError('ab-form-error', 'Hãy chọn người nhận trong danh sách gợi ý hoặc xóa ô tìm kiếm.');
    input.focus();
    return;
  }

  const hasSpecific = selectedRecipients.size > 0;
  if (hasSpecific) {
    const ids = Array.from(selectedRecipients.keys());
    const firstUser = selectedRecipients.values().next().value;
    state.draft = {
      title,
      content,
      audience: 'all',
      priority: form.elements.priority.value,
      channels: ['in_app'],
      action_url: null,
      recipient_ids: ids,
      ...(ids.length === 1 ? { recipient_id: ids[0] } : {})
    };
    $('ab-dialog-title').textContent = 'Xác nhận gửi thông báo';
    const firstRecipientLabel = formatUpperFullName(firstUser.full_name) || firstUser.email;
    $('ab-dialog-note').textContent = ids.length === 1
      ? `Tài khoản ${firstRecipientLabel} (${firstUser.email}) sẽ nhận được thông báo này trong chuông thông báo.`
      : `${ids.length} tài khoản người nhận cụ thể đã chọn sẽ nhận được thông báo này trong chuông thông báo.`;
    $('ab-confirm').textContent = 'Gửi thông báo';
    const labels = Array.from(selectedRecipients.values()).map((u) => formatUpperFullName(u.full_name) || u.email || u.id);
    $('ab-preview').replaceChildren(card({
      ...state.draft,
      recipient_id: ids.length === 1 ? firstRecipientLabel : `${ids.length} người nhận cụ thể`,
      stats: { recipient_count: ids.length, recipient_labels: labels }
    }));
  } else {
    state.draft = {
      title,
      content,
      audience: form.elements.audience.value,
      priority: form.elements.priority.value,
      channels: ['in_app'],
      action_url: null
    };
    $('ab-dialog-title').textContent = 'Xác nhận gửi thông báo';
    $('ab-dialog-note').textContent = `${AUDIENCE_LABELS[state.draft.audience]} sẽ thấy thông báo này trong chuông thông báo.`;
    $('ab-confirm').textContent = 'Gửi thông báo';
    $('ab-preview').replaceChildren(card(state.draft));
  }

  dialog.showModal();
});

dialog.addEventListener('close', async () => {
  const send = dialog.returnValue === 'send';
  dialog.returnValue = '';
  if (!send || !state.draft || state.submitting) return;
  state.submitting = true;
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Đang gửi…';
  }
  try {
    const created = await createBroadcast(state.draft);
    toast('Đã gửi thông báo thành công.');
    clearAllRecipients();
    form.reset();
    state.draft = null;
    state.page = 1;
    if ($('ab-status')) $('ab-status').value = '';

    // Cập nhật ngay lập tức vào khung "Đã tạo"
    if (created && created.id) {
      $('ab-empty').textContent = '';
      const existing = $('ab-list').querySelector(`[data-id="${created.id}"]`);
      if (!existing) {
        const li = el('li', 'ab-item');
        li.dataset.id = created.id;
        li.append(card(created));
        $('ab-list').prepend(li);
        const currentSent = parseInt($('ab-stat-sent').textContent, 10) || 0;
        $('ab-stat-sent').textContent = String(currentSent + 1);
      }
    }

    window.dispatchEvent(new Event('ai-legal:notifications-refresh'));
    await loadList();
  } catch (error) {
    const detail = error.details?.[0];
    setError('ab-form-error', detail?.message || error.backendMessage || 'Chưa gửi được thông báo, vui lòng thử lại.');
  } finally {
    state.submitting = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Xem trước và gửi';
    }
  }
});
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close('cancel'); });

$('ab-status').addEventListener('change', () => { state.page = 1; loadList(); });
$('ab-prev').addEventListener('click', () => { state.page -= 1; loadList(); });
$('ab-next').addEventListener('click', () => { state.page += 1; loadList(); });
loadList();
