// Chữ hiện dần từ mờ sang rõ theo từng từ, chuyển từ <BlurText /> của React Bits sang JS thuần (Web Animations thay motion).
// Gắn vào phần tử có data-blur-text='{"delay":90, ...}'. Phần tử con (vd. tên người dùng) được giữ nguyên làm một khối.
// shortcut: chỉ giữ effect blur, animateBy words, trigger load/view; bỏ zoom/tilt/drift, loop, hover/click, focusOnHover vì trang chưa dùng.
const AXES = { top: ['Y', -1], bottom: ['Y', 1], left: ['X', -1], right: ['X', 1] };

export function mountBlurText(root, options = {}) {
  const o = { delay: 200, stepDuration: 0.35, blur: 10, distance: 50, direction: 'top', start: 0, trigger: 'view', ...options };
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const pieces = [];
  for (const child of [...root.childNodes]) {
    if (child.nodeType === Node.TEXT_NODE) {
      const frag = document.createDocumentFragment();
      for (const part of child.textContent.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { frag.append(' '); continue; }
        const span = document.createElement('span');
        span.textContent = part;
        frag.append(span);
        pieces.push(span);
      }
      child.replaceWith(frag);
    } else if (child.nodeType === Node.ELEMENT_NODE && !child.hidden) pieces.push(child); // phần tử đang ẩn (vd. số đếm) để nguyên, nếu không inline-block sẽ làm nó hiện ra
  }
  const [axis, sign] = AXES[o.direction] || AXES.top;
  const move = (v) => `translate${axis}(${v}px)`;
  const frames = [
    { filter: `blur(${o.blur}px)`, opacity: 0, transform: move(sign * o.distance), offset: 0 },
    { filter: `blur(${o.blur / 2}px)`, opacity: 0.5, transform: move((-sign * o.distance) / 10), offset: 0.5 },
    { filter: 'blur(0px)', opacity: 1, transform: move(0), offset: 1 }
  ];
  for (const p of pieces) { p.style.display = 'inline-block'; p.style.opacity = '0'; }
  const play = () => pieces.forEach((p, i) => {
    p.style.opacity = '';
    p.animate(frames, { duration: o.stepDuration * 2000, delay: o.start + i * o.delay, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' });
  });
  if (o.trigger === 'load' || !('IntersectionObserver' in window)) return play();
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); play(); } }, { threshold: 0.1 });
  io.observe(root);
}

for (const el of document.querySelectorAll('[data-blur-text]')) {
  let options = {};
  try { options = JSON.parse(el.dataset.blurText || '{}'); } catch { /* cấu hình sai thì dùng mặc định */ }
  mountBlurText(el, options);
}
