// Gộp 5 hiệu ứng giao diện trang Tìm nơi nộp thành 1 request duy nhất, nạp chậm sau vẽ trang.

// --- blur-text.js ---
(() => {
// Chữ hiện dần từ mờ sang rõ theo từng từ, chuyển từ <BlurText /> của React Bits sang JS thuần (Web Animations thay motion).
// Gắn vào phần tử có data-blur-text='{"delay":90, ...}'. Phần tử con (vd. tên người dùng) được giữ nguyên làm một khối.
// shortcut: chỉ giữ effect blur, animateBy words, trigger load/view; bỏ zoom/tilt/drift, loop, hover/click, focusOnHover vì trang chưa dùng.
const AXES = { top: ['Y', -1], bottom: ['Y', 1], left: ['X', -1], right: ['X', 1] };

function mountBlurText(root, options = {}) {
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
})();

// --- spotlight-card.js ---
(() => {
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

function mountSpotlight(container, selector, options = {}) {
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
})();

// --- spring-check.js ---
(() => {
// Ô tick có lò xo: ô phồng nhẹ, nền đổ màu, dấu tick tự vẽ, chữ mờ và có vạch gạch ngang. Chuyển từ <SpringCheck /> của React Bits sang JS thuần.
// Gắn lên <button class="spring-check" data-key="...">Nhãn</button>; trạng thái được nhớ trong trình duyệt (localStorage).
// shortcut: bỏ motion, controlled value, size/icon tuỳ biến và hướng gạch từ phải vì danh sách giấy tờ chỉ cần một kiểu.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const SWELL = 0.18, STRIKE_LAG = 0.12, DONE_OPACITY = 0.55;
const STIFFNESS = 420, BOUNCE = 0.2;
const SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5L9.5 17L19 7" pathLength="1"/></svg>';

const load = (key) => { try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { return {}; } };
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* chế độ riêng tư: chỉ không nhớ */ } };

function mountSpringChecks(root, storageKey) {
  const saved = load(storageKey);
  root.querySelectorAll('button.spring-check').forEach((b) => {
    const label = b.textContent.trim();
    b.type = 'button';
    b.setAttribute('role', 'checkbox');
    b.innerHTML = `<span class="spring-check__box"><span class="spring-check__fill"></span>${SVG}</span><span class="spring-check__label"><span class="spring-check__text"></span></span>`;
    b.querySelector('.spring-check__text').textContent = label;
    const box = b.querySelector('.spring-check__box'), fill = b.querySelector('.spring-check__fill');
    const path = b.querySelector('path'), word = b.querySelector('.spring-check__label'), rule = b.querySelector('.spring-check__text');
    const s = { v: 0, vel: 0, to: 0 };
    let raf = 0, last = 0;
    const paint = () => {
      const t = s.v, c = clamp01(t);
      fill.style.transform = `scale(${Math.max(0, t).toFixed(3)})`;
      box.style.transform = `scale(${(1 + SWELL * Math.sin(Math.PI * c) * (s.to ? 1 : 0.4)).toFixed(3)})`;
      path.style.strokeDashoffset = (1 - clamp01((t - 0.25) / 0.75)).toFixed(3);
      // vạch gạch là nền của chữ inline nên chạy nối tiếp qua từng dòng khi nhãn xuống dòng
      rule.style.backgroundSize = `${(clamp01((t - STRIKE_LAG) / (1 - STRIKE_LAG)) * 100).toFixed(1)}% 1.5px`;
      word.style.opacity = (1 - (1 - DONE_OPACITY) * c).toFixed(3);
    };
    const tick = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
      const c = 2 * Math.sqrt(STIFFNESS) * (1 - BOUNCE);
      for (let n = 0; n < 4; n++) { s.vel += (-STIFFNESS * (s.v - s.to) - c * s.vel) * dt / 4; s.v += s.vel * dt / 4; }
      const done = Math.abs(s.v - s.to) < 1e-3 && Math.abs(s.vel) < 1e-2;
      if (done) { s.v = s.to; s.vel = 0; }
      paint();
      raf = done ? 0 : requestAnimationFrame(tick);
    };
    const set = (on, instant) => {
      s.to = on ? 1 : 0;
      b.setAttribute('aria-checked', String(on));
      b.dataset.on = String(on);
      if (instant || reduceMotion.matches) { s.v = s.to; s.vel = 0; cancelAnimationFrame(raf); raf = 0; paint(); }
      else if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    b.addEventListener('click', () => {
      const on = b.getAttribute('aria-checked') !== 'true';
      set(on);
      saved[b.dataset.key] = on;
      save(storageKey, saved);
    });
    set(!!saved[b.dataset.key], true);
  });
}

const prep = document.querySelector('.prep-box');
if (prep) mountSpringChecks(prep, 'loc-prep-checks');
})();

// --- warm-tooltip.js ---
(() => {
// Nhãn gợi ý bật ra mềm (thu nhỏ + mờ nhoè rồi hiện rõ). Chuyển từ <WarmTooltip /> của React Bits sang JS thuần.
// Gắn lên <button data-warm-tooltip="Nội dung">: rê chuột chờ 400ms, Tab hiện ngay, chạm/bấm để bật tắt, Esc hoặc bấm ra ngoài để đóng.
// shortcut: bỏ group (nhiều tooltip dùng chung độ trễ), glide và lean theo con trỏ vì trang chỉ có một nút gợi ý.
const DELAY = 400, GAP = 8;
let uid = 0;

function mountWarmTooltip(trigger) {
  const tip = document.createElement('span');
  tip.className = 'warm-tooltip';
  tip.id = `warm-tooltip-${++uid}`;
  tip.setAttribute('role', 'tooltip');
  tip.textContent = trigger.dataset.warmTooltip;
  tip.hidden = true;
  document.body.append(tip);
  trigger.setAttribute('aria-describedby', tip.id);
  let timer = 0, pinned = false;

  const place = () => {
    const r = trigger.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight;
    const above = r.top - h - GAP > 8;
    const left = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2));
    tip.style.left = `${left}px`;
    tip.style.top = `${above ? r.top - h - GAP : r.bottom + GAP}px`;
    tip.dataset.side = above ? 'top' : 'bottom';
    tip.style.setProperty('--wt-arrow', `${r.left + r.width / 2 - left}px`);
  };
  const show = () => { clearTimeout(timer); if (!tip.hidden) return; tip.hidden = false; place(); tip.dataset.open = ''; trigger.setAttribute('aria-expanded', 'true'); };
  const hide = () => { clearTimeout(timer); pinned = false; tip.hidden = true; delete tip.dataset.open; trigger.setAttribute('aria-expanded', 'false'); };

  trigger.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') timer = setTimeout(show, DELAY); });
  trigger.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !pinned) hide(); });
  trigger.addEventListener('focus', () => { if (trigger.matches(':focus-visible')) show(); });
  trigger.addEventListener('blur', hide);
  trigger.addEventListener('click', (e) => { e.preventDefault(); if (tip.hidden || !pinned) { pinned = true; show(); } else hide(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !tip.hidden) hide(); });
  document.addEventListener('pointerdown', (e) => { if (!tip.hidden && !trigger.contains(e.target)) hide(); });
  addEventListener('scroll', () => { if (!tip.hidden) place(); }, { capture: true, passive: true });
  addEventListener('resize', () => { if (!tip.hidden) place(); });
}

document.querySelectorAll('[data-warm-tooltip]').forEach(mountWarmTooltip);
})();

// --- gradual-blur.js ---
(() => {
// Mép mờ dần ở cạnh một khung cuộn: nhiều lớp backdrop-filter chồng nhau, mỗi lớp mạnh hơn khi gần mép. Chuyển từ <GradualBlur /> của React Bits sang JS thuần.
// autoHide: tự mờ đi khi đã cuộn tới cuối (hoặc không có gì để cuộn), nên chỉ hiện khi bên dưới còn thẻ.
// shortcut: chỉ làm cạnh dưới trong khung cha (không target 'page', không trái/phải, không hoverIntensity) vì chỉ dùng cho cột kết quả.
const CURVES = { linear: (t) => t, bezier: (t) => t * t * (3 - 2 * t), 'ease-in': (t) => t * t, 'ease-out': (t) => 1 - (1 - t) * (1 - t) };
const clamp01 = (v) => Math.min(Math.max(v, 0), 1);

function mountGradualBlur(host, scroller, { height = '6rem', strength = 2, layers = 8, curve = 'linear', exponential = true,
  tint = 'transparent', duration = 0.3, className = '' } = {}) {
  const root = document.createElement('div');
  root.className = `gradual-blur${className ? ` ${className}` : ''}`;
  root.setAttribute('aria-hidden', 'true');
  root.style.height = typeof height === 'number' ? `${height}px` : height;
  const count = Math.min(Math.max(Math.round(layers) || 1, 1), 16);
  const shape = CURVES[curve] || CURVES.linear;
  const maxBlur = Math.max(strength, 0) * 12;
  const level = (u) => { const t = shape(clamp01(u)); return maxBlur * (exponential ? (2 ** (4 * t) - 1) / 15 : t); };
  const fade = `${duration}s ease-out`;
  for (let i = 0; i < count; i++) {
    const a = level(i / count), b = level((i + 1) / count);
    const layer = document.createElement('div');
    const filter = `blur(calc(${Math.sqrt(Math.max(b * b - a * a, 0)).toFixed(3)}px * var(--gradual-blur-reveal, 1)))`;
    const mask = `linear-gradient(to bottom, transparent ${(i / count * 100).toFixed(2)}%, #000 ${((i + 1) / count * 100).toFixed(2)}%)`;
    Object.assign(layer.style, { position: 'absolute', inset: '0', backdropFilter: filter, webkitBackdropFilter: filter, maskImage: mask, webkitMaskImage: mask, transition: `backdrop-filter ${fade}` });
    root.append(layer);
  }
  if (tint !== 'transparent') {
    const stops = Array.from({ length: 9 }, (_, k) => {
      const u = k / 8, t = shape(u);
      return `rgba(0,0,0,${(t * t * t * (t * (t * 6 - 15) + 10)).toFixed(3)}) ${(u * 100).toFixed(1)}%`;
    }).join(', ');
    const wash = document.createElement('div');
    Object.assign(wash.style, { position: 'absolute', inset: '0', background: tint, maskImage: `linear-gradient(to bottom, ${stops})`,
      webkitMaskImage: `linear-gradient(to bottom, ${stops})`, opacity: 'var(--gradual-blur-reveal, 1)', transition: `opacity ${fade}` });
    root.append(wash);
  }
  host.append(root);

  const update = () => {
    const room = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;
    root.style.setProperty('--gradual-blur-reveal', clamp01(room / Math.max(root.offsetHeight, 1)).toFixed(3));
  };
  scroller.addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  const ro = new ResizeObserver(update);
  ro.observe(scroller);
  new MutationObserver(() => [...scroller.children].forEach((c) => ro.observe(c))).observe(scroller, { childList: true, subtree: true });
  [...scroller.children].forEach((c) => ro.observe(c));
  update();
  return root;
}

const section = document.getElementById('results-section');
const body = section?.querySelector('.results-body');
if (body) mountGradualBlur(section, body, { height: 72, strength: 1.5, layers: 8, curve: 'bezier', tint: 'rgba(58,6,12,.55)', className: 'results-fade' });
})();
