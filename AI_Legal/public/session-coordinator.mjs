const CHANNEL = 'ai-legal:session:v2';
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const unavailable = () => Object.assign(new Error('Không thể chuẩn bị phiên. Vui lòng thử lại.'), { code: 'auth/session-unavailable' });
let databasePromise;

const database = () => {
  if (!globalThis.indexedDB) return Promise.reject(unavailable());
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const opening = indexedDB.open(CHANNEL, 1);
      opening.onupgradeneeded = () => opening.result.createObjectStore('mutex');
      opening.onerror = () => reject(opening.error || unavailable());
      opening.onblocked = () => reject(unavailable());
      opening.onsuccess = () => {
        const db = opening.result;
        db.onversionchange = () => { db.close(); databasePromise = null; };
        resolve(db);
      };
    }).catch((error) => { databasePromise = null; throw error; });
  }
  return databasePromise;
};

// Keep a readwrite transaction alive until the network operation settles.
// Competing tabs cannot start a transaction on this store in the meantime.
// Unlike a localStorage lease, this lock is never stolen while a request runs.
const indexedLock = async (task) => {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('mutex', 'readwrite');
    const store = tx.objectStore('mutex');
    let started = false;
    let finished = false;
    let value;
    let failure;
    tx.oncomplete = () => failure ? reject(failure) : resolve(value);
    tx.onabort = () => reject(failure || tx.error || unavailable());
    const pump = () => {
      const reading = store.get('session');
      reading.onsuccess = () => {
        if (!started) {
          started = true;
          Promise.resolve().then(task).then(
            (result) => { value = result; finished = true; },
            (error) => { failure = error; finished = true; }
          );
        }
        if (!finished) pump();
      };
    };
    pump();
  });
};

export const withSessionLock = (task) => {
  if (globalThis.navigator?.locks?.request) {
    return navigator.locks.request(CHANNEL, { mode: 'exclusive' }, task);
  }
  // No unlocked network fallback if both locking APIs are unavailable.
  return indexedLock(task);
};

export function createSessionCoordinator({ send, onAnonymous = () => {}, onExternalChange = () => {} }) {
  const generationKey = CHANNEL + ':generation';
  const legacyLeaseKey = CHANNEL + ':lease';
  // Không lưu jti hoặc trạng thái lease vào Web Storage (chỉ giữ trong RAM của tab để chuẩn bảo mật).
  try { globalThis.sessionStorage?.removeItem(legacyLeaseKey); } catch {}
  let state = null;
  let validUntil = 0;
  let flight = null;
  let revision = 0;
  let generation = null;
  let channel;
  const readGeneration = () => {
    try { return localStorage.getItem(generationKey) || 'initial'; }
    catch { throw unavailable(); }
  };
  const invalidate = () => { revision += 1; state = null; validUntil = 0; };
  const syncGeneration = () => {
    const current = readGeneration();
    if (generation !== null && generation !== current) invalidate();
    generation = current;
  };
  const advance = () => {
    const next = globalThis.crypto?.randomUUID?.() || Date.now() + ':' + Math.random();
    try { localStorage.setItem(generationKey, next); }
    catch { throw unavailable(); }
    generation = next;
    invalidate();
  };
  const matches = (expected) => Boolean(expected
    && expected.generation === generation && expected.revision === revision
    && state?.state === 'ready' && state.jti === expected.jti
    && state.user_id === expected.user_id);
  try { channel = new BroadcastChannel(CHANNEL); } catch {}
  const receive = (message) => {
    if (!['refresh', 'login', 'logout'].includes(message?.reason)) return;
    const previous = generation;
    try { syncGeneration(); } catch { invalidate(); return; }
    // BroadcastChannel and storage can deliver the same or a delayed notification.
    if (previous !== null && previous !== generation) onExternalChange(message.reason);
  };
  if (channel) channel.onmessage = (event) => receive(event.data);
  const onStorage = (event) => {
    if (event.key !== CHANNEL || !event.newValue) return;
    try { receive(JSON.parse(event.newValue)); } catch {}
  };
  globalThis.addEventListener?.('storage', onStorage);
  const publish = (reason) => {
    const message = { reason, nonce: Math.random().toString(36).slice(2) };
    try { channel?.postMessage(message); } catch {}
    try { localStorage.setItem(CHANNEL, JSON.stringify(message)); } catch {}
  };

  // Call only while holding withSessionLock; never acquire the lock recursively.
  const prepareLocked = async (rejectedJti = null) => {
    const version = revision;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const startedAt = Date.now();
      const data = await send(rejectedJti);
      if (revision !== version || readGeneration() !== generation) throw unavailable();
      if (data?.state === 'retry') {
        await delay(250 * (attempt + 1));
        continue;
      }
      if (data?.state !== 'ready' && data?.state !== 'anonymous') throw unavailable();
      if (data.state === 'ready' && (!data.jti || !data.user_id || !(data.expires_in > 30))) throw unavailable();
      if (data.renewed) advance();
      state = { ...data, generation, revision };
      validUntil = data.state === 'ready'
        ? startedAt + Math.min(30000, (data.expires_in - 30) * 1000)
        : Date.now() + 3000;
      if (data.state === 'anonymous') onAnonymous(state);
      if (data.renewed) publish('refresh');
      return state;
    }
    throw unavailable();
  };

  const changed = () => Object.assign(new Error('Phiên đã thay đổi. Vui lòng thử lại.'), { code: 'auth/session-changed' });
  const ensure = async ({ force = false, rejectedJti = null, expected = null } = {}) => {
    syncGeneration();
    if (expected && !matches(expected)) throw changed();
    if (flight) {
      const result = await flight;
      if (expected) throw changed();
      syncGeneration();
      if (result.generation !== generation || result.revision !== revision) return ensure({ force, rejectedJti });
      if (!rejectedJti || result?.jti !== rejectedJti) return result;
      return ensure({ force: true, rejectedJti });
    }
    if (!force && state && Date.now() < validUntil && (!rejectedJti || state.jti !== rejectedJti)) return state;
    const running = withSessionLock(async () => {
      syncGeneration();
      if (expected && !matches(expected)) throw changed();
      return prepareLocked(rejectedJti);
    });
    flight = running;
    try { return await running; }
    finally { if (flight === running) flight = null; }
  };

  const current = (expected) => withSessionLock(() => {
    syncGeneration();
    return matches(expected);
  });
  const mutate = (task, reason) => withSessionLock(async () => {
    syncGeneration();
    // Persist before sending; even a failed/ambiguous login invalidates old requests.
    advance();
    const result = await task();
    advance();
    publish(reason);
    return result;
  });
  const end = (expected, data) => withSessionLock(async () => {
    syncGeneration();
    if (!matches(expected)) return false;
    // Check actual cookies as well, including changes whose notification is delayed.
    await prepareLocked();
    if (!matches(expected)) return false;
    invalidate();
    state = { state: 'anonymous', ...data, generation, revision };
    validUntil = Infinity;
    onAnonymous(state);
    return true;
  });
  const logout = (task, userId) => {
    const expected = {
      generation: generation ?? readGeneration(), revision,
      user_id: userId || state?.user_id, jti: state?.jti,
    };
    return withSessionLock(async () => {
      syncGeneration();
      if (!expected.user_id || expected.generation !== generation || expected.revision !== revision) return false;
      const currentSession = await prepareLocked();
      if (currentSession.state === 'ready' && (
        currentSession.user_id !== expected.user_id
        || (expected.jti && currentSession.jti !== expected.jti && !currentSession.renewed)
      )) return false;
      await task(currentSession);
      advance();
      publish('logout');
      return true;
    });
  };
  return { ensure, mutate, invalidate, current, end, logout };
}
