import {
  createAgentConversation,
  deleteAgentConversation,
  fetchCurrentUser,
  getAgentConversation,
  getCachedUserId,
  listAgentConversations,
  sendAgentMessageStream,
  uploadAgentDocument
} from '/auth-api.js';
import {
  NEW_CHAT_SENTINEL,
  clearAllConversationPointers,
  createChatSyncChannel,
  isNotFoundOrForbidden,
  resolveInitialConversation,
  writeConversationPointer
} from '/agent-chat-session.mjs';

const ACCEPTED_FILE_TYPES = '.pdf,.jpg,.jpeg,.png,.docx';
const MAX_FILE_SIZE = 9 * 1024 * 1024;
const DEFAULT_HEADER_SUBTITLE = 'Tra cứu thủ tục đất đai và hộ kinh doanh';
const SYNC_STALE_MS = 15000;

const makeTitlePreview = (text) => {
  const compact = String(text || '').replace(/\s+/g, ' ').trim();
  if (!compact) return '';
  return compact.length <= 80 ? compact : `${compact.slice(0, 79).trimEnd()}…`;
};

const formatHistoryTime = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const hhmm = date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (sameDay(date, now)) return `Hôm nay ${hhmm}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, yesterday)) return `Hôm qua ${hhmm}`;
  return `${date.toLocaleDateString('vi-VN')} ${hhmm}`;
};

const createIcon = (path, viewBox = '0 0 24 24') => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.8');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    shape.setAttribute('d', path);
    svg.append(shape);
    return svg;
  };

const makeButton = (className, label, iconPath) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.setAttribute('aria-label', label);
    button.append(createIcon(iconPath));
    return button;
  };

const appendBubble = (container, text, role) => {
    const turn = document.createElement('div');
    turn.className = `admin-ai-turn admin-ai-turn-${role}`;
    if (role === 'assistant') {
      const head = document.createElement('div');
      head.className = 'admin-ai-turn-head';
      const badge = document.createElement('span');
      badge.className = 'admin-ai-turn-avatar';
      badge.setAttribute('aria-hidden', 'true');
      badge.append(createIcon('M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1'));
      const name = document.createElement('span');
      name.className = 'admin-ai-turn-name';
      name.textContent = 'Trợ lý pháp lý AI';
      head.append(badge, name);
      turn.append(head);
    }
    const bubble = document.createElement('div');
    bubble.className = 'admin-ai-bubble';
    bubble.textContent = text;
    turn.append(bubble);
    container.append(turn);
    return turn;
  };

const copyTextToClipboard = async (text) => {
    const value = String(text || '');
    if (!value) return false;
    if (navigator?.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        return true;
      } catch {}
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select?.();
      const ok = typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
      ta.remove();
      return Boolean(ok);
    } catch {
      return false;
    }
  };

// Thanh hành động dưới câu trả lời AI: Sao chép nội dung + "Báo lỗi" (người dân / luật sư, bảng 5.2).
const addReportAction = (turn, message) => {
    turn.querySelector('.admin-ai-actions')?.remove();
    const actions = document.createElement('div');
    actions.className = 'admin-ai-actions';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'admin-ai-action-btn admin-ai-copy';
    copyBtn.append(
      createIcon('M9 9h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z M5 15H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1')
    );
    const copyLabel = document.createElement('span');
    copyLabel.textContent = 'Sao chép';
    copyBtn.append(copyLabel);
    let copyTimer = 0;
    copyBtn.addEventListener('click', async () => {
      const raw = String(message?.content || turn.querySelector('.admin-ai-bubble')?.textContent || '').trim();
      const ok = await copyTextToClipboard(raw);
      if (!ok) return;
      window.clearTimeout(copyTimer);
      copyBtn.classList.add('is-copied');
      copyLabel.textContent = 'Đã sao chép';
      copyTimer = window.setTimeout(() => {
        copyBtn.classList.remove('is-copied');
        copyLabel.textContent = 'Sao chép';
      }, 1800);
    });
    actions.append(copyBtn);

    if (document.documentElement.dataset.canReport === 'true' && message?.id) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'admin-ai-action-btn admin-ai-report';
      button.append(createIcon('M4 21V5m0 0h11l-1.5 4L15 13H4'));
      const reportLabel = document.createElement('span');
      reportLabel.textContent = 'Báo lỗi';
      button.append(reportLabel);
      button.title = 'Báo lỗi câu trả lời';
      button.setAttribute('aria-label', 'Báo lỗi câu trả lời');
      button.addEventListener('click', async () => {
        const { openTicket } = await import('/report-ui.js');
        const text = String(message.content || '');
        openTicket({
          category: 'AI_ASSISTANT', target_type: 'ai_message', target_id: message.id, heading: 'Báo lỗi câu trả lời AI',
          subtitle: `"${text.length > 100 ? `${text.slice(0, 100)}…` : text}"`
        });
      });
      actions.append(button);
    }

    turn.append(actions);
  };

let legalMdReady = null;
const ensureLegalMarkdown = () => {
  if (window.LegalChatUI?.renderLegalAnswer) return Promise.resolve(window.LegalChatUI);
  if (legalMdReady) return legalMdReady;
  legalMdReady = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = '/legal-markdown.js';
    s.onload = () => resolve(window.LegalChatUI || null);
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
  });
  return legalMdReady;
};

const renderAnswer = (bubble, text, sources = null) => {
    if (window.LegalChatUI?.renderLegalAnswer) {
      window.LegalChatUI.renderLegalAnswer(bubble, text, sources);
      return;
    }
    bubble.textContent = '';
    const lines = String(text).split('\n');
    lines.forEach((line, index) => {
      const cleaned = line.replace(/^(\s*)[*-]\s+/, '$1• ');
      cleaned.split(/\*\*(.+?)\*\*/g).forEach((part, partIndex) => {
        if (!part) return;
        if (partIndex % 2 === 1) {
          const strong = document.createElement('strong');
          strong.textContent = part;
          bubble.append(strong);
        } else {
          bubble.append(document.createTextNode(part));
        }
      });
      if (index < lines.length - 1) bubble.append(document.createTextNode('\n'));
    });
  };

function mountAdminAssistant() {
    if (document.querySelector('.admin-ai-chat')) return;

    const root = document.createElement('section');
    root.className = 'admin-ai-chat';
    root.setAttribute('aria-label', 'Chatbot hỗ trợ tra cứu thủ tục');

    const launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.className = 'admin-ai-launcher is-waiting';
    launcher.id = 'admin-ai-chat-toggle';
    launcher.setAttribute('aria-expanded', 'false');
    launcher.setAttribute('aria-controls', 'admin-ai-panel');
    launcher.setAttribute('aria-label', 'Mở chatbot hỗ trợ tra cứu thủ tục');
    launcher.title = 'Chatbot hỗ trợ';

    const launcherIcon = document.createElement('span');
    launcherIcon.className = 'admin-ai-launcher-icon';
    launcherIcon.setAttribute('aria-hidden', 'true');
    launcherIcon.innerHTML = `
      <span class="admin-ai-robot-fallback">
        <svg viewBox="0 0 64 64" focusable="false">
          <path d="M32 8v7M29 8h6" />
          <rect x="12" y="17" width="40" height="34" rx="12" />
          <path d="M12 31H7v9h5m40-9h5v9h-5M22 52v5m20-5v5" />
          <circle cx="24" cy="32" r="2.5" /><circle cx="40" cy="32" r="2.5" />
          <path d="M25 41c4 4 10 4 14 0" />
        </svg>
      </span>
      <svg class="admin-ai-robot-wait-mark" viewBox="0 0 16 20" focusable="false" aria-hidden="true"><path d="M8 1C6 5 2.5 8.5 2.5 12a5.5 5.5 0 0 0 11 0C13.5 8.5 10 5 8 1Z" /></svg>
      <svg class="admin-ai-robot-wave" viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="M8 17V8.5a1.5 1.5 0 0 1 3 0V13 6.5a1.5 1.5 0 0 1 3 0V13 8a1.5 1.5 0 0 1 3 0v6.2c0 4-2.7 6.8-6.5 6.8h-.7c-2 0-3.5-.9-4.5-2.5L4.5 15a1.5 1.5 0 0 1 2.5-1.7L8 15" /></svg>
      <span class="admin-ai-mascot-thinking" aria-hidden="true"><i></i><i></i><i></i></span>`;
    let mascotPlayer = null;

    const launcherCopy = document.createElement('span');
    launcherCopy.className = 'admin-ai-launcher-copy';
    const launcherTitle = document.createElement('span');
    launcherTitle.className = 'admin-ai-launcher-title';
    launcherTitle.textContent = 'Chatbot hỗ trợ';
    const launcherHint = document.createElement('span');
    launcherHint.className = 'admin-ai-launcher-hint';
    launcherHint.textContent = 'Tra cứu thủ tục, chuẩn bị hồ sơ';
    launcherCopy.append(launcherTitle, launcherHint);

    const launcherChevron = document.createElement('span');
    launcherChevron.className = 'admin-ai-launcher-chevron';
    launcherChevron.setAttribute('aria-hidden', 'true');
    launcherChevron.append(createIcon('M6 15l6-6 6 6'));

    launcher.append(launcherIcon, launcherCopy, launcherChevron);

    const panel = document.createElement('div');
    panel.className = 'admin-ai-panel';
    panel.id = 'admin-ai-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'false');
    panel.setAttribute('aria-labelledby', 'admin-ai-title');
    panel.hidden = true;

    const header = document.createElement('div');
    header.className = 'admin-ai-header';
    header.tabIndex = 0;
    header.setAttribute('role', 'group');
    header.setAttribute('aria-label', 'Di chuyển cửa sổ bằng cách kéo thanh tiêu đề hoặc dùng phím mũi tên');
    const headerIcon = document.createElement('span');
    headerIcon.className = 'admin-ai-header-icon';
    headerIcon.append(createIcon('M4 5h16v11H8l-4 4V5Z M8 9h8M8 12h5'));
    const heading = document.createElement('div');
    heading.className = 'admin-ai-header-copy';
    const headingTitle = document.createElement('strong');
    headingTitle.id = 'admin-ai-title';
    headingTitle.textContent = 'Chatbot hỗ trợ';
    const headerSubtitle = document.createElement('small');
    headerSubtitle.textContent = DEFAULT_HEADER_SUBTITLE;
    heading.append(headingTitle, headerSubtitle);
    const ICON_ZOOM_EXPAND = 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z';
    const ICON_ZOOM_RESTORE = 'M8 4h11a1 1 0 0 1 1 1v11M4 8h11a1 1 0 0 1 1 1v11H4z';
    const historyBtn = makeButton('admin-ai-history-btn', 'Lịch sử trò chuyện', 'M3 12a9 9 0 1 0 3-6.7L3 8 M3 3v5h5 M12 7v5l3 2');
    historyBtn.title = 'Lịch sử trò chuyện';
    historyBtn.setAttribute('aria-expanded', 'false');
    const newChatBtn = makeButton('admin-ai-new-btn', 'Cuộc trò chuyện mới', 'M12 5v14M5 12h14');
    newChatBtn.title = 'Cuộc trò chuyện mới';
    const zoom = makeButton('admin-ai-zoom', 'Phóng to x2 (khung chat và chữ to gấp đôi)', ICON_ZOOM_EXPAND);
    zoom.title = 'Phóng to kích thước x2';
    const close = makeButton('admin-ai-close', 'Đóng cửa sổ trợ lý', 'M6 6l12 12M18 6 6 18');
    const headerActions = document.createElement('div');
    headerActions.className = 'admin-ai-header-actions';
    headerActions.append(historyBtn, newChatBtn, zoom, close);
    header.append(headerIcon, heading, headerActions);

    const panelBody = document.createElement('div');
    panelBody.className = 'admin-ai-body';

    const messages = document.createElement('div');
    messages.className = 'admin-ai-messages';
    messages.setAttribute('aria-live', 'polite');
    messages.setAttribute('aria-relevant', 'additions text');

    const suggestionLabels = ['Đăng ký đất đai', 'Cấp giấy chứng nhận', 'Đăng ký hộ kinh doanh'];
    const buildWelcome = () => {
      const welcome = document.createElement('div');
      welcome.className = 'admin-ai-welcome';
      const assistantIcon = document.createElement('span');
      assistantIcon.className = 'admin-ai-message-icon';
      assistantIcon.append(createIcon('M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1 M9 12h6m-3-3v6'));
      const welcomeBubble = document.createElement('div');
      welcomeBubble.className = 'admin-ai-bubble';
      welcomeBubble.textContent = 'Xin chào! Tôi có thể hỗ trợ tra cứu thủ tục về đất đai, hộ kinh doanh và hướng dẫn bạn chuẩn bị thông tin cho hồ sơ.';
      welcome.append(assistantIcon, welcomeBubble);

      const sug = document.createElement('div');
      sug.className = 'admin-ai-suggestions';
      sug.setAttribute('aria-label', 'Gợi ý câu hỏi');
      suggestionLabels.forEach((label) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'admin-ai-suggestion';
        button.textContent = label;
        button.dataset.query = label;
        sug.append(button);
      });
      return { welcome, suggestions: sug };
    };

    let { welcome, suggestions } = buildWelcome();
    messages.append(welcome, suggestions);

    const historyDrawer = document.createElement('div');
    historyDrawer.className = 'admin-ai-history';
    historyDrawer.setAttribute('aria-label', 'Danh sách cuộc trò chuyện');
    historyDrawer.hidden = true;
    const historyHead = document.createElement('div');
    historyHead.className = 'admin-ai-history-head';
    const historyTitle = document.createElement('strong');
    historyTitle.textContent = 'Lịch sử trò chuyện';
    const historyHeadActions = document.createElement('div');
    historyHeadActions.className = 'admin-ai-history-head-actions';
    const historyNewBtn = document.createElement('button');
    historyNewBtn.type = 'button';
    historyNewBtn.className = 'admin-ai-history-new';
    historyNewBtn.textContent = '+ Mới';
    const historyCloseBtn = makeButton('admin-ai-history-close', 'Đóng danh sách lịch sử', 'M6 6l12 12M18 6 6 18');
    historyHeadActions.append(historyNewBtn, historyCloseBtn);
    historyHead.append(historyTitle, historyHeadActions);
    const historyList = document.createElement('div');
    historyList.className = 'admin-ai-history-list';
    historyDrawer.append(historyHead, historyList);

    const composerWrap = document.createElement('div');
    composerWrap.className = 'admin-ai-composer-wrap';
    const form = document.createElement('form');
    form.className = 'admin-ai-composer';
    form.setAttribute('aria-label', 'Gửi nội dung tra cứu');
    const input = document.createElement('textarea');
    input.className = 'admin-ai-input';
    input.name = 'question';
    input.placeholder = 'Ví dụ: đăng ký đất đai lần đầu (Shift+Enter để xuống dòng)';
    input.rows = 1;
    input.setAttribute('aria-label', 'Từ khóa hoặc tên thủ tục cần tra cứu');

    const autoGrow = () => {
      input.style.height = 'auto';
      const maxH = panel.classList.contains('is-zoomed-2x') ? 120 : 86;
      input.style.height = Math.min(input.scrollHeight, maxH) + 'px';
    };
    input.addEventListener('input', autoGrow);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        form.requestSubmit();
      }
    });
    const send = makeButton('admin-ai-send', 'Gửi câu hỏi', 'M5 12h14M13 6l6 6-6 6');
    send.type = 'submit';
    const attach = makeButton('admin-ai-attach', 'Đính kèm tệp', 'M21 11.5l-8.6 8.6a5 5 0 0 1-7.1-7.1l8.9-8.9a3.3 3.3 0 0 1 4.7 4.7l-8.9 8.9a1.7 1.7 0 0 1-2.4-2.4l8.2-8.2');
    attach.title = 'Đính kèm tệp (PDF, JPG, PNG, DOCX — tối đa 9MB)';
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = ACCEPTED_FILE_TYPES;
    fileInput.hidden = true;
    fileInput.tabIndex = -1;
    fileInput.setAttribute('aria-hidden', 'true');
    form.append(attach, fileInput, input, send);

    const fileError = document.createElement('p');
    fileError.className = 'admin-ai-file-error';
    fileError.setAttribute('role', 'alert');
    fileError.hidden = true;
    const fileChip = document.createElement('div');
    fileChip.className = 'admin-ai-file';
    fileChip.hidden = true;
    const fileName = document.createElement('span');
    fileName.className = 'admin-ai-file-name';
    const fileRemove = makeButton('admin-ai-file-remove', 'Bỏ tệp đính kèm', 'M6 6l12 12M18 6 6 18');
    fileChip.append(createIcon('M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z M14 3v5h5'), fileName, fileRemove);

    const footnote = document.createElement('p');
    footnote.className = 'admin-ai-footnote';
    footnote.textContent = 'Câu trả lời do AI tổng hợp để tham khảo. Vui lòng đối chiếu yêu cầu của cơ quan tiếp nhận hồ sơ.';
    composerWrap.append(fileError, fileChip, form, footnote);

    panelBody.append(messages, composerWrap, historyDrawer);
    panel.append(header, panelBody);
    root.append(panel, launcher);
    document.body.append(root);

    // Robot by Abdul Latif, LottieFiles; distributed under the Lottie Simple License.
    // Lazy-load dotlottie-wc + WASM cục bộ (~1.24 MB) chỉ khi người dùng tương tác nút robot (tiết kiệm băng thông/TBT lúc mở trang).
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let mascotSpeed = 0.48;
    let mascotLoaded = false;
    const syncMascotMotion = () => {
      const animation = mascotPlayer?.dotLottie;
      if (!animation) return;
      if (reducedMotion.matches) animation.pause();
      else animation.play();
    };
    const watchMascotPlayer = (attempt = 0) => {
      const animation = mascotPlayer?.dotLottie;
      if (!animation) {
        if (attempt < 40) window.setTimeout(() => watchMascotPlayer(attempt + 1), 100);
        return;
      }
      animation.addEventListener('load', () => {
        launcherIcon.classList.add('is-player-ready');
        syncMascotMotion();
      });
      animation.addEventListener('loadError', () => launcherIcon.classList.remove('is-player-ready'));
      reducedMotion.addEventListener('change', syncMascotMotion);
      if (animation.isLoaded) launcherIcon.classList.add('is-player-ready');
      syncMascotMotion();
    };
    const loadMascotPlayer = () => {
      if (mascotLoaded || reducedMotion.matches || navigator.connection?.saveData) return;
      mascotLoaded = true;
      import('/vendor/dotlottie/dotlottie-wc.js')
        .then(({ setWasmUrl }) => {
          setWasmUrl('/vendor/dotlottie/dotlottie-player.wasm');
          return customElements.whenDefined('dotlottie-wc');
        })
        .then(() => {
          mascotPlayer = document.createElement('dotlottie-wc');
          mascotPlayer.className = 'admin-ai-robot-player';
          mascotPlayer.setAttribute('src', '/ai-robot.lottie');
          mascotPlayer.setAttribute('autoplay', '');
          mascotPlayer.setAttribute('loop', '');
          mascotPlayer.setAttribute('speed', String(mascotSpeed));
          mascotPlayer.setAttribute('aria-hidden', 'true');
          if (reducedMotion.matches) mascotPlayer.removeAttribute('autoplay');
          launcherIcon.prepend(mascotPlayer);
          watchMascotPlayer();
        })
        .catch((error) => console.error('[AI mascot] Unable to load the local animation:', error));
    };
    launcher.addEventListener('pointerenter', loadMascotPlayer, { once: true });
    launcher.addEventListener('focus', loadMascotPlayer, { once: true });
    launcher.addEventListener('click', loadMascotPlayer, { once: true });

    let dragState;
    let launcherDragState;
    let suppressLauncherClick = false;
    let panelMoved = false;
    let pendingUpload = null; // AbortController của lượt đang tải/chờ đọc tệp
    let activeStreamController = null;
    let activeLoadController = null;
    let activeHistoryController = null;
    let isSending = false;
    let isAwaitingRestore = false;
    let conversationId = null;
    let conversationTitle = '';
    let initializedSession = false;
    let restorePromise = null;
    let renderedMessageCount = 0;
    let lastConversationUpdatedAt = null;
    let lastSyncedAt = 0;
    let needsSync = false;
    let resolvedUserId = getCachedUserId();
    let historyItems = [];
    let historyPage = 1;
    let historyTotalPages = 1;
    let historyLoaded = false;
    let historyDirty = true;
    let historyLoading = false;
    let historyFetchSeq = 0;
    let loadSeq = 0;
    let replyReactionTimer = 0;

    const scrollMessages = () => { messages.scrollTop = messages.scrollHeight; };
    const isNearBottom = () => (messages.scrollHeight - messages.scrollTop - messages.clientHeight) < 80;
    let attachment = null; // { file, key }: key dùng lại khi retry cùng tệp
    const setAttachedFile = (file) => {
      attachment = file ? { file, key: crypto.randomUUID() } : null;
      fileName.textContent = file ? file.name : '';
      fileChip.hidden = !file;
    };
    const showFileError = (message) => {
      fileError.textContent = message || '';
      fileError.hidden = !message;
    };

    const abortActiveLoad = () => {
      activeLoadController?.abort();
      activeLoadController = null;
    };
    const abortActiveHistory = () => {
      activeHistoryController?.abort();
      activeHistoryController = null;
    };

    const updateHeaderContext = (title = '') => {
      const clean = String(title || '').trim();
      conversationTitle = clean;
      if (clean) {
        const label = `Đang tiếp tục: ${clean}`;
        headerSubtitle.textContent = label;
        headerSubtitle.title = label;
      } else {
        headerSubtitle.textContent = DEFAULT_HEADER_SUBTITLE;
        headerSubtitle.removeAttribute('title');
      }
    };

    // Không fallback về UID cũ: cache bị xóa nghĩa là phiên đã đổi, phải hỏi lại server.
    const resolveUserId = async () => {
      let uid = getCachedUserId();
      if (!uid) {
        try { uid = (await fetchCurrentUser())?.id; } catch {}
      }
      resolvedUserId = uid ? String(uid) : null;
      return resolvedUserId;
    };
    const identityChanged = (uid) => {
      const cached = getCachedUserId();
      return !cached || String(cached) !== String(uid);
    };
    const saveActiveConversationId = (id, uid = resolvedUserId) => {
      writeConversationPointer(uid, id);
    };

    const resetToWelcome = () => {
      messages.textContent = '';
      const built = buildWelcome();
      welcome = built.welcome;
      suggestions = built.suggestions;
      messages.append(welcome, suggestions);
      scrollMessages();
    };

    const showRestoreLoading = () => {
      messages.textContent = '';
      const loading = document.createElement('div');
      loading.className = 'admin-ai-restore-loading';
      loading.setAttribute('role', 'status');
      loading.textContent = 'Đang tải cuộc trò chuyện gần nhất…';
      messages.append(loading);
    };

    const showRestoreErrorBanner = (message) => {
      resetToWelcome();
      const banner = document.createElement('div');
      banner.className = 'admin-ai-restore-banner';
      banner.setAttribute('role', 'status');
      const text = document.createElement('span');
      text.className = 'admin-ai-restore-banner-text';
      text.textContent = message || 'Không tải được cuộc trò chuyện trước đó.';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'admin-ai-restore-retry';
      retry.textContent = 'Thử lại';
      retry.addEventListener('click', () => void restoreConversation({ force: true }));
      banner.append(text, retry);
      messages.prepend(banner);
    };

    const renderConversationDetail = (detail, { preserveScroll = false } = {}) => {
      const wasNearBottom = isNearBottom();
      const list = Array.isArray(detail?.messages) ? detail.messages : [];
      conversationId = detail.id;
      renderedMessageCount = list.length;
      lastConversationUpdatedAt = detail.updated_at || null;
      lastSyncedAt = Date.now();
      needsSync = false;
      initializedSession = true;
      updateHeaderContext(detail.title || '');
      if (list.length === 0) {
        resetToWelcome();
        return;
      }
      messages.textContent = '';
      for (const msg of list) {
        if (msg.role === 'user') {
          appendBubble(messages, msg.content, 'user');
        } else {
          const turn = appendBubble(messages, '', 'assistant');
          const bubble = turn.querySelector('.admin-ai-bubble');
          renderAnswer(bubble, msg.content, msg.metadata?.sources || null);
          addReportAction(turn, msg);
        }
      }
      if (!preserveScroll || wasNearBottom) scrollMessages();
    };

    const setHistoryOpen = (open) => {
      historyDrawer.hidden = !open;
      historyBtn.classList.toggle('is-active', open);
      historyBtn.setAttribute('aria-expanded', String(open));
      if (open && (!historyLoaded || historyDirty)) {
        void fetchHistory({ page: 1, append: false });
      } else if (open) {
        renderHistoryList();
      }
    };

    const startNewConversation = ({ closeDrawer = true, explicit = true } = {}) => {
      if (isSending) return;
      abortActiveLoad();
      loadSeq += 1;
      restorePromise = null;
      conversationId = null;
      renderedMessageCount = 0;
      lastConversationUpdatedAt = null;
      lastSyncedAt = 0;
      needsSync = false;
      initializedSession = true;
      updateHeaderContext('');
      saveActiveConversationId(explicit ? NEW_CHAT_SENTINEL : null);
      resetToWelcome();
      if (closeDrawer) setHistoryOpen(false);
      else renderHistoryList();
      input.focus();
    };

    const loadConversation = async (targetId, { silent = false } = {}) => {
      if (!targetId || isSending) return false;
      abortActiveLoad();
      const controller = new AbortController();
      activeLoadController = controller;
      const seq = ++loadSeq;
      const expectedUid = await resolveUserId();
      if (seq !== loadSeq || controller.signal.aborted || isSending) return false;
      try {
        const detail = await getAgentConversation(targetId, { signal: controller.signal, quiet: silent });
        if (seq !== loadSeq || controller.signal.aborted || isSending) return false;
        if (identityChanged(expectedUid)) return false;
        await ensureLegalMarkdown();
        if (seq !== loadSeq || controller.signal.aborted || isSending) return false;
        saveActiveConversationId(detail.id, expectedUid);
        renderConversationDetail(detail);
        setHistoryOpen(false);
        return true;
      } catch (error) {
        if (error?.name === 'AbortError' || seq !== loadSeq || controller.signal.aborted) return false;
        if (isNotFoundOrForbidden(error)) {
          if (conversationId === targetId) {
            conversationId = null;
            renderedMessageCount = 0;
            lastConversationUpdatedAt = null;
            updateHeaderContext('');
          }
          saveActiveConversationId(null, expectedUid);
          historyDirty = true;
        }
        if (!silent) {
          historyList.querySelector('.admin-ai-history-error')?.remove();
          const notice = document.createElement('p');
          notice.className = 'admin-ai-history-error';
          notice.textContent = error?.backendMessage || 'Không tải được cuộc trò chuyện này.';
          historyList.prepend(notice);
        }
        return false;
      } finally {
        if (activeLoadController === controller) activeLoadController = null;
      }
    };

    const restoreConversation = ({ force = false } = {}) => {
      if (isSending) return Promise.resolve(false);
      if (restorePromise && !force) return restorePromise;
      abortActiveLoad();
      const controller = new AbortController();
      activeLoadController = controller;
      const seq = ++loadSeq;
      if (!conversationId) showRestoreLoading();

      const task = (async () => {
        try {
          const outcome = await resolveInitialConversation({
            resolveUserId,
            getCurrentUserId: getCachedUserId,
            getConversation: getAgentConversation,
            listConversations: listAgentConversations,
            signal: controller.signal
          });
          if (seq !== loadSeq || controller.signal.aborted || isSending) return false;

          if (outcome.history) {
            historyItems = Array.isArray(outcome.history.items) ? outcome.history.items : [];
            historyPage = outcome.history.pagination?.page || 1;
            historyTotalPages = Math.max(1, outcome.history.pagination?.total_pages || 1);
            historyLoaded = true;
            historyDirty = false;
          }

          // Lệch danh tính: bỏ kết quả nhưng gỡ dòng "Đang tải…" (chỉ hiện khi !conversationId).
          if (outcome.mode === 'stale') {
            if (!conversationId) resetToWelcome();
            return false;
          }

          if (outcome.mode === 'resumed' && outcome.conversation) {
            await ensureLegalMarkdown();
            if (seq !== loadSeq || controller.signal.aborted || isSending) return false;
            if (identityChanged(outcome.userId)) {
              if (!conversationId) resetToWelcome();
              return false;
            }
            renderConversationDetail(outcome.conversation);
            setHistoryOpen(false);
            return true;
          }

          conversationId = null;
          renderedMessageCount = 0;
          lastConversationUpdatedAt = null;
          updateHeaderContext('');
          initializedSession = outcome.mode !== 'anonymous';
          resetToWelcome();
          return false;
        } catch (error) {
          if (error?.name === 'AbortError' || seq !== loadSeq || controller.signal.aborted) return false;
          initializedSession = false;
          showRestoreErrorBanner(error?.backendMessage || 'Không tải được cuộc trò chuyện trước đó.');
          return false;
        } finally {
          if (activeLoadController === controller) activeLoadController = null;
          if (restorePromise === task) restorePromise = null;
        }
      })();

      restorePromise = task;
      return task;
    };

    const syncActiveConversation = async () => {
      // activeLoadController: không hủy lượt tải user vừa chọn; needsSync vẫn bật để lần sau đồng bộ.
      if (!conversationId || isSending || restorePromise || activeLoadController) return false;
      const controller = new AbortController();
      activeLoadController = controller;
      const seq = ++loadSeq;
      const targetId = conversationId;
      const expectedUid = resolvedUserId || getCachedUserId();
      try {
        const detail = await getAgentConversation(targetId, { signal: controller.signal, quiet: true });
        if (seq !== loadSeq || controller.signal.aborted || isSending || conversationId !== targetId) return false;
        if (identityChanged(expectedUid)) return false;
        lastSyncedAt = Date.now();
        needsSync = false;
        const incomingCount = Array.isArray(detail?.messages) ? detail.messages.length : 0;
        if (incomingCount !== renderedMessageCount || (detail?.updated_at || null) !== lastConversationUpdatedAt) {
          await ensureLegalMarkdown();
          if (seq !== loadSeq || controller.signal.aborted || isSending || conversationId !== targetId) return false;
          renderConversationDetail(detail, { preserveScroll: true });
        } else if ((detail?.title || '') !== conversationTitle) {
          updateHeaderContext(detail?.title || '');
        }
        return true;
      } catch (error) {
        if (error?.name === 'AbortError' || seq !== loadSeq || controller.signal.aborted) return false;
        if (isNotFoundOrForbidden(error)) {
          saveActiveConversationId(null, expectedUid);
          conversationId = null;
          renderedMessageCount = 0;
          lastConversationUpdatedAt = null;
          initializedSession = false;
          historyDirty = true;
          updateHeaderContext('');
          void restoreConversation({ force: true });
        } else {
          needsSync = true;
        }
        return false;
      } finally {
        if (activeLoadController === controller) activeLoadController = null;
      }
    };

    const chatSyncOptions = {
      onEvent: ({ type, userId, conversationId: changedId }) => {
        const activeUid = resolvedUserId || getCachedUserId();
        if (!activeUid || String(activeUid) !== userId) return;
        historyDirty = true;
        if (type === 'deleted') {
          historyItems = historyItems.filter((c) => c.id !== changedId);
          if (!historyDrawer.hidden) renderHistoryList();
          if (conversationId === changedId) {
            if (isSending) {
              activeStreamController?.abort();
              pendingUpload?.abort();
            }
            abortActiveLoad();
            loadSeq += 1;
            restorePromise = null;
            conversationId = null;
            renderedMessageCount = 0;
            lastConversationUpdatedAt = null;
            lastSyncedAt = 0;
            needsSync = false;
            initializedSession = false;
            saveActiveConversationId(null, activeUid);
            updateHeaderContext('');
            resetToWelcome();
          }
        } else if (type === 'updated') {
          if (conversationId === changedId) {
            needsSync = true;
            if (!panel.hidden && !isSending) void syncActiveConversation();
          } else if (!panel.hidden && !historyDrawer.hidden) {
            void fetchHistory({ page: 1, append: false });
          }
        }
      }
    };
    let chatSync = createChatSyncChannel(chatSyncOptions);

    const renderHistoryList = (errorMessage = null) => {
      historyList.textContent = '';
      if (errorMessage) {
        const box = document.createElement('div');
        box.className = 'admin-ai-history-empty';
        const p = document.createElement('p');
        p.textContent = errorMessage;
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'admin-ai-history-retry';
        retry.textContent = 'Thử lại';
        retry.addEventListener('click', () => void fetchHistory({ page: 1, append: false }));
        box.append(p, retry);
        historyList.append(box);
        return;
      }
      if (historyLoading && historyItems.length === 0) {
        const loading = document.createElement('p');
        loading.className = 'admin-ai-history-empty';
        loading.textContent = 'Đang tải lịch sử trò chuyện…';
        historyList.append(loading);
        return;
      }
      if (historyItems.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'admin-ai-history-empty';
        empty.textContent = 'Bạn chưa có cuộc trò chuyện nào được lưu.';
        historyList.append(empty);
        return;
      }
      for (const item of historyItems) {
        const row = document.createElement('div');
        row.className = 'admin-ai-history-item';
        if (conversationId && item.id === conversationId) row.classList.add('is-active');

        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'admin-ai-history-open';
        const titleEl = document.createElement('span');
        titleEl.className = 'admin-ai-history-title';
        titleEl.textContent = item.title || 'Cuộc trò chuyện mới';
        const timeEl = document.createElement('span');
        timeEl.className = 'admin-ai-history-time';
        timeEl.textContent = formatHistoryTime(item.updated_at || item.created_at);
        openBtn.append(titleEl, timeEl);
        openBtn.addEventListener('click', () => {
          if (!isSending) void loadConversation(item.id);
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'admin-ai-history-delete';
        delBtn.setAttribute('aria-label', `Xóa cuộc trò chuyện: ${item.title || 'Cuộc trò chuyện mới'}`);
        delBtn.textContent = '×';
        let confirmTimer = 0;
        delBtn.addEventListener('click', async (event) => {
          event.stopPropagation();
          if (delBtn.disabled) return;
          if (!delBtn.classList.contains('is-confirming')) {
            delBtn.classList.add('is-confirming');
            delBtn.textContent = 'Xóa?';
            confirmTimer = window.setTimeout(() => {
              delBtn.classList.remove('is-confirming');
              delBtn.textContent = '×';
            }, 3500);
            return;
          }
          window.clearTimeout(confirmTimer);
          delBtn.disabled = true;
          delBtn.textContent = '…';
          try {
            await deleteAgentConversation(item.id);
            historyItems = historyItems.filter((c) => c.id !== item.id);
            chatSync.publish('deleted', resolvedUserId || getCachedUserId(), item.id);
            if (conversationId === item.id) {
              startNewConversation({ closeDrawer: false, explicit: true });
            } else {
              renderHistoryList();
            }
          } catch {
            delBtn.disabled = false;
            delBtn.classList.remove('is-confirming');
            delBtn.textContent = '×';
          }
        });

        row.append(openBtn, delBtn);
        historyList.append(row);
      }

      if (historyPage < historyTotalPages) {
        const moreBtn = document.createElement('button');
        moreBtn.type = 'button';
        moreBtn.className = 'admin-ai-history-more';
        moreBtn.disabled = historyLoading;
        moreBtn.textContent = historyLoading ? 'Đang tải…' : 'Xem thêm cuộc trò chuyện';
        moreBtn.addEventListener('click', () => void fetchHistory({ page: historyPage + 1, append: true }));
        historyList.append(moreBtn);
      }
    };

    const fetchHistory = async ({ page = 1, append = false } = {}) => {
      abortActiveHistory();
      const controller = new AbortController();
      activeHistoryController = controller;
      const seq = ++historyFetchSeq;
      historyLoading = true;
      renderHistoryList();
      try {
        const expectedUid = await resolveUserId();
        if (seq !== historyFetchSeq || controller.signal.aborted) return;
        const data = await listAgentConversations({ page, pageSize: 20, signal: controller.signal });
        if (seq !== historyFetchSeq || controller.signal.aborted) return;
        if (identityChanged(expectedUid)) return;
        const incoming = Array.isArray(data?.items) ? data.items : [];
        historyItems = append ? [...historyItems, ...incoming] : incoming;
        historyPage = data?.pagination?.page || page;
        historyTotalPages = Math.max(1, data?.pagination?.total_pages || 1);
        historyLoaded = true;
        historyDirty = false;
        historyLoading = false;
        renderHistoryList();
      } catch (error) {
        if (error?.name === 'AbortError' || seq !== historyFetchSeq || controller.signal.aborted) return;
        historyLoading = false;
        renderHistoryList(error?.backendMessage || 'Không tải được lịch sử trò chuyện.');
      } finally {
        if (activeHistoryController === controller) activeHistoryController = null;
      }
    };

    const setMascotSpeed = (speed) => {
      mascotSpeed = speed;
      if (!mascotPlayer) return;
      mascotPlayer.setAttribute('speed', String(speed));
      mascotPlayer.dotLottie?.setSpeed(speed);
    };
    const setWaitingMood = () => {
      launcher.classList.remove('is-greeting', 'is-thinking', 'has-new-reply');
      launcher.classList.add('is-waiting');
      setMascotSpeed(0.48);
    };
    launcher.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch' || launcher.classList.contains('is-thinking') || launcher.classList.contains('has-new-reply')) return;
      launcher.classList.remove('is-waiting');
      launcher.classList.add('is-greeting');
      setMascotSpeed(1.12);
    });
    launcher.addEventListener('pointerleave', () => {
      launcher.classList.remove('is-greeting');
      if (!launcher.classList.contains('is-thinking') && !launcher.classList.contains('has-new-reply')) setWaitingMood();
    });
    const clampPanelPosition = (left, top) => ({
      left: Math.min(Math.max(8, left), Math.max(8, window.innerWidth - panel.offsetWidth - 8)),
      top: Math.min(Math.max(8, top), Math.max(8, window.innerHeight - panel.offsetHeight - 8))
    });
    const movePanelTo = (left, top) => {
      const position = clampPanelPosition(left, top);
      panel.style.left = `${position.left}px`;
      panel.style.top = `${position.top}px`;
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
    };
    const positionPanelAboveLauncher = () => {
      const launcherRect = launcher.getBoundingClientRect();
      const aboveTop = launcherRect.top - panel.offsetHeight - 12;
      movePanelTo(
        launcherRect.right - panel.offsetWidth,
        aboveTop >= 8 ? aboveTop : launcherRect.bottom + 12
      );
    };
    const setOpen = (open, { skipRestore = false } = {}) => {
      panel.hidden = !open;
      launcher.setAttribute('aria-expanded', String(open));
      launcher.classList.toggle('is-open', open);
      if (open) {
        launcher.classList.remove('is-waiting', 'is-greeting');
        setMascotSpeed(0.82);
        if (!panelMoved) positionPanelAboveLauncher();
        if (!skipRestore && !isSending) {
          if (!initializedSession && !conversationId) {
            void restoreConversation();
          } else if (conversationId && (needsSync || (Date.now() - lastSyncedAt) > SYNC_STALE_MS)) {
            void syncActiveConversation();
          }
        }
        input.focus();
      } else {
        setHistoryOpen(false);
        pendingUpload?.abort();
        if (!launcher.classList.contains('is-thinking') && !launcher.classList.contains('has-new-reply')) setWaitingMood();
        launcher.focus();
      }
    };

    historyBtn.addEventListener('click', () => setHistoryOpen(historyDrawer.hidden));
    historyCloseBtn.addEventListener('click', () => setHistoryOpen(false));
    newChatBtn.addEventListener('click', () => startNewConversation({ closeDrawer: true, explicit: true }));
    historyNewBtn.addEventListener('click', () => startNewConversation({ closeDrawer: true, explicit: true }));

    window.addEventListener('ai-legal:session-ended', () => {
      activeStreamController?.abort();
      pendingUpload?.abort();
      abortActiveLoad();
      abortActiveHistory();
      loadSeq += 1;
      historyFetchSeq += 1;
      clearAllConversationPointers();
      conversationId = null;
      resolvedUserId = null;
      initializedSession = false;
      restorePromise = null;
      renderedMessageCount = 0;
      lastConversationUpdatedAt = null;
      lastSyncedAt = 0;
      needsSync = false;
      historyItems = [];
      historyList.textContent = '';
      historyLoaded = false;
      historyDirty = true;
      input.value = '';
      input.style.height = '';
      setAttachedFile(null);
      showFileError('');
      updateHeaderContext('');
      setHistoryOpen(false);
      resetToWelcome();
      panel.hidden = true;
      launcher.classList.remove('is-open');
      launcher.setAttribute('aria-expanded', 'false');
    });

    header.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.target.closest('button')) return;
      const rect = panel.getBoundingClientRect();
      dragState = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, left: rect.left, top: rect.top };
      header.setPointerCapture(event.pointerId);
      header.classList.add('is-dragging');
      event.preventDefault();
    });
    header.addEventListener('pointermove', (event) => {
      if (!dragState || event.pointerId !== dragState.pointerId) return;
      panelMoved = true;
      movePanelTo(dragState.left + event.clientX - dragState.startX, dragState.top + event.clientY - dragState.startY);
    });
    const stopDragging = (event) => {
      if (!dragState || event.pointerId !== dragState.pointerId) return;
      dragState = null;
      header.classList.remove('is-dragging');
      if (header.hasPointerCapture(event.pointerId)) header.releasePointerCapture(event.pointerId);
    };
    header.addEventListener('pointerup', stopDragging);
    header.addEventListener('pointercancel', stopDragging);
    header.addEventListener('keydown', (event) => {
      const offsets = { ArrowUp: [0, -24], ArrowDown: [0, 24], ArrowLeft: [-24, 0], ArrowRight: [24, 0] };
      const offset = offsets[event.key];
      if (!offset || panel.hidden || event.target !== header) return;
      event.preventDefault();
      const rect = panel.getBoundingClientRect();
      movePanelTo(rect.left + offset[0], rect.top + offset[1]);
    });
    launcher.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      const rect = root.getBoundingClientRect();
      launcherDragState = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, left: rect.left, top: rect.top, moved: false };
      launcher.setPointerCapture(event.pointerId);
      launcher.classList.add('is-dragging');
    });
    launcher.addEventListener('pointermove', (event) => {
      if (!launcherDragState || event.pointerId !== launcherDragState.pointerId) return;
      const deltaX = event.clientX - launcherDragState.startX;
      const deltaY = event.clientY - launcherDragState.startY;
      if (!launcherDragState.moved && Math.hypot(deltaX, deltaY) < 5) return;
      launcherDragState.moved = true;
      const left = Math.min(Math.max(8, launcherDragState.left + deltaX), Math.max(8, window.innerWidth - root.offsetWidth - 8));
      const top = Math.min(Math.max(8, launcherDragState.top + deltaY), Math.max(8, window.innerHeight - root.offsetHeight - 8));
      root.style.left = `${left}px`;
      root.style.top = `${top}px`;
      root.style.right = 'auto';
      root.style.bottom = 'auto';
    });
    const stopDraggingLauncher = (event) => {
      if (!launcherDragState || event.pointerId !== launcherDragState.pointerId) return;
      const wasMoved = launcherDragState.moved;
      launcherDragState = null;
      launcher.classList.remove('is-dragging');
      if (launcher.hasPointerCapture(event.pointerId)) launcher.releasePointerCapture(event.pointerId);
      if (wasMoved) {
        suppressLauncherClick = true;
        panelMoved = false;
        if (!panel.hidden) positionPanelAboveLauncher();
      }
    };
    launcher.addEventListener('pointerup', stopDraggingLauncher);
    launcher.addEventListener('pointercancel', stopDraggingLauncher);
    window.addEventListener('resize', () => {
      if (root.style.left && root.style.top) {
        const rootRect = root.getBoundingClientRect();
        const left = Math.min(rootRect.left, Math.max(8, window.innerWidth - root.offsetWidth - 8));
        const top = Math.min(rootRect.top, Math.max(8, window.innerHeight - root.offsetHeight - 8));
        root.style.left = `${left}px`;
        root.style.top = `${top}px`;
      }
      if (!panel.hidden && panel.style.left && panel.style.top) {
        const rect = panel.getBoundingClientRect();
        movePanelTo(rect.left, rect.top);
      }
    });

    launcher.addEventListener('click', (event) => {
      if (suppressLauncherClick) {
        suppressLauncherClick = false;
        event.preventDefault();
        return;
      }
      setOpen(panel.hidden);
    });
    const toggleZoom = () => {
      const isZoomed = panel.classList.toggle('is-zoomed-2x');
      zoom.classList.toggle('is-active', isZoomed);
      const zoomPath = zoom.querySelector('path');
      if (zoomPath) {
        zoomPath.setAttribute('d', isZoomed ? ICON_ZOOM_RESTORE : ICON_ZOOM_EXPAND);
      }
      zoom.setAttribute('aria-label', isZoomed ? 'Thu nhỏ về kích thước chuẩn' : 'Phóng to x2 (khung chat và chữ to gấp đôi)');
      zoom.title = isZoomed ? 'Thu nhỏ về kích thước chuẩn' : 'Phóng to x2 (khung chat và chữ to gấp đôi)';

      if (panel.style.left && panel.style.top) {
        const rect = panel.getBoundingClientRect();
        movePanelTo(rect.left, rect.top);
      } else {
        if (!panelMoved) positionPanelAboveLauncher();
      }
      scrollMessages();
    };
    zoom.addEventListener('click', toggleZoom);
    close.addEventListener('click', () => setOpen(false));
    document.addEventListener('admin-ai:open', (event) => {
      if (event.detail?.prompt) {
        input.value = event.detail.prompt;
        autoGrow();
      }
      const shouldSend = Boolean(event.detail?.send && input.value.trim());
      setOpen(true, { skipRestore: shouldSend });
      // send: true → gửi luôn câu hỏi (ô "Hỏi trợ lý AI" ở trang Tổng quan)
      if (shouldSend) {
        // Hủy lượt khôi phục đang chạy để GET cũ về muộn không ghi đè transcript mới.
        abortActiveLoad();
        loadSeq += 1;
        restorePromise = null;
        initializedSession = true;
        sendQuestion(input.value, { skipPendingRestore: true });
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !panel.hidden) {
        if (!historyDrawer.hidden) setHistoryOpen(false);
        else setOpen(false);
      }
    });
    window.addEventListener('pagehide', () => {
      pendingUpload?.abort();
      activeStreamController?.abort();
      abortActiveLoad();
      abortActiveHistory();
      chatSync.close();
    });
    // Trở lại từ BFCache: mở lại kênh đa tab; sự kiện lỡ trong lúc trang bị đóng băng → đồng bộ bù.
    window.addEventListener('pageshow', (event) => {
      if (!event.persisted) return;
      chatSync.close();
      chatSync = createChatSyncChannel(chatSyncOptions);
      needsSync = true;
      historyDirty = true;
      if (panel.hidden || isSending) return;
      if (conversationId) void syncActiveConversation();
      else if (!initializedSession) void restoreConversation({ force: true }); // pagehide đã hủy lượt khôi phục
    });

    const reactToReply = () => {
      window.clearTimeout(replyReactionTimer);
      launcher.classList.remove('is-waiting', 'is-greeting');
      launcher.classList.add('has-new-reply');
      setMascotSpeed(1.12);
      replyReactionTimer = window.setTimeout(setWaitingMood, 900);
    };

    attach.addEventListener('click', () => fileInput.click());
    fileRemove.addEventListener('click', () => {
      pendingUpload?.abort();
      setAttachedFile(null);
      input.focus();
    });
    fileInput.addEventListener('change', () => {
      const file = fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      const extension = `.${file.name.split('.').pop().toLowerCase()}`;
      if (!ACCEPTED_FILE_TYPES.split(',').includes(extension)) {
        showFileError('Chỉ hỗ trợ tệp PDF, JPG, PNG hoặc DOCX.');
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        showFileError('Tệp quá lớn, vui lòng chọn tệp tối đa 9MB.');
        return;
      }
      showFileError('');
      setAttachedFile(file);
      input.focus();
    });

    const sendQuestion = async (rawQuestion, { skipPendingRestore = false } = {}) => {
      const current = attachment;
      const file = current?.file;
      const question = rawQuestion.trim() || (file ? 'Vui lòng xem tệp đính kèm.' : '');
      if (!question || send.disabled || isSending || isAwaitingRestore) return;

      if (!skipPendingRestore && restorePromise) {
        const queuedSeq = loadSeq;
        isAwaitingRestore = true;
        send.disabled = true;
        try {
          await restorePromise;
        } catch {
          // restoreConversation tự hiển thị trạng thái lỗi nếu có
        } finally {
          isAwaitingRestore = false;
          send.disabled = false;
        }
        // Đích gửi đã đổi (+ Mới / chọn hội thoại khác) hoặc khôi phục lỗi → giữ bản nháp, không gửi.
        if (isSending || panel.hidden || queuedSeq !== loadSeq || !initializedSession) return;
      }

      isSending = true;
      setHistoryOpen(false);
      messages.querySelector('.admin-ai-restore-banner')?.remove();
      messages.querySelector('.admin-ai-restore-loading')?.remove();
      suggestions.remove();
      appendBubble(messages, file ? `${question}\n📎 ${file.name}` : question, 'user');
      showFileError('');
      const searchingText = 'Đang tra cứu, vui lòng chờ trong giây lát…';
      const replyTurn = appendBubble(messages, file ? 'Đang tải tệp lên…' : searchingText, 'assistant');
      const replyBubble = replyTurn.querySelector('.admin-ai-bubble');
      replyBubble.classList.add('admin-ai-status');
      if (input.value === rawQuestion) {
        input.value = '';
        input.style.height = '';
      }
      send.disabled = true;
      attach.disabled = true;
      newChatBtn.disabled = true;
      launcher.classList.remove('is-waiting', 'is-greeting', 'has-new-reply');
      window.clearTimeout(replyReactionTimer);
      pendingUpload = file ? new AbortController() : null;
      scrollMessages();

      let rafId = 0;
      let expectedUid = null;
      let shouldScrollAtEnd = true; // đo TRƯỚC lần render cuối; user đang cuộn lên đọc thì không kéo xuống
      let gotDelta = false;
      const progressTimers = [];
      const clearProgressTimers = () => {
        while (progressTimers.length) window.clearTimeout(progressTimers.pop());
      };
      const startProgressStages = () => {
        clearProgressTimers();
        for (const [delayMs, label] of [
          [4000, 'Đang đối chiếu văn bản quy phạm pháp luật…'],
          [12000, 'Đang phân tích tình tiết và thẩm định căn cứ…'],
          [22000, 'Đang tổng hợp phân tích pháp lý chi tiết…'],
        ]) {
          progressTimers.push(window.setTimeout(() => {
            if (!gotDelta && isSending) replyBubble.textContent = label;
          }, delayMs));
        }
      };
      try {
        let documentIds;
        if (file) {
          const documentId = await uploadAgentDocument(file, {
            signal: pendingUpload.signal,
            idempotencyKey: current.key,
            onStatus: (stage) => {
              replyBubble.textContent = stage === 'uploading' ? 'Đang tải tệp lên…' : 'Đang đọc nội dung tài liệu…';
            }
          });
          documentIds = [documentId];
          pendingUpload = null;
          fileRemove.disabled = true; // đã tải xong, chỉ còn chờ câu trả lời
          replyBubble.textContent = searchingText;
        }
        startProgressStages();
        expectedUid = await resolveUserId();
        activeStreamController = new AbortController();
        if (!conversationId) {
          const convo = await createAgentConversation({ signal: activeStreamController.signal });
          conversationId = convo.id;
        }
        launcher.classList.remove('is-waiting', 'is-greeting', 'has-new-reply');
        launcher.classList.add('is-thinking');
        setMascotSpeed(0.82);
        await ensureLegalMarkdown();
        let streamedText = '';
        const result = await sendAgentMessageStream(conversationId, question, documentIds, {
          signal: activeStreamController.signal,
          onStatus: (status) => {
            if (!gotDelta && status?.message) {
              replyBubble.textContent = String(status.message);
            }
          },
          onDelta: (chunk) => {
            if (!gotDelta) {
              gotDelta = true;
              clearProgressTimers();
              replyBubble.classList.remove('admin-ai-status');
            }
            const shouldScroll = isNearBottom();
            streamedText += chunk;
            if (!rafId) {
              rafId = requestAnimationFrame(() => {
                rafId = 0;
                renderAnswer(replyBubble, streamedText, null);
                if (shouldScroll) scrollMessages();
              });
            }
          }
        });
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (identityChanged(expectedUid)) return;
        shouldScrollAtEnd = isNearBottom();
        replyBubble.classList.remove('admin-ai-status');
        renderAnswer(replyBubble, result.assistant_message.content, result.assistant_message.metadata?.sources || null);
        addReportAction(replyTurn, result.assistant_message);
        initializedSession = true;
        renderedMessageCount += 2;
        lastConversationUpdatedAt = result?.assistant_message?.created_at || new Date().toISOString();
        lastSyncedAt = Date.now();
        if (!conversationTitle) {
          updateHeaderContext(makeTitlePreview(question));
        }
        saveActiveConversationId(conversationId, expectedUid);
        historyDirty = true;
        chatSync.publish('updated', expectedUid, conversationId);
        reactToReply();
        if (file) setAttachedFile(null); // tài liệu chỉ dùng cho lượt này
      } catch (error) {
        shouldScrollAtEnd = isNearBottom();
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        const missingConversation = isNotFoundOrForbidden(error);
        // Admission từ chối (quá dài / quá nhiều vấn đề, chưa trừ hạn mức): giữ bản nháp để người dùng sửa hoặc tách câu hỏi
        if (error?.code === 'QUESTION_TOO_LONG' || error?.code === 'QUESTION_EXCEEDS_BUDGET' || error?.status === 413) {
          if (!input.value && rawQuestion.trim()) {
            input.value = rawQuestion;
            autoGrow();
          }
        }
        if (missingConversation) {
          conversationId = null;
          renderedMessageCount = 0;
          lastConversationUpdatedAt = null;
          updateHeaderContext('');
          saveActiveConversationId(null, expectedUid);
          historyDirty = true;
          if (!input.value && rawQuestion.trim()) {
            input.value = rawQuestion;
            autoGrow();
          }
        }
        replyBubble.classList.remove('admin-ai-status');
        if (error?.name === 'AbortError') {
          replyBubble.textContent = file ? 'Đã hủy gửi tài liệu.' : 'Đã hủy yêu cầu.';
        } else if (missingConversation) {
          replyBubble.textContent = 'Cuộc trò chuyện này không còn tồn tại. Bạn có thể gửi lại để bắt đầu cuộc trò chuyện mới.';
        } else {
          const message = error?.backendMessage || 'Hiện chưa kết nối được dịch vụ tra cứu. Vui lòng thử lại sau.';
          const documentIssue = error?.code?.startsWith('document/');
          replyBubble.textContent = file && !documentIssue
            ? `${message}\nBạn có thể gửi lại hoặc bỏ tệp đính kèm.`
            : message;
          if (file) {
            if (error?.code === 'document/failed') setAttachedFile(null);
            else if (error?.code === 'DOCUMENT_NOT_FOUND') current.key = crypto.randomUUID();
            if (!input.value && rawQuestion.trim()) input.value = rawQuestion;
          }
        }
      } finally {
        clearProgressTimers();
        isSending = false;
        pendingUpload = null;
        activeStreamController = null;
        launcher.classList.remove('is-thinking');
        if (!launcher.classList.contains('has-new-reply')) setWaitingMood();
        fileRemove.disabled = false;
        send.disabled = false;
        attach.disabled = false;
        newChatBtn.disabled = false;
        if (!panel.hidden) input.focus();
        if (shouldScrollAtEnd) scrollMessages();
        // Tab khác cập nhật trong lúc đang gửi → đồng bộ bù.
        if (needsSync && !panel.hidden) void syncActiveConversation();
      }
    };

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      sendQuestion(input.value);
    });
    messages.addEventListener('click', (event) => {
      const button = event.target.closest('[data-query]');
      if (button) sendQuestion(button.dataset.query);
    });
  }

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountAdminAssistant, { once: true });
} else {
  mountAdminAssistant();
}
