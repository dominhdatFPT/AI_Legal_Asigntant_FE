// Quầng sáng đi theo con trỏ trên thẻ. Chuyển từ <SpotlightCard /> của React Bits sang JS thuần.
// Gắn vào mọi thẻ khớp selector (mặc định .office-card trong #results), kể cả thẻ được vẽ lại sau mỗi lần tìm.
// shortcut: bỏ shape beam, grain, ambient và flare khi nhấn vì trang pháp lý chỉ cần một quầng sáng nhẹ báo thẻ đang xem.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

// Dải màu tắt dần như falloff() của bản gốc: softness 0 là đĩa sắc, 1 là quầng mềm.
const falloff = (color, softness) => {
  const soft = clamp(softness, 0, 1);
  const core = (1 - soft) ** 1.5 * 0.85;
  const stop = (alpha, at) => `color-mix(in srgb, ${color} ${(alpha * 100).toFixed(2)}%, transparent) ${(at * 100).toFixed(2)}%`;
  const list = [stop(1, 0)];
  for (let i = 0; i <= 14; i++) {
    const t = core + ((1 - core) * i) / 14;
    const g = (t - core) / (1 - core);
    const smooth = 1 - g * g * (3 - 2 * g);
    const glow = Math.exp(-4.6 * g * g) * (1 - g ** 6);
    list.push(stop(smooth + (glow - smooth) * soft, t));
  }
  return list.join(', ');
};

export function mountSpotlight(container, selector, options = {}) {
  const o = { color: '#c9a45c', intensity: 0.15, size: 240, softness: 0.7, borderGlow: 0.6, proximity: 80, smoothing: 0.3, ...options };
  const fill = falloff(o.color, o.softness);
  const rim = falloff(o.color, 1);
  const cards = new Map(); // card -> { light, edge, x, y, presence, focus }
  const pointer = { x: 0, y: 0, active: false };
  let raf = 0, last = 0;

  const attach = (card) => {
    if (cards.has(card)) return;
    card.classList.add('spotlight-card');
    const light = document.createElement('span');
    light.className = 'spotlight-card__light';
    const edge = document.createElement('span');
    edge.className = 'spotlight-card__edge';
    light.setAttribute('aria-hidden', 'true');
    edge.setAttribute('aria-hidden', 'true');
    card.prepend(light);
    card.append(edge);
    const state = { light, edge, x: 0, y: 0, presence: 0, focus: null };
    card.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) { state.focus = e.target; wake(); } });
    card.addEventListener('focusout', (e) => { if (!card.contains(e.relatedTarget)) { state.focus = null; wake(); } });
    cards.set(card, state);
  };

  const tick = (now) => {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    let busy = false;
    for (const [card, s] of cards) {
      if (!card.isConnected) { cards.delete(card); continue; }
      const rect = card.getBoundingClientRect();
      let tx = s.x, ty = s.y, target = 0;
      if (s.focus && card.contains(s.focus)) {
        const box = s.focus.getBoundingClientRect();
        tx = box.left + box.width / 2 - rect.left;
        ty = box.top + box.height / 2 - rect.top;
        target = 1;
      } else if (pointer.active) {
        tx = pointer.x - rect.left;
        ty = pointer.y - rect.top;
        const gap = Math.hypot(Math.max(0, -tx, tx - rect.width), Math.max(0, -ty, ty - rect.height));
        target = gap === 0 ? 1 : o.proximity > 0 ? Math.max(0, 1 - gap / o.proximity) ** 2 : 0;
      }
      if (s.presence < 0.02 && target > 0) { s.x = tx; s.y = ty; }
      const follow = reduceMotion.matches || o.smoothing === 0 ? 1 : 1 - Math.exp(-dt / (0.015 + o.smoothing * 0.22));
      s.x += (tx - s.x) * follow;
      s.y += (ty - s.y) * follow;
      const fade = reduceMotion.matches ? 1 : 1 - Math.exp(-dt / (target > s.presence ? 0.1 : 0.32));
      s.presence += (target - s.presence) * fade;
      if (Math.abs(target - s.presence) < 0.002) s.presence = target;
      const at = `${s.x.toFixed(1)}px ${s.y.toFixed(1)}px`;
      s.light.style.background = `radial-gradient(circle ${o.size}px at ${at}, ${fill})`;
      s.edge.style.background = `radial-gradient(circle ${(o.size * 0.6).toFixed(1)}px at ${at}, ${rim})`;
      s.light.style.opacity = String(s.presence * o.intensity);
      s.edge.style.opacity = String(s.presence * o.borderGlow);
      if (Math.abs(tx - s.x) > 0.1 || Math.abs(ty - s.y) > 0.1 || s.presence !== target) busy = true;
    }
    if (busy) raf = requestAnimationFrame(tick);
  };
  function wake() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  // Chỉ đi theo chuột thật; trên màn cảm ứng quầng sáng chỉ hiện theo phím Tab.
  window.addEventListener('pointermove', (e) => {
    if (!finePointer.matches || e.pointerType !== 'mouse') return;
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true;
    if (cards.size) wake();
  }, { passive: true });
  document.addEventListener('pointerout', (e) => { if (!e.relatedTarget) { pointer.active = false; wake(); } });
  window.addEventListener('scroll', () => { if (pointer.active) wake(); }, { capture: true, passive: true });

  const scan = () => container.querySelectorAll(selector).forEach(attach);
  new MutationObserver(scan).observe(container, { childList: true });
  scan();
}

const results = document.getElementById('results');
if (results) mountSpotlight(results, ':scope > .office-card', { color: '#c9a45c', intensity: 0.16, size: 260, softness: 0.8, borderGlow: 0.7, proximity: 60, smoothing: 0.3 });
