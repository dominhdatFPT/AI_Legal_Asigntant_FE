import { authRequest, ensureSession, getApiBaseUrl, fetchCurrentUser } from '/auth-api.js';
import { fetchMyReports } from '/support-api.js';
import { openTicket } from '/report-ui.js';
import { createBellToggle } from '/bell-toggle.js';
import { createJellyList } from '/jelly-list.js';
import { createRubberSegment } from '/rubber-segment.js';

const $ = (selector) => document.querySelector(selector);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

const STATUS = {
  waiting: { label: 'Đang chờ', badge: 'cb-pill cb-pill--waiting' },
  in_progress: { label: 'Đang tư vấn', badge: 'cb-pill cb-pill--in_progress' },
  closed: { label: 'Đã kết thúc', badge: 'cb-pill cb-pill--closed' }
};
const CLOSE_REASON = { completed: 'Cuộc tư vấn đã được kết thúc.', expired: 'Cuộc tư vấn đã hết hạn.' };
const SUGGESTIONS = [
  'Thủ tục sang tên sổ đỏ cần những giấy tờ gì?',
  'Đăng ký hộ kinh doanh cá thể nộp ở đâu?',
  'Cách tách thửa đất ở và thời gian giải quyết?',
  'Cần chuẩn bị gì khi chuyển mục đích sử dụng đất?'
];

const icon = (name, className = '') => {
  const span = el('span', className ? `material-symbols-outlined ${className}` : 'material-symbols-outlined', name);
  span.setAttribute('aria-hidden', 'true');
  return span;
};

const state = {
  me: null,
  tab: 'mine', // 'mine' | 'lobby' (chỉ luật sư)
  mine: [],
  lobby: [],
  activeId: null, // null = soạn câu hỏi mới
  messages: [],
  termsAccepted: true,
  termsVersion: ''
};

// ---------------------------------------------------------------- REST
async function api(path, options) {
  const response = await authRequest(path, options);
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.data) {
    const error = payload?.error || {};
    throw Object.assign(new Error(error.message || 'Không kết nối được máy chủ.'), {
      code: error.code || `http-${response.status}`,
      status: response.status
    });
  }
  return payload.data;
}

const showStatus = (message) => {
  const node = $('[data-chat-feedback]');
  node.textContent = message || '';
  node.hidden = !message;
};
const run = async (task) => {
  try {
    showStatus('');
    return await task();
  } catch (error) {
    showStatus(error.message);
    return undefined;
  }
};

// ---------------------------------------------------------------- WebSocket (chỉ để nhận sự kiện)
const sockets = new Map(); // channel → { ws, stop }

async function openChannel(channel, onEvent, onOpen) {
  closeChannel(channel);
  const entry = { ws: null, stopped: false, delay: 1000, refreshed: false, timer: 0, connecting: false };
  sockets.set(channel, entry);
  const retry = () => {
    clearTimeout(entry.timer);
    if (entry.stopped) return;
    entry.timer = setTimeout(() => { void connect(); }, entry.delay);
    entry.delay = Math.min(entry.delay * 2, 30000);
  };
  const connect = async () => {
    if (entry.stopped || entry.connecting) return;
    entry.connecting = true;
    try {
      const session = await ensureSession();
      if (entry.stopped || session.state !== 'ready') return;
      const base = (await getApiBaseUrl()).replace(/^http/, 'ws');
      if (entry.stopped) return;
      const ws = new WebSocket(`${base}/ws/consultations/${channel}`);
      entry.ws = ws;
      ws.onopen = () => {
        entry.delay = 1000;
        Promise.resolve().then(() => onOpen?.()).catch(() => {});
      };
      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          if (message.type !== 'error') onEvent(message);
        } catch { /* ignore malformed messages */ }
      };
      ws.onclose = async (event) => {
        if (entry.stopped) return;
        if (event.code === 4401 && !entry.refreshed) {
          entry.refreshed = true;
          try {
            const renewed = await ensureSession({ force: true, rejectedJti: session.jti });
            if (renewed.state === 'ready') retry();
          } catch { retry(); }
          return;
        }
        if ([4401, 4403, 4404].includes(event.code)) return;
        retry();
      };
    } catch { retry(); }
    finally { entry.connecting = false; }
  };
  void connect();
}

function closeChannel(channel) {
  const entry = sockets.get(channel);
  if (!entry) return;
  entry.stopped = true;
  clearTimeout(entry.timer);
  entry.ws?.close();
  sockets.delete(channel);
}

window.addEventListener('ai-legal:session-ended', () => {
  [...sockets.keys()].forEach(closeChannel);
});

// ---------------------------------------------------------------- Dữ liệu
const lastTime = (c) => c.last_message?.created_at || c.updated_at || c.created_at;
const byRecent = (a, b) => new Date(lastTime(b)) - new Date(lastTime(a));
const active = () => [...state.mine, ...state.lobby].find((c) => c.id === state.activeId) || null;

async function loadMine() {
  const data = await api('/api/consultations?page_size=100');
  state.mine = data.items.sort(byRecent);
  renderList();
  renderHeader();
}
async function loadLobby() {
  if (state.me.role !== 'lawyer') return;
  const data = await api('/api/consultations/lobby?page_size=100');
  state.lobby = data.items.sort(byRecent);
  renderList();
}
let reloadTimer;
const reloadSoon = () => {
  clearTimeout(reloadTimer);
  reloadTimer = setTimeout(() => run(loadMine), 300);
};

function sortMessages() {
  state.messages.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
}

function addMessage(message, { sort = true } = {}) {
  if (message.consultation_id !== state.activeId || state.messages.some((m) => m.id === message.id)) return false;
  if (!message._pending && message.sender_id === state.me?.id) {
    const pendingIdx = state.messages.findIndex((m) => m._pending && m.content === message.content);
    if (pendingIdx !== -1) state.messages.splice(pendingIdx, 1);
  }
  state.messages.push(message);
  if (sort) sortMessages();
  return true;
}

function syncConsultationPreview(c, message) {
  if (!c || !message) return;
  c.last_message = message;
  c.updated_at = message.created_at;
  state.mine.sort(byRecent);
  renderList();
}

async function loadMessages({ after } = {}) {
  const id = state.activeId;
  const query = after ? `&after=${after}` : '';
  const data = await api(`/api/consultations/${id}/messages?limit=100${query}`);
  if (id !== state.activeId) return; // đã chuyển sang cuộc khác
  data.items.forEach((m) => addMessage(m, { sort: false }));
  sortMessages();
  renderMessages();
}

async function markRead(c) {
  if (!c || c.status === 'waiting') return;
  c.unread_count = 0;
  renderList();
  await api(`/api/consultations/${c.id}/read`, { method: 'POST' }).catch(() => {});
}

// ---------------------------------------------------------------- Chọn cuộc tư vấn
async function select(id, { animate = false, skipLoad = false } = {}) {
  const current = active();
  if (id !== null && id === state.activeId && current && (current.status === 'waiting' || sockets.has(id))) {
    return;
  }
  closeChannel(state.activeId);
  state.activeId = id;
  state.messages = [];
  renderList({ animate });
  renderHeader();
  renderMessages();
  if (!id) return;
  const c = active();
  if (!c || c.status === 'waiting') return;
  if (!skipLoad) {
    await run(() => loadMessages());
    markRead(c);
  } else if (c.unread_count > 0) {
    markRead(c);
  }
  let chatOpened = false;
  openChannel(id, onChatEvent, () => {
    if (chatOpened) {
      const lastServerId = state.messages.filter((m) => !m._pending).at(-1)?.id;
      run(() => loadMessages({ after: lastServerId }));
    }
    chatOpened = true;
  });
}

function onChatEvent({ type, data }) {
  const c = active();
  if (!c) return;
  if (type === 'message.created' && addMessage(data)) {
    syncConsultationPreview(c, data);
    renderMessages();
    if (data.sender_id !== state.me.id) markRead(c);
  } else if (type === 'consultation.closed') {
    Object.assign(c, data);
    select(null); // cuộc tư vấn đã kết thúc: đóng tab, không hiển thị nữa
    reloadSoon();
  }
}

function onMeEvent({ type, data }) {
  // Dự phòng khi socket riêng của cuộc tư vấn rớt: addMessage đã chống trùng nên gọi 2 đường vẫn an toàn.
  if (type === 'message.created' && data.consultation_id === state.activeId) {
    onChatEvent({ type, data });
    return;
  }
  if (type === 'consultation.accepted' && data.consultation_id === state.activeId) {
    if (!isAccepting) run(loadMine).then(() => select(state.activeId));
    return;
  }
  reloadSoon();
}

function onLobbyEvent({ type, data }) {
  if (type === 'consultation.created') {
    state.lobby = [data, ...state.lobby.filter((c) => c.id !== data.id)];
  } else if (type === 'consultation.accepted') {
    state.lobby = state.lobby.filter((c) => c.id !== data.consultation_id);
  } else if (type === 'consultation.removed') {
    state.lobby = state.lobby.filter((c) => !data.consultation_ids.includes(c.id));
  }
  renderList();
}

// ---------------------------------------------------------------- Hiển thị
const timeText = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  const sameDay = date.toDateString() === new Date().toDateString();
  return sameDay
    ? new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(date)
    : date.toLocaleDateString('vi-VN');
};

const otherPartyLabel = (c) => (state.me.id === c.citizen_id ? 'Luật sư' : 'Người dân');

const sessionNodes = new Map(); // id -> { item, avatar, name, time, preview, badges }

function createSessionNode(id) {
  const item = el('button', 'chat-session-item jelly-list__item');
  item.type = 'button';
  item.dataset.sessionId = id;
  item.setAttribute('role', 'radio');

  const skin = el('span', 'jelly-list__skin');
  const row = el('div', 'cb-session-row');
  const avatar = el('div', 'cb-avatar');
  const body = el('div', 'cb-session-body');
  const top = el('div', 'cb-session-top');
  const name = el('h3', 'cb-session-name');
  const time = el('span', 'cb-session-time');
  top.append(name, time);
  const preview = el('p', 'cb-session-preview');
  const badges = el('div', 'cb-session-badges');
  body.append(top, preview, badges);
  row.append(avatar, body);
  skin.append(row);
  item.append(skin);

  item.addEventListener('click', (event) => {
    void select(id, { animate: event.detail !== 0 });
  });
  item.addEventListener('keydown', (event) => {
    let next = null;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = sessionJelly?.stepFrom(id, 1);
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = sessionJelly?.stepFrom(id, -1);
    else if (event.key === 'Home') next = sessionJelly?.edge(true);
    else if (event.key === 'End') next = sessionJelly?.edge(false);
    else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      void select(id, { animate: false });
      return;
    }
    if (!next) return;
    event.preventDefault();
    void select(next.key, { animate: false });
    next.el.focus();
  });

  const refs = { item, avatar, name, time, preview, badges };
  sessionNodes.set(id, refs);
  return refs;
}

function renderList({ animate = false } = {}) {
  const list = $('[data-session-list]');
  const query = $('[data-session-search]').value.trim().toLocaleLowerCase('vi');
  const source = state.tab === 'lobby' ? state.lobby : state.mine;
  const items = source.filter((c) => c.status !== 'closed' && c.question.toLocaleLowerCase('vi').includes(query));
  const keepIds = new Set(items.map((c) => c.id));

  for (const [id, refs] of sessionNodes.entries()) {
    if (!keepIds.has(id)) {
      refs.item.remove();
      sessionNodes.delete(id);
    }
  }

  const entries = [];
  items.forEach((c, idx) => {
    const status = STATUS[c.status] || STATUS.closed;
    const isActive = c.id === state.activeId;
    const isCitizenParty = state.tab === 'lobby' || state.me.id === c.lawyer_id;
    const refs = sessionNodes.get(c.id) || createSessionNode(c.id);

    refs.item.classList.toggle('is-active', isActive);
    refs.avatar.className = `cb-avatar ${isCitizenParty ? 'cb-avatar--citizen' : 'cb-avatar--lawyer'}`;
    refs.avatar.textContent = isCitizenParty ? 'ND' : 'LS';
    refs.name.textContent = state.tab === 'lobby'
      ? 'Câu hỏi mới'
      : c.status === 'waiting' ? 'Chờ luật sư nhận' : otherPartyLabel(c);
    refs.time.textContent = timeText(lastTime(c));
    refs.preview.textContent = c.last_message ? c.last_message.content : c.question;

    const badgeNodes = [el('span', status.badge, status.label)];
    if (c.unread_count > 0) badgeNodes.push(el('span', 'cb-unread', String(c.unread_count)));
    refs.badges.replaceChildren(...badgeNodes);

    if (list.children[idx] !== refs.item) {
      list.insertBefore(refs.item, list.children[idx] || null);
    }
    entries.push({ key: c.id, el: refs.item });
  });

  sessionJelly?.sync(entries, state.activeId, { animate });

  $('[data-search-empty]').textContent = state.tab === 'lobby' ? 'Chưa có câu hỏi nào đang chờ.' : 'Chưa có phiên tư vấn nào.';
  $('[data-search-empty]').hidden = items.length > 0;
  lobbySegment?.setValue(state.tab, { animate: false });
}

function renderHeader() {
  const c = active();
  const title = $('[data-chat-title]');
  const sub = $('[data-chat-organization]');
  const badge = $('[data-chat-response]');
  const roomIcon = $('[data-chat-icon]');
  const closeButton = $('[data-chat-close]');
  const accept = $('[data-chat-accept]');
  const composer = $('.chat-composer');
  const textarea = composer.querySelector('textarea');
  const submit = composer.querySelector('button[type="submit"]');

  let composerMode = 'send';
  if (!c) {
    title.textContent = state.me.role === 'lawyer' ? 'Chọn câu hỏi cần tư vấn' : 'Gửi câu hỏi cho luật sư';
    sub.textContent = state.me.role === 'lawyer'
      ? 'Chọn một yêu cầu đang chờ để nhận và trao đổi riêng với người hỏi.'
      : 'Câu hỏi chỉ hiển thị với bạn và luật sư nhận tư vấn.';
    badge.textContent = '';
    badge.className = 'cb-pill';
    badge.dataset.status = '';
    if (roomIcon) roomIcon.textContent = state.me.role === 'lawyer' ? 'chat' : 'edit_note';
    composerMode = state.me.role === 'lawyer' ? 'off' : 'new';
  } else {
    const status = STATUS[c.status] || STATUS.closed;
    title.textContent = c.status === 'waiting' && state.tab === 'lobby'
      ? 'Câu hỏi mới từ người dân'
      : c.status === 'waiting' ? 'Đang chờ luật sư nhận' : otherPartyLabel(c);
    sub.textContent = c.question.length > 90 ? `${c.question.slice(0, 90)}…` : c.question;
    badge.textContent = status.label;
    badge.className = status.badge;
    badge.dataset.status = c.status;
    if (roomIcon) {
      roomIcon.textContent = c.status === 'waiting' ? 'hourglass_top'
        : c.status === 'closed' ? 'check_circle' : 'headset_mic';
    }
    composerMode = c.status === 'in_progress' ? 'send' : 'off';
  }

  closeButton.hidden = !(c && c.status === 'in_progress');
  // Báo cáo bên kia: chỉ khi đã có luật sư nhận (đang tư vấn hoặc đã kết thúc); mỗi cuộc chỉ một báo cáo đang chờ.
  const reportButton = $('[data-chat-report]');
  const canReport = Boolean(c && c.lawyer_id && c.status !== 'waiting');
  const reported = canReport && Boolean(state.reported?.has(c.id));
  reportButton.hidden = !canReport;
  reportButton.disabled = reported;
  reportButton.textContent = reported ? 'Đã báo cáo' : 'Báo cáo';
  const canAccept = c && c.status === 'waiting' && state.tab === 'lobby';
  accept.hidden = !(canAccept || isAccepting);
  if (canAccept && !isAccepting && acceptToggle) {
    acceptToggle.setOn(false, { animate: false });
    acceptToggle.setDisabled(false);
    requestAnimationFrame(() => acceptToggle.measure());
  }
  composer.hidden = canAccept || (!c && state.me.role === 'lawyer');

  textarea.disabled = composerMode === 'off';
  submit.disabled = composerMode === 'off';
  textarea.placeholder = {
    new: 'Nhập câu hỏi cần luật sư tư vấn (Enter để gửi)...',
    send: 'Nhập tin nhắn (Enter để gửi)...',
    off: !c && state.me.role === 'lawyer'
      ? 'Chọn câu hỏi cần tư vấn trong danh sách.'
      : c?.status === 'waiting' ? 'Đang chờ luật sư nhận câu hỏi...' : 'Cuộc tư vấn đã kết thúc.'
  }[composerMode];
  composer.dataset.mode = composerMode;
  $('[data-terms]').hidden = state.termsAccepted;
}

function renderWelcome(history) {
  const isLawyer = state.me.role === 'lawyer';
  const box = el('div', 'cb-welcome');
  const badge = el('div', 'cb-welcome-icon');
  badge.append(icon(isLawyer ? 'chat' : 'headset_mic'));
  const heading = el('h4', '', isLawyer
    ? 'Chọn câu hỏi trong danh sách để bắt đầu tư vấn'
    : 'Đặt câu hỏi trực tuyến cho luật sư');
  const desc = el('p', '', isLawyer
    ? 'Mở tab "Hàng chờ" để xem câu hỏi mới từ người dân hoặc chọn phiên đang trao đổi ở cột bên trái.'
    : 'Mô tả ngắn gọn vướng mắc về đất đai, hộ kinh doanh hoặc thủ tục hành chính ở ô bên dưới. Luật sư phù hợp sẽ tiếp nhận và phản hồi riêng với bạn.');
  box.append(badge, heading, desc);

  if (!isLawyer) {
    const list = el('div', 'cb-suggest-list');
    SUGGESTIONS.forEach((text) => {
      const chip = el('button', 'cb-suggest-chip', text);
      chip.type = 'button';
      chip.addEventListener('click', () => {
        const textarea = $('.chat-composer textarea');
        if (!textarea || textarea.disabled) return;
        textarea.value = text;
        textarea.dispatchEvent(new Event('input'));
        textarea.focus();
      });
      list.append(chip);
    });
    box.append(list);
  }
  history.append(box);
}

function renderWaitingCard(history) {
  const card = el('div', 'cb-waiting-card');
  const top = el('div', 'cb-waiting-top');
  const badge = el('div', 'cb-waiting-badge');
  badge.append(icon('hourglass_top'));
  const textWrap = el('div', 'cb-waiting-text');
  textWrap.append(
    el('h4', '', 'Yêu cầu đang trong hàng chờ tiếp nhận'),
    el('p', '', 'Hệ thống đã chuyển câu hỏi của bạn đến đội ngũ luật sư. Ngay khi có luật sư nhận tư vấn, bạn có thể nhắn tin trực tiếp tại đây và nhận thông báo qua biểu tượng chuông.')
  );
  top.append(badge, textWrap);

  const steps = el('div', 'cb-steps');
  const stepData = [
    { state: 'done', label: 'Đã gửi câu hỏi', dot: '✓' },
    { state: 'active', label: 'Chờ luật sư nhận', dot: '2' },
    { state: 'idle', label: 'Trao đổi trực tiếp', dot: '3' }
  ];
  stepData.forEach((s) => {
    const step = el('div', `cb-step${s.state === 'idle' ? '' : ` cb-step--${s.state}`}`);
    step.append(el('span', 'cb-step-dot', s.dot), el('span', '', s.label));
    steps.append(step);
  });

  card.append(top, steps);
  history.append(card);
}

function renderMessages() {
  const history = $('.chat-history');
  history.replaceChildren();
  const c = active();

  const notice = (text) => {
    history.append(el('div', 'cb-notice', text));
  };

  if (!c) {
    renderWelcome(history);
    return;
  }

  const questionCard = el('div', 'cb-question-card');
  const qHead = el('div', 'cb-question-label');
  qHead.append(el('span', '', 'Câu hỏi tư vấn'), el('span', 'cb-question-time', timeText(c.created_at)));
  questionCard.append(qHead, el('p', 'cb-question-body', c.question));
  history.append(questionCard);

  if (c.status === 'waiting') renderWaitingCard(history);

  const otherInitial = state.me.id === c.citizen_id ? 'LS' : 'ND';
  state.messages.forEach((m) => {
    const mine = m.sender_id === state.me.id;
    const row = el('div', `cb-msg-row ${mine ? 'cb-msg-row--mine' : 'cb-msg-row--other'}`);
    if (!mine) {
      row.append(el('div', `cb-msg-avatar ${otherInitial === 'LS' ? 'cb-avatar--lawyer' : 'cb-avatar--citizen'}`, otherInitial));
    }
    const body = el('div', 'cb-msg-col');
    const meta = el('div', 'cb-msg-meta');
    const name = el('span', 'cb-msg-sender', mine ? 'Bạn' : otherPartyLabel(c));
    const time = el('span', 'cb-msg-time', timeText(m.created_at));
    meta.append(...(mine ? [time, name] : [name, time]));
    const bubble = el('div', `cb-bubble ${mine ? 'cb-bubble--mine' : 'cb-bubble--other'}${m._pending ? ' cb-bubble--pending' : ''}`, m.content);
    body.append(meta, bubble);
    if (m._pending) {
      body.append(el('span', 'cb-msg-status', 'Đang gửi…'));
    }
    if (!mine && m.id) {
      const report = el('button', 'chat-msg-report', 'Báo cáo tin nhắn');
      report.type = 'button';
      report.addEventListener('click', () => reportMessage(m));
      body.append(report);
    }
    row.append(body);
    history.append(row);
  });

  if (c.status === 'closed') notice(CLOSE_REASON[c.close_reason] || 'Cuộc tư vấn đã kết thúc.');
  history.scrollTop = history.scrollHeight;
}

// ---------------------------------------------------------------- Thao tác
async function ensureTerms() {
  if (state.termsAccepted) return true;
  await api('/api/consultations/terms/accept', { method: 'POST', body: { terms_version: state.termsVersion } });
  state.termsAccepted = true;
  renderHeader();
  return true;
}

let isSubmitting = false;

async function submitComposer() {
  if (isSubmitting) return;
  const composer = $('.chat-composer');
  const textarea = composer.querySelector('textarea');
  const submit = composer.querySelector('button[type="submit"]');
  const content = textarea.value.trim();
  if (!content) return;
  const mode = composer.dataset.mode;

  if (mode === 'new') {
    if (!state.termsAccepted) return showStatus('Vui lòng đồng ý điều khoản tư vấn trước khi gửi câu hỏi.');
    isSubmitting = true;
    submit.disabled = true;
    try {
      const created = await api('/api/consultations', { method: 'POST', body: { question: content, source: 'lobby' } });
      textarea.value = '';
      textarea.style.height = '';
      state.mine = [created, ...state.mine];
      state.tab = 'mine';
      await select(created.id);
    } finally {
      isSubmitting = false;
      renderHeader();
    }
  } else if (mode === 'send') {
    const targetId = state.activeId;
    const c = active();
    if (!targetId || !c) return;
    isSubmitting = true;
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const prevLastMessage = c.last_message;
    const prevUpdatedAt = c.updated_at;
    const optimistic = {
      id: tempId,
      consultation_id: targetId,
      sender_id: state.me.id,
      content,
      created_at: new Date().toISOString(),
      _pending: true
    };

    textarea.value = '';
    textarea.style.height = '';
    state.messages.push(optimistic);
    renderMessages();
    syncConsultationPreview(c, optimistic);

    try {
      const message = await api(`/api/consultations/${targetId}/messages`, { method: 'POST', body: { content } });
      if (state.activeId === targetId) {
        const idx = state.messages.findIndex((m) => m.id === tempId);
        if (idx !== -1) state.messages.splice(idx, 1);
        addMessage(message);
        renderMessages();
      }
      syncConsultationPreview(c, message);
    } catch (error) {
      if (state.activeId === targetId) {
        const idx = state.messages.findIndex((m) => m.id === tempId);
        if (idx !== -1) state.messages.splice(idx, 1);
        renderMessages();
        if (!textarea.value) {
          textarea.value = content;
          textarea.dispatchEvent(new Event('input'));
        }
      }
      c.last_message = prevLastMessage;
      c.updated_at = prevUpdatedAt;
      state.mine.sort(byRecent);
      renderList();
      throw error;
    } finally {
      isSubmitting = false;
    }
  }
}

let acceptToggle = null;
let sessionJelly = null;
let lobbySegment = null;
let isAccepting = false;
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

async function acceptActive({ pointer = true } = {}) {
  if (isAccepting) return;
  if (!state.termsAccepted) {
    acceptToggle?.setOn(false, { animate: false });
    return showStatus('Vui lòng đồng ý điều khoản tư vấn trước khi nhận câu hỏi.');
  }
  const targetId = state.activeId;
  if (!targetId) return;
  isAccepting = true;
  acceptToggle?.setDisabled(true);
  acceptToggle?.setOn(true, { animate: true, pointer });
  const waitRing = new Promise((resolve) => setTimeout(resolve, reduceMotion() ? 0 : 350));
  try {
    const [c] = await Promise.all([
      api(`/api/consultations/${targetId}/accept`, { method: 'POST' }),
      waitRing
    ]);
    state.lobby = state.lobby.filter((item) => item.id !== c.id);
    state.mine = [c, ...state.mine.filter((item) => item.id !== c.id)];
    state.tab = 'mine';
    isAccepting = false;
    lobbySegment?.setValue('mine', { animate: true });
    await select(c.id, { skipLoad: true });
  } catch (error) {
    isAccepting = false;
    acceptToggle?.setDisabled(false);
    acceptToggle?.setOn(false, { animate: true, pointer });
    throw error;
  }
}

async function closeActive() {
  if (!window.confirm('Kết thúc cuộc tư vấn này? Sau đó không thể nhắn thêm.')) return;
  const closed = await api(`/api/consultations/${state.activeId}/close`, { method: 'POST' });
  Object.assign(active(), closed);
  await select(null);
  reloadSoon();
}

function bindEvents() {
  const composer = $('.chat-composer');
  const textarea = composer.querySelector('textarea');
  composer.addEventListener('submit', (event) => {
    event.preventDefault();
    run(submitComposer);
  });
  if (textarea) {
    const autoGrow = () => {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 160) + 'px';
    };
    textarea.addEventListener('input', autoGrow);
    textarea.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        composer.requestSubmit();
      }
    });
  }
  $('[data-session-search]').addEventListener('input', () => renderList());
  const newBtn = $('[data-chat-new]');
  let newPopTimer = 0;
  newBtn?.addEventListener('click', (event) => {
    if (!reduceMotion()) {
      clearTimeout(newPopTimer);
      newBtn.classList.remove('is-popping');
      void newBtn.offsetWidth;
      newBtn.classList.add('is-popping');
      newPopTimer = setTimeout(() => newBtn.classList.remove('is-popping'), 520);
    }
    void select(null, { animate: event.detail !== 0 });
    requestAnimationFrame(() => {
      if (textarea && !textarea.disabled) textarea.focus();
    });
  });
  $('[data-chat-close]').addEventListener('click', () => run(closeActive));
  sessionJelly = createJellyList($('[data-session-list]'), {
    swell: 0.032,
    barge: 5,
    shrink: 0.018,
    jelly: 1.15,
    bounce: 0.34,
    stagger: 26,
    stiffness: 540
  });
  acceptToggle = createBellToggle($('[data-chat-accept]'), {
    offLabel: 'Nhận tư vấn',
    onLabel: 'Đã nhận tư vấn',
    size: 'sm',
    radius: 18,
    clapper: true,
    waves: true,
    badge: false,
    revealBounce: 0.12,
    onToggle: ({ pointer }) => run(() => acceptActive({ pointer }))
  });
  $('[data-terms-accept]').addEventListener('click', () => run(ensureTerms));
  $('[data-chat-report]').addEventListener('click', reportConsultation);
  lobbySegment = createRubberSegment($('[data-lobby-tabs]'), {
    items: [
      { value: 'mine', label: 'Của tôi' },
      { value: 'lobby', label: 'Hàng chờ' }
    ],
    defaultValue: state.tab,
    size: 'md',
    radius: 20,
    inset: 4,
    equalSlots: true,
    stretch: 100,
    squash: 3,
    glide: 75,
    draggable: true,
    ariaLabel: 'Bộ lọc phiên tư vấn',
    onChange: async (nextTab) => {
      state.tab = nextTab;
      if (state.tab === 'lobby') await run(loadLobby);
      await select(null);
    }
  });
}

// ---------------------------------------------------------------- Báo cáo người dùng trong cuộc tư vấn
// Thiết kế report PHẦN 5.2: header phòng tư vấn "Báo cáo luật sư" / "Báo cáo người dùng" và "Báo cáo" từng tin nhắn,
// gửi ticket nhóm CONSULTATION (CSL_*) có đối tượng là cuộc tư vấn / tin nhắn. Hộp báo cáo dùng chung ở report-ui.js.
const shortText = (text, max) => (text.length > max ? `${text.slice(0, max)}…` : text);

async function loadReported() {
  const data = await fetchMyReports({ status: 'pending,in_review', kind: 'ticket', page_size: 100 }).catch(() => null);
  state.reported = new Set((data?.items || []).map((r) => r.target_id));
  renderHeader();
}

function reportConsultation() {
  const c = active();
  if (!c) return;
  openTicket({
    category: 'CONSULTATION', target_type: 'consultation', target_id: c.id,
    heading: `Báo cáo ${otherPartyLabel(c).toLowerCase()}`,
    subtitle: `Cuộc tư vấn: "${shortText(c.question, 80)}". Quản trị viên sẽ xem xét, bạn nhận thông báo khi có kết quả.`,
    onSent: () => { state.reported.add(c.id); renderHeader(); }
  });
}

function reportMessage(message) {
  openTicket({
    category: 'CONSULTATION', target_type: 'consultation_message', target_id: message.id,
    heading: 'Báo cáo tin nhắn',
    subtitle: `Tin nhắn: "${shortText(message.content, 80)}"`
  });
}

export async function startChatbox() {
  state.me = await fetchCurrentUser();
  if (!state.me) return;
  state.tab = state.me.role === 'lawyer' ? 'lobby' : 'mine';
  $('[data-lobby-tabs]').hidden = state.me.role !== 'lawyer';
  $('[data-chat-new]').hidden = state.me.role === 'lawyer';
  bindEvents();
  lobbySegment?.setValue(state.tab, { animate: false });
  if (state.me.role === 'lawyer') requestAnimationFrame(() => lobbySegment?.measure());
  renderList();
  renderHeader();
  renderMessages();

  await run(async () => {
    const [terms] = await Promise.all([
      api('/api/consultations/terms'),
      loadMine(),
      state.me.role === 'lawyer' ? loadLobby() : Promise.resolve()
    ]);
    state.termsAccepted = terms.accepted;
    state.termsVersion = terms.version;
    renderHeader();
    const firstConsultation = [...(state.tab === 'lobby' ? state.lobby : []), ...state.mine].find((c) => c.status !== 'closed');
    if (firstConsultation) await select(firstConsultation.id);
  });

  loadReported();
  // Lần mở WS đầu tiên: danh sách vừa được loadMine()/loadLobby() ở trên, chỉ reload khi kết nối lại.
  let meOpened = false;
  openChannel('me', onMeEvent, () => { if (meOpened) reloadSoon(); meOpened = true; });
  if (state.me.role === 'lawyer') {
    let lobbyOpened = false;
    openChannel('lobby', onLobbyEvent, () => { if (lobbyOpened) run(loadLobby); lobbyOpened = true; });
  }
}
