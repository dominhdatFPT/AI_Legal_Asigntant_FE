// Gõ lần lượt các câu gợi ý vào placeholder của ô nhập, chuyển từ <TextType /> của React Bits sang JS thuần (không gsap).
// Gắn vào <input data-text-type='{"text":["...","..."]}'>. Dừng khi người dùng bấm vào ô hoặc đã gõ chữ.
// shortcut: chỉ gõ vào placeholder; bỏ gõ sai (mistakes), typeEffect, deleteMode select, reverseMode vì trang pháp lý cần câu chuẩn.
export function mountTextType(input, options = {}) {
  const o = { text: [], typingSpeed: 55, deletingSpeed: 25, pauseDuration: 1800, initialDelay: 600, cursor: '|', ...options };
  const sentences = [].concat(o.text).filter(Boolean);
  const rest = input.placeholder;
  if (!sentences.length || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  let index = 0, shown = 0, deleting = false, timer = 0, running = false, visible = true;
  const chars = (s) => Array.from(s);

  const step = () => {
    const current = chars(sentences[index]);
    if (!deleting && shown < current.length) { shown++; timer = setTimeout(step, o.typingSpeed); }
    else if (!deleting) { deleting = true; timer = setTimeout(step, o.pauseDuration); }
    else if (shown > 0) { shown--; timer = setTimeout(step, o.deletingSpeed); }
    else { deleting = false; index = (index + 1) % sentences.length; timer = setTimeout(step, o.typingSpeed * 6); }
    input.placeholder = current.slice(0, shown).join('') + o.cursor;
  };
  const start = () => {
    if (running || !visible || document.activeElement === input || input.value) return;
    running = true; shown = 0; deleting = false;
    timer = setTimeout(step, o.initialDelay);
  };
  const stop = () => { clearTimeout(timer); running = false; input.placeholder = rest; };

  input.addEventListener('focus', stop);
  input.addEventListener('blur', start);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(input);
  } else start();
}

for (const el of document.querySelectorAll('[data-text-type]')) {
  let options = {};
  try { options = JSON.parse(el.dataset.textType || '{}'); } catch { /* cấu hình sai thì dùng mặc định */ }
  mountTextType(el, options);
}
