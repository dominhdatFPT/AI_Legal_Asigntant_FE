// Nút mở Trợ lý AI siêu nhẹ (Facade pattern): 0 CSS thừa, 0 module chat, 0 WASM khi tải trang.
// Chỉ nạp /admin-ai-chat.css và /admin-ai-chat.js đúng lúc người dùng bấm nút hoặc gửi câu hỏi "Hỏi trợ lý AI".
(() => {
  if (document.querySelector('.admin-ai-chat, .ai-chat-facade')) return;

  const STYLE_ID = 'ai-chat-facade-style';
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
.ai-chat-facade{position:fixed;z-index:90;right:max(24px,env(safe-area-inset-right));bottom:max(24px,env(safe-area-inset-bottom))}
.ai-chat-facade__btn{position:relative;display:flex;align-items:center;justify-content:center;width:70px;height:70px;padding:0;color:#93000b;background:linear-gradient(145deg,#fffaf5 4%,#f4e3d7 100%);border:1px solid rgba(147,0,11,.2);border-radius:50%;box-shadow:0 10px 28px rgba(40,10,10,.24),inset 0 1px 0 rgba(255,255,255,.9);cursor:pointer;transition:transform .2s ease,box-shadow .2s ease}
.ai-chat-facade__btn:hover{transform:translateY(-3px) scale(1.035);box-shadow:0 14px 34px rgba(40,10,10,.29),inset 0 1px 0 rgba(255,255,255,.9)}
.ai-chat-facade__btn:focus-visible{outline:3px solid rgba(241,189,85,.85);outline-offset:3px}
.ai-chat-facade__btn::before{position:absolute;right:calc(100% + 12px);bottom:13px;padding:8px 11px;border:1px solid rgba(147,0,11,.12);border-radius:12px 12px 3px 12px;background:#fffaf5;box-shadow:0 5px 16px rgba(40,10,10,.12);color:#6e171d;content:"Hỏi trợ lý pháp lý";font:600 12px/1.2 "Be Vietnam Pro",system-ui,sans-serif;white-space:nowrap;opacity:0;transform:translate(5px,3px);pointer-events:none;transition:opacity .18s ease,transform .18s ease}
.ai-chat-facade__btn:hover::before,.ai-chat-facade__btn:focus-visible::before{opacity:1;transform:translate(0,0)}
.ai-chat-facade__btn dotlottie-wc{display:block;width:64px;height:64px;pointer-events:none}
.ai-chat-facade__btn.is-loading{opacity:.75;cursor:wait}
@media (max-width:640px){.ai-chat-facade{right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom))}}
@media (prefers-reduced-motion:reduce){.ai-chat-facade__btn,.ai-chat-facade__btn::before{transition:none}}
`;
    document.head.append(style);
  }

  let wrap;
  let btn;
  let loadingPromise = null;
  let loaded = false;

  const ensureStylesheet = () => {
    if (document.querySelector('link[href^="/admin-ai-chat.css"]')) return Promise.resolve();
    return new Promise((resolve) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/admin-ai-chat.css';
      link.onload = resolve;
      link.onerror = resolve;
      document.head.append(link);
    });
  };

  const activate = async (openDetail = null) => {
    if (loaded) return;
    if (loadingPromise) return loadingPromise;
    btn?.classList.add('is-loading');
    loadingPromise = (async () => {
      await Promise.all([ensureStylesheet(), import('/admin-ai-chat.js')]);
      loaded = true;
      wrap?.remove();
      document.getElementById(STYLE_ID)?.remove();
      document.removeEventListener('admin-ai:open', onExternalOpen);
      if (openDetail) {
        document.dispatchEvent(new CustomEvent('admin-ai:open', { detail: openDetail }));
      } else {
        document.getElementById('admin-ai-chat-toggle')?.click();
      }
    })().catch(() => {
      btn?.classList.remove('is-loading');
      loadingPromise = null;
    });
    return loadingPromise;
  };

  const onExternalOpen = (event) => {
    if (loaded) return;
    void activate(event.detail || {});
  };

  const mount = () => {
    if (loaded || document.querySelector('.admin-ai-chat, .ai-chat-facade')) return;
    wrap = document.createElement('section');
    wrap.className = 'ai-chat-facade';
    wrap.setAttribute('aria-label', 'Chatbot hỗ trợ tra cứu thủ tục');
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ai-chat-facade__btn';
    btn.id = 'ai-chat-facade-toggle';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Mở chatbot hỗ trợ tra cứu thủ tục');
    btn.title = 'Chatbot hỗ trợ';
    // Robot động (dotlottie trong vendor) ngay từ lần vẽ đầu, không có ảnh tĩnh; wasm được cache nên refresh vẫn nhanh.
    import('/vendor/dotlottie/dotlottie-wc.js')
      .then(({ setWasmUrl }) => {
        setWasmUrl('/vendor/dotlottie/dotlottie-player.wasm');
        return customElements.whenDefined('dotlottie-wc');
      })
      .then(() => {
        if (loaded || !btn) return;
        const player = document.createElement('dotlottie-wc');
        player.setAttribute('src', '/ai-robot.lottie');
        player.setAttribute('loop', '');
        player.setAttribute('speed', '0.48');
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) player.setAttribute('autoplay', '');
        player.setAttribute('aria-hidden', 'true');
        btn.append(player);
      })
      .catch(() => {});
    btn.addEventListener('click', () => { void activate(null); });
    wrap.append(btn);
    document.body.append(wrap);
  };

  document.addEventListener('admin-ai:open', onExternalOpen);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
})();
