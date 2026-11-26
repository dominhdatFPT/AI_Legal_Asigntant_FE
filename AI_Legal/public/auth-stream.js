import { ensureSession, getApiBaseUrl } from '/auth-api.js';

export function openAuthenticatedEventSource(path, { onNotification, onOpen = () => {}, onClose = () => {} } = {}) {
  let stream = null;
  let timer = 0;
  let attempt = 0;
  let connecting = false;
  let stopped = false;
  let suspended = false;
  let hasOpenedOnce = false;
  const safeCall = (fn) => { Promise.resolve().then(() => fn?.()).catch(() => {}); };
  const close = () => {
    const active = stream;
    stream?.close();
    stream = null;
    clearTimeout(timer);
    timer = 0;
    if (active) safeCall(onClose);
  };
  const schedule = (ms) => {
    clearTimeout(timer);
    if (!stopped && !suspended) timer = setTimeout(() => { close(); void connect(true); }, ms);
  };
  const connect = async (forceSession = false) => {
    if (stopped || suspended || connecting || stream) return;
    if (document.hidden || navigator.onLine === false) return schedule(5000);
    connecting = true;
    try {
      const session = await ensureSession({ force: forceSession });
      if (stopped || suspended) return;
      if (session.state !== 'ready') return stop();
      const base = await getApiBaseUrl();
      if (stopped || suspended) return;
      const current = new EventSource(base + path, { withCredentials: true });
      stream = current;
      current.addEventListener('notification', (event) => {
        let payload = null;
        if (event?.data) {
          try { payload = JSON.parse(event.data); } catch {}
        }
        safeCall(() => onNotification?.(payload));
      });
      current.onopen = () => {
        if (stream !== current) return;
        attempt = 0;
        const isReconnect = hasOpenedOnce;
        hasOpenedOnce = true;
        safeCall(() => onOpen({ isReconnect })); // REST catches events missed during disconnection.
        schedule(Math.max(1000, (session.expires_in - 60) * 1000));
      };
      current.onerror = () => {
        if (stream !== current) return;
        close(); // Disable native reconnect; it would bypass the session gate.
        schedule(Math.min(60000, 1000 * (2 ** Math.min(attempt++, 6))));
      };
    } catch {
      close();
      schedule(Math.min(60000, 1000 * (2 ** Math.min(attempt++, 6))));
    } finally {
      connecting = false;
    }
  };
  // A timer may represent either a retry or renewal before access expiry.
  const tick = () => { close(); void connect(true); };
  const onVisibility = () => {
    if (document.hidden) return;
    if (stream && stream.readyState !== 2) return; // EventSource.CLOSED === 2; giữ kết nối đang sống
    tick();
  };
  const onOnline = () => tick();
  const onPageHide = () => { suspended = true; close(); };
  const onPageShow = (event) => {
    const wasSuspended = suspended;
    suspended = false;
    if (!event?.persisted && !wasSuspended) return; // Trình duyệt mới nạp trang: đã connect() rồi
    tick();
  };
  function stop() {
    stopped = true;
    close();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('online', onOnline);
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('pageshow', onPageShow);
    window.removeEventListener('ai-legal:session-ended', stop);
  }
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('online', onOnline);
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('pageshow', onPageShow);
  window.addEventListener('ai-legal:session-ended', stop);
  void connect(false);
  return stop;
}
