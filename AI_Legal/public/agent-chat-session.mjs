// Điều phối khôi phục phiên & đồng bộ đa tab cho AI Chatbot theo chuẩn AI Cloud:
// - Server (Supabase + RS256 JWT + DB ownership check) là nguồn chân lý duy nhất.
// - KHÔNG lưu nội dung tin nhắn, tiêu đề hay dữ liệu cá nhân trong localStorage/sessionStorage.
// - Chỉ giữ con trỏ mờ (UUID hoặc '__new__') trong sessionStorage theo từng user trong phiên tab hiện tại.

export const ACTIVE_CONV_STORAGE_PREFIX = 'ai_legal_active_conv_';
export const NEW_CHAT_SENTINEL = '__new__';
export const CHAT_SYNC_CHANNEL = 'ai-legal:agent-chat:v1';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_SYNC_TYPES = new Set(['updated', 'deleted']);

const defaultStorage = () => {
  try {
    return globalThis.sessionStorage || null;
  } catch {
    return null;
  }
};

export const isValidConversationId = (value) =>
  typeof value === 'string' && UUID_RE.test(value.trim());

// Chỉ khớp theo code: 404 DOCUMENT_NOT_FOUND hay 403 khác không có nghĩa là hội thoại đã mất.
export const isNotFoundOrForbidden = (error) =>
  error?.code === 'CONVERSATION_NOT_FOUND'
  || error?.code === 'CONVERSATION_FORBIDDEN';

export const isUnauthorized = (error) =>
  error?.status === 401
  || error?.code === 'UNAUTHORIZED'
  || error?.code === 'TOKEN_EXPIRED';

export const pointerKeyFor = (userId) =>
  userId ? `${ACTIVE_CONV_STORAGE_PREFIX}${String(userId)}` : null;

export const readConversationPointer = (userId, storage = defaultStorage()) => {
  const key = pointerKeyFor(userId);
  if (!key || !storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    if (raw === NEW_CHAT_SENTINEL) return NEW_CHAT_SENTINEL;
    const trimmed = raw.trim();
    if (isValidConversationId(trimmed)) return trimmed;
    storage.removeItem(key);
    return null;
  } catch {
    return null;
  }
};

export const writeConversationPointer = (userId, value, storage = defaultStorage()) => {
  const key = pointerKeyFor(userId);
  if (!key || !storage) return;
  try {
    if (value === NEW_CHAT_SENTINEL) {
      storage.setItem(key, NEW_CHAT_SENTINEL);
    } else if (isValidConversationId(value)) {
      storage.setItem(key, value.trim());
    } else {
      storage.removeItem(key);
    }
  } catch {
    // Trình duyệt chặn storage: chatbot vẫn hoạt động bình thường nhờ nguồn server.
  }
};

export const clearAllConversationPointers = (storage = defaultStorage()) => {
  if (!storage) return;
  try {
    const keysToRemove = [];
    if (typeof storage.length === 'number' && typeof storage.key === 'function') {
      for (let i = 0; i < storage.length; i += 1) {
        const key = storage.key(i);
        if (typeof key === 'string' && key.startsWith(ACTIVE_CONV_STORAGE_PREFIX)) {
          keysToRemove.push(key);
        }
      }
    }
    for (const key of keysToRemove) {
      storage.removeItem(key);
    }
  } catch {
    // Bỏ qua nếu môi trường không cho duyệt storage.
  }
};

// Chọn tối đa maxCandidates hội thoại gần nhất để khôi phục, ưu tiên hội thoại đã có tiêu đề
// (tránh hội thoại rỗng phát sinh nếu lượt gửi đầu tiên bị lỗi mạng trước khi lưu tin nhắn).
export const pickResumeCandidates = (items, { excludeIds = [], maxCandidates = 3 } = {}) => {
  if (!Array.isArray(items) || maxCandidates <= 0) return [];
  const excluded = new Set(excludeIds.filter(Boolean).map((id) => String(id).toLowerCase()));
  const titled = [];
  const untitled = [];
  const seen = new Set();

  for (const item of items) {
    const id = typeof item?.id === 'string' ? item.id.trim() : '';
    if (!isValidConversationId(id)) continue;
    const lowered = id.toLowerCase();
    if (excluded.has(lowered) || seen.has(lowered)) continue;
    seen.add(lowered);
    if (typeof item?.title === 'string' && item.title.trim()) {
      titled.push(item);
    } else {
      untitled.push(item);
    }
  }

  return [...titled, ...untitled].slice(0, maxCandidates);
};

const identityDrifted = (expectedUid, getCurrentUserId) => {
  if (typeof getCurrentUserId !== 'function') return false;
  const current = getCurrentUserId();
  // Cache user bị xóa (đổi tài khoản/đăng xuất) cũng là mất định danh.
  return !current || String(current) !== String(expectedUid);
};

// Luồng khôi phục chuẩn AI Cloud:
// 1. Nếu tab hiện tại đã chọn rõ "+ Cuộc trò chuyện mới" ('__new__') -> giữ màn hình mới.
// 2. Nếu có con trỏ UUID hợp lệ trong sessionStorage -> tải trực tiếp hội thoại đó (1 request).
//    Nếu đã bị xóa/không có quyền/rỗng -> xóa con trỏ cũ và rơi xuống bước 3.
// 3. Nếu mở tab mới / mở lại trình duyệt / đăng nhập lại -> hỏi server lấy hội thoại gần nhất có tin nhắn.
export async function resolveInitialConversation({
  resolveUserId,
  getCurrentUserId,
  storage = defaultStorage(),
  getConversation,
  listConversations,
  signal,
  pageSize = 20,
}) {
  const uid = await resolveUserId();
  if (signal?.aborted) throw Object.assign(new Error('aborted'), { name: 'AbortError' });
  if (!uid) return { mode: 'anonymous' };
  const userId = String(uid);

  const pointer = readConversationPointer(userId, storage);
  if (pointer === NEW_CHAT_SENTINEL) {
    return { mode: 'new', userId };
  }

  const excludeIds = [];
  if (pointer) {
    try {
      const detail = await getConversation(pointer, { signal, quiet: true });
      if (signal?.aborted || identityDrifted(userId, getCurrentUserId)) {
        return { mode: 'stale', userId };
      }
      if (detail?.id && Array.isArray(detail.messages) && detail.messages.length > 0) {
        writeConversationPointer(userId, detail.id, storage);
        return { mode: 'resumed', userId, conversation: detail, source: 'pointer' };
      }
      // Con trỏ chỉ vào hội thoại rỗng -> bỏ qua để tìm hội thoại thực gần nhất
      writeConversationPointer(userId, null, storage);
      excludeIds.push(pointer);
    } catch (error) {
      if (error?.name === 'AbortError' || signal?.aborted) throw error;
      if (identityDrifted(userId, getCurrentUserId)) return { mode: 'stale', userId };
      if (isUnauthorized(error)) return { mode: 'anonymous' };
      if (isNotFoundOrForbidden(error)) {
        writeConversationPointer(userId, null, storage);
        excludeIds.push(pointer);
      } else {
        throw error;
      }
    }
  }

  let listData;
  try {
    listData = await listConversations({ page: 1, pageSize, signal, quiet: true });
  } catch (error) {
    if (error?.name === 'AbortError' || signal?.aborted) throw error;
    if (identityDrifted(userId, getCurrentUserId)) return { mode: 'stale', userId };
    if (isUnauthorized(error)) return { mode: 'anonymous' };
    throw error;
  }

  if (signal?.aborted || identityDrifted(userId, getCurrentUserId)) {
    return { mode: 'stale', userId };
  }

  const candidates = pickResumeCandidates(listData?.items, { excludeIds, maxCandidates: 3 });
  for (const candidate of candidates) {
    try {
      const detail = await getConversation(candidate.id, { signal, quiet: true });
      if (signal?.aborted || identityDrifted(userId, getCurrentUserId)) {
        return { mode: 'stale', userId };
      }
      if (detail?.id && Array.isArray(detail.messages) && detail.messages.length > 0) {
        writeConversationPointer(userId, detail.id, storage);
        return {
          mode: 'resumed',
          userId,
          conversation: detail,
          history: listData,
          source: 'latest',
        };
      }
    } catch (error) {
      if (error?.name === 'AbortError' || signal?.aborted) throw error;
      if (identityDrifted(userId, getCurrentUserId)) return { mode: 'stale', userId };
      if (isUnauthorized(error)) return { mode: 'anonymous' };
      if (isNotFoundOrForbidden(error)) continue;
      throw error;
    }
  }

  writeConversationPointer(userId, null, storage);
  return { mode: 'empty', userId, history: listData };
}

// Kênh đồng bộ giữa các tab cùng trình duyệt: chỉ truyền { type, userId, conversationId }, KHÔNG truyền nội dung tin nhắn.
export function createChatSyncChannel({
  onEvent = () => {},
  channelName = CHAT_SYNC_CHANNEL,
  ChannelClass = globalThis.BroadcastChannel,
} = {}) {
  const originTabId = globalThis.crypto?.randomUUID?.()
    || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let channel = null;

  if (typeof ChannelClass === 'function') {
    try {
      channel = new ChannelClass(channelName);
      channel.onmessage = (event) => {
        const msg = event?.data;
        if (!msg || typeof msg !== 'object') return;
        if (msg.originTabId === originTabId) return;
        if (!VALID_SYNC_TYPES.has(msg.type)) return;
        if (!msg.userId || !isValidConversationId(msg.conversationId)) return;
        onEvent({
          type: msg.type,
          userId: String(msg.userId),
          conversationId: msg.conversationId.trim(),
        });
      };
    } catch {
      channel = null;
    }
  }

  return {
    publish(type, userId, conversationId) {
      if (!channel || !VALID_SYNC_TYPES.has(type) || !userId || !isValidConversationId(conversationId)) return;
      try {
        channel.postMessage({
          type,
          userId: String(userId),
          conversationId: conversationId.trim(),
          originTabId,
        });
      } catch {
        // Bỏ qua nếu kênh đã đóng
      }
    },
    close() {
      if (!channel) return;
      try {
        channel.onmessage = null;
        channel.close();
      } catch {}
      channel = null;
    },
  };
}
