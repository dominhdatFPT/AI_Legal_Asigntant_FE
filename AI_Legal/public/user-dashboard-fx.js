// Gộp 7 hiệu ứng giao diện trang Tổng quan thành 1 request duy nhất, nạp chậm sau vẽ trang.

// --- text-loop.js ---
(() => {
// Dải chữ chạy theo đường cong, chuyển từ <TextLoop /> của React Bits sang JS thuần.
// Gắn vào phần tử có data-text-loop='{"text":"...", ...}'.
// shortcut: chỉ giữ shape wave/line, ribbon, edgeFade, pauseOnHover; bỏ cross/draggable/scrollBoost/outline vì trang chưa dùng.
const SVG = 'http://www.w3.org/2000/svg';
const VIEW_W = 1200;
const FADE_STEPS = 8;
let uid = 0;

const smootherstep = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const wrap = (v, length) => ((v % length) + length) % length;
const node = (tag, attrs = {}) => {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) el.setAttribute(k, String(v));
  return el;
};

const buildPath = (shape, curviness, ribbonWidth, viewH) => {
  const cy = viewH / 2;
  const room = Math.max(20, cy - ribbonWidth / 2 - 6);
  if (shape === 'line') return `M -320 ${cy} L ${VIEW_W + 320} ${cy}`;
  const a = Math.min(Math.max(0, curviness) * 2.2, room * 2);
  return `M -320 ${cy} Q -160 ${cy - a} 0 ${cy} T 320 ${cy} T 640 ${cy} T 960 ${cy} T 1280 ${cy} T ${VIEW_W + 320} ${cy}`;
};

function mountTextLoop(root, options = {}) {
  const o = {
    text: 'React ✦ Bits', shape: 'wave', speed: 90, direction: 'forward', separator: '✦',
    curviness: 90, tilt: 0, fontSize: 46, fontWeight: 800, letterSpacing: 2, uppercase: true,
    color: undefined, ribbon: true, ribbonColor: '#5227FF', ribbonWidth: 86, edgeFade: 0,
    pauseOnHover: true, viewHeight: 520, ribbonBorder: undefined, ribbonBorderWidth: 2, separatorIcon: undefined, ...options
  };
  const id = `text-loop-${++uid}`;
  const viewH = o.viewHeight;
  const cx = VIEW_W / 2;
  const d = buildPath(o.shape, o.curviness, o.ribbonWidth, viewH);
  const base = o.uppercase ? String(o.text).toLocaleUpperCase('vi') : String(o.text);
  const unit = `${base}${o.separator ? ` ${o.separator} ` : '   '}`;
  const fill = o.color || (o.ribbon ? '#ffffff' : 'currentColor');
  const textStyle = `font-size:${o.fontSize}px;font-weight:${o.fontWeight};letter-spacing:${o.letterSpacing}px`;

  root.classList.add('text-loop');
  const svg = node('svg', { class: 'text-loop-svg', viewBox: `0 0 ${VIEW_W} ${viewH}`, preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true', focusable: 'false' });
  const defs = node('defs');
  const layer = node('g');

  const width = Math.min(1, Math.max(0, o.edgeFade)) * 0.3;
  if (width > 0) {
    const grad = node('linearGradient', { id: `${id}-fade`, x1: 0, y1: 0, x2: 1, y2: 0 });
    const stops = [];
    for (let i = 0; i <= FADE_STEPS; i++) stops.push([i / FADE_STEPS * width, smootherstep(i / FADE_STEPS)]);
    for (let i = FADE_STEPS; i >= 0; i--) stops.push([1 - i / FADE_STEPS * width, smootherstep(i / FADE_STEPS)]);
    for (const [offset, opacity] of stops) grad.append(node('stop', { offset, 'stop-color': '#fff', 'stop-opacity': opacity }));
    const mask = node('mask', { id: `${id}-mask`, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: VIEW_W, height: viewH });
    mask.append(node('rect', { width: VIEW_W, height: viewH, fill: `url(#${id}-fade)` }));
    defs.append(grad, mask);
    layer.setAttribute('mask', `url(#${id}-mask)`);
  }

  const measure = node('text', { class: 'text-loop-measure', style: textStyle });
  // separatorIcon: thay mọi dấu ngăn bằng icon Material Symbols (tên icon phải có trong icon_names của trang).
  const fillText = (target, reps) => {
    target.replaceChildren();
    const full = unit.repeat(reps);
    if (!o.separatorIcon || !o.separator) { target.textContent = full; return; }
    full.split(o.separator).forEach((part, i) => {
      if (i) {
        const icon = node('tspan', { class: 'text-loop-icon' });
        icon.textContent = o.separatorIcon;
        target.append(icon, ' ');
      }
      target.append(document.createTextNode(part));
    });
  };
  fillText(measure, 1);
  const group = node('g', { transform: o.tilt ? `rotate(${o.tilt} ${cx} ${viewH / 2})` : undefined });
  const path = node('path', {
    id, d, fill: 'none', stroke: o.ribbon ? o.ribbonColor : 'none', 'stroke-width': o.ribbon ? o.ribbonWidth : 0,
    'stroke-linecap': 'round', 'stroke-linejoin': 'round'
  });
  const makeText = () => {
    const t = node('text', { class: 'text-loop-text', style: textStyle, fill, 'dominant-baseline': 'central', lengthAdjust: 'spacing' });
    const tp = node('textPath', { href: `#${id}`, startOffset: 0 });
    t.append(tp);
    return [t, tp];
  };
  const [headText, head] = makeText();
  const [tailText, tail] = makeText();
  // Viền mảnh hai mép dải (thêm so với bản gốc): vẽ một đường rộng hơn nằm dưới dải.
  if (o.ribbon && o.ribbonBorder) {
    group.append(node('path', {
      d, fill: 'none', stroke: o.ribbonBorder, 'stroke-width': o.ribbonWidth + o.ribbonBorderWidth * 2,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    }));
  }
  group.append(path, headText, tailText);
  layer.append(group);
  svg.append(defs, measure, layer);
  root.replaceChildren(svg);

  let length = 0;
  const layout = () => {
    try {
      length = path.getTotalLength();
      const unitWidth = measure.getComputedTextLength();
      const reps = unitWidth > 0 ? Math.max(1, Math.round(length / unitWidth)) : 1;
      for (const [t, tp] of [[headText, head], [tailText, tail]]) {
        fillText(tp, reps);
        t.setAttribute('textLength', length);
      }
    } catch { /* SVG chưa vẽ được (ẩn) thì đo lại khi font tải xong */ }
  };
  layout();
  document.fonts?.ready.then(layout).catch(() => {});

  let travel = 0;
  const apply = () => {
    if (!length) return;
    const offset = wrap(travel, length);
    head.setAttribute('startOffset', offset);
    tail.setAttribute('startOffset', offset - length);
  };
  apply();

  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const velocity = Math.max(0, o.speed) * (o.direction === 'reverse' ? -1 : 1);
  let hoverScale = 1;
  let hoverTarget = 1;
  let frame = 0;
  let last = 0;
  const tick = (now) => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    // Dừng dần khi rê chuột vào, chạy lại dần khi rời ra (thay cho gsap.to trong bản gốc).
    hoverScale += (hoverTarget - hoverScale) * (1 - Math.exp(-dt / (hoverTarget ? 0.3 : 0.2)));
    travel += velocity * hoverScale * dt;
    apply();
    frame = requestAnimationFrame(tick);
  };
  const start = () => { if (!frame) { last = 0; frame = requestAnimationFrame(tick); } };
  const stop = () => { cancelAnimationFrame(frame); frame = 0; };
  if (o.pauseOnHover) {
    root.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') hoverTarget = 0; });
    root.addEventListener('pointerleave', () => { hoverTarget = 1; });
  }
  // Chỉ chạy khi dải chữ đang nằm trong màn hình.
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop())).observe(root);
  else start();
}

for (const el of document.querySelectorAll('[data-text-loop]')) {
  let options = {};
  try { options = JSON.parse(el.dataset.textLoop || '{}'); } catch { /* cấu hình sai thì dùng mặc định */ }
  mountTextLoop(el, options);
}
})();

// --- star-border.js ---
(() => {
// Vệt sáng chạy quanh viền khung, chuyển từ <StarBorder /> của React Bits sang JS thuần.
// Gắn vào phần tử có data-star-border='{"color":"#c9a45c", ...}'.
// shortcut: chỉ giữ vệt sáng + đuôi + tăng tốc khi rê chuột; bỏ sparkle/dust/clickPulse vì khung pháp lý cần tiết chế.
const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const PAD = 24;

const hexRgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// Điểm nằm cách góc trên-trái s px theo chu vi hình chữ nhật bo góc (chạy chiều kim đồng hồ).
const pointAt = (s, w, h, r) => {
  const sides = [w - 2 * r, h - 2 * r, w - 2 * r, h - 2 * r];
  const arc = Math.PI * r / 2;
  const segs = [];
  const starts = [[r, 0, 1, 0, w - r, r, -Math.PI / 2], [w, r, 0, 1, w - r, h - r, 0], [w - r, h, -1, 0, r, h - r, Math.PI / 2], [0, h - r, 0, -1, r, r, Math.PI]];
  for (let i = 0; i < 4; i++) { segs.push(['line', sides[i], starts[i]]); segs.push(['arc', arc, starts[i]]); }
  for (const [kind, len, [sx, sy, dx, dy, cx, cy, a0]] of segs) {
    if (s <= len) {
      if (kind === 'line') return [sx + dx * s, sy + dy * s];
      const a = a0 + s / r;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    }
    s -= len;
  }
  return [r, 0];
};

function mountStarBorder(root, options = {}) {
  if (reduce) return;
  const o = { color: '#c9a45c', trailColor: '#93000b', duration: 6, thickness: 1.5, trail: 0.22, glow: 0.5, hoverSpeed: 2.2, ...options };
  const canvas = document.createElement('canvas');
  canvas.className = 'star-border__light';
  canvas.setAttribute('aria-hidden', 'true');
  root.classList.add('star-border');
  root.append(canvas);
  const ctx = canvas.getContext('2d');
  const head = hexRgb(o.color), tailRgb = hexRgb(o.trailColor);
  let w = 0, h = 0, r = 12, per = 1;

  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = root.offsetWidth; h = root.offsetHeight;
    r = Math.min(parseFloat(getComputedStyle(root).borderTopLeftRadius) || 0, w / 2, h / 2);
    per = 2 * (w + h) - 8 * r + 2 * Math.PI * r;
    canvas.width = (w + PAD * 2) * dpr; canvas.height = (h + PAD * 2) * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, PAD * dpr, PAD * dpr);
  };
  resize();
  new ResizeObserver(resize).observe(root);

  let pos = 0, speed = 1, target = 1, frame = 0, last = 0;
  const draw = () => {
    ctx.clearRect(-PAD, -PAD, w + PAD * 2, h + PAD * 2);
    const len = per * o.trail, steps = 48;
    ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    let prev = pointAt(((pos - len) % per + per) % per, w, h, r);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const p = pointAt(((pos - len + len * t) % per + per) % per, w, h, r);
      const [cr, cg, cb] = mix(tailRgb, head, t);
      ctx.strokeStyle = `rgba(${cr},${cg},${cb},${t * t})`;
      ctx.lineWidth = o.thickness + t * o.thickness;
      ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
      prev = p;
    }
    const g = ctx.createRadialGradient(prev[0], prev[1], 0, prev[0], prev[1], 10);
    g.addColorStop(0, `rgba(${head.join(',')},${0.9 * o.glow + 0.1})`);
    g.addColorStop(1, `rgba(${head.join(',')},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(prev[0], prev[1], 10, 0, Math.PI * 2); ctx.fill();
  };
  const tick = (now) => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    speed += (target - speed) * (1 - Math.exp(-dt / 0.35));
    pos = (pos + per / o.duration * speed * dt) % per;
    draw();
    frame = requestAnimationFrame(tick);
  };
  const start = () => { if (!frame) { last = 0; frame = requestAnimationFrame(tick); } };
  const stop = () => { cancelAnimationFrame(frame); frame = 0; };
  root.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') target = o.hoverSpeed; });
  root.addEventListener('pointerleave', () => { target = 1; });
  root.addEventListener('focusin', () => { target = o.hoverSpeed; });
  root.addEventListener('focusout', () => { target = 1; });
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(root);
}

for (const el of document.querySelectorAll('[data-star-border]')) {
  let options = {};
  try { options = JSON.parse(el.dataset.starBorder || '{}'); } catch { /* cấu hình sai thì dùng mặc định */ }
  mountStarBorder(el, options);
}
})();

// --- click-spark.js ---
(() => {
// Tia sáng nhỏ toả ra khi bấm, chuyển từ <ClickSpark /> của React Bits sang JS thuần.
// Bắt sự kiện chung cho các phần tử khớp SELECTOR (kể cả thẻ do JS vẽ sau), không cần bọc từng nút.
// shortcut: chỉ giữ shape line; bỏ circle/star/x và tuỳ chọn easing vì trang chỉ dùng một kiểu.
const SELECTOR = '[data-click-spark], #dashboard-search-btn, .ask-ai__form button, .quick-card, .latest-app__btn--primary';
const COLORS = ['#c9a45c', '#e2b866'];
const COUNT = 8, SIZE = 10, RADIUS = 24, DURATION = 450;

if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
  const canvas = document.createElement('canvas');
  canvas.className = 'click-spark-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  let sparks = [], frame = 0;

  const fit = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  fit();
  addEventListener('resize', fit);

  const tick = (now) => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    sparks = sparks.filter((s) => now - s.t < DURATION);
    for (const s of sparks) {
      const p = (now - s.t) / DURATION;
      const e = p * (2 - p); // ease-out
      const dist = e * RADIUS, len = SIZE * (1 - e);
      ctx.strokeStyle = s.color; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.x + dist * Math.cos(s.a), s.y + dist * Math.sin(s.a));
      ctx.lineTo(s.x + (dist + len) * Math.cos(s.a), s.y + (dist + len) * Math.sin(s.a));
      ctx.stroke();
    }
    frame = sparks.length ? requestAnimationFrame(tick) : 0;
  };

  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.target.closest?.(SELECTOR)) return;
    const t = performance.now();
    for (let i = 0; i < COUNT; i++) sparks.push({ x: e.clientX, y: e.clientY, a: (2 * Math.PI * i) / COUNT, t, color: COLORS[i % COLORS.length] });
    if (!frame) frame = requestAnimationFrame(tick);
  });
}
})();

// --- pixel-swap.js ---
(() => {
// Mặt sau thẻ hiện ra theo từng ô vuông khi rê chuột, chuyển từ <PixelSwap /> của React Bits sang JS thuần.
// Tự gắn mặt sau vào mỗi .quick-card sau khi user-dashboard-data.js vẽ thẻ.
// shortcut: chỉ giữ kiểu lan từ vị trí con trỏ, dùng easing thay spring, bỏ intro/các pattern khác.
const CELL = 14, SPREAD = 260, GROW = 180;
const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

const backFor = (card) => {
  const official = card.querySelector('.quick-card__meta')?.textContent || card.querySelector('.quick-card__name')?.textContent || '';
  const back = document.createElement('span');
  back.className = 'quick-card__back';
  back.setAttribute('aria-hidden', 'true');
  back.innerHTML = `<span class="quick-card__back-eyebrow"><span class="material-symbols-outlined">balance</span>Thủ tục hành chính</span>
    <span class="quick-card__back-name"></span>
    <span class="quick-card__back-cta">Bắt đầu soạn đơn<span class="material-symbols-outlined">arrow_forward</span></span>`;
  back.querySelector('.quick-card__back-name').textContent = official;
  return back;
};

const mount = (card) => {
  if (card.querySelector('.quick-card__back')) return;
  const back = backFor(card);
  card.append(back);
  let cells = [], frame = 0, dir = 0, t0 = 0, fromT = 0;

  const build = (ox, oy) => {
    const w = card.offsetWidth, h = card.offsetHeight;
    const cols = Math.ceil(w / CELL), rows = Math.ceil(h / CELL);
    const max = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy)) || 1;
    cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * CELL, y = r * CELL;
      cells.push([x, y, (Math.hypot(x + CELL / 2 - ox, y + CELL / 2 - oy) / max) * SPREAD]);
    }
  };
  // elapsed tính theo hướng hiện tại; khi lùi thì ô xa nhất tắt trước.
  const render = (elapsed) => {
    let d = '', done = true;
    for (const [x, y, delay] of cells) {
      const local = dir > 0 ? elapsed - delay : elapsed - (SPREAD - delay);
      let p = Math.min(1, Math.max(0, local / GROW));
      p = p * p * (3 - 2 * p);
      if (dir < 0) p = 1 - p;
      if (p < 1 && dir > 0 || p > 0 && dir < 0) done = false;
      if (p <= 0) continue;
      const s = CELL * p + 0.6, off = (CELL - s) / 2;
      d += `M${x + off} ${y + off}h${s}v${s}h${-s}z`;
    }
    back.style.clipPath = d ? `path('${d}')` : 'inset(50%)';
    return done;
  };
  const tick = (now) => {
    const done = render(now - t0);
    if (done) { frame = 0; if (dir > 0) back.style.clipPath = 'none'; return; }
    frame = requestAnimationFrame(tick);
  };
  const run = (d, ox, oy) => {
    if (dir === d) return;
    if (d > 0 || !cells.length) build(ox, oy);
    dir = d; t0 = performance.now();
    if (!frame) frame = requestAnimationFrame(tick);
  };
  const local = (e) => { const b = card.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') run(1, ...local(e)); });
  card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') run(-1, ...local(e)); });
  card.addEventListener('focus', () => { if (card.matches(':focus-visible')) run(1, card.offsetWidth / 2, card.offsetHeight / 2); });
  card.addEventListener('blur', () => run(-1, card.offsetWidth / 2, card.offsetHeight / 2));
};

const host = document.getElementById('featured-procedures');
if (host && !reduce && finePointer) {
  const scan = () => host.querySelectorAll('.quick-card').forEach(mount);
  scan();
  new MutationObserver(scan).observe(host, { childList: true, subtree: true });
}
})();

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

// --- text-type.js ---
(() => {
// Gõ lần lượt các câu gợi ý vào placeholder của ô nhập, chuyển từ <TextType /> của React Bits sang JS thuần (không gsap).
// Gắn vào <input data-text-type='{"text":["...","..."]}'>. Dừng khi người dùng bấm vào ô hoặc đã gõ chữ.
// shortcut: chỉ gõ vào placeholder; bỏ gõ sai (mistakes), typeEffect, deleteMode select, reverseMode vì trang pháp lý cần câu chuẩn.
function mountTextType(input, options = {}) {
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
})();

// --- jelly-radio.js ---
(() => {
// Hàng nút chọn "thạch": nút được chọn phồng lên, nút bên cạnh bị đẩy ra. Chuyển từ <JellyRadio /> của React Bits sang JS thuần.
// Gắn lên <select data-jelly-radio='{...}'>: select bị ẩn nhưng vẫn giữ giá trị và phát sự kiện change,
// nên code lọc sẵn có (user-dashboard-data.js) không phải sửa gì.
// shortcut: bỏ motion, tự viết lò xo tắt dần; bỏ icon, controlled value và RTL vì ô lọc không dùng tới.
const SIZES = { sm: [28, 12, 12], md: [36, 13, 16], lg: [44, 14, 20] };
const DEFAULTS = {
  chipColor: '#27272a', activeColor: '#f5f5f5', textColor: '#f5f5f5', activeTextColor: '#18181b',
  size: 'md', gap: 8, radius: 18, swell: 0.2, barge: 6, shrink: 0.05, jelly: 1, bounce: 0.25, stagger: 22, stiffness: 580
};
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Một giá trị chạy theo lò xo (giống spring của motion: stiffness, mass, damping = 2√(km)(1-bounce)).
function springValue(v) {
  return { v, vel: 0, to: v, k: 0, m: 1, c: 0, wait: 0 };
}
const setSpring = (s, to, k, m, bounce, delay) => {
  Object.assign(s, { to, k, m, c: 2 * Math.sqrt(k * m) * (1 - bounce), wait: delay });
};
const jump = (s, to) => Object.assign(s, { v: to, vel: 0, to, wait: 0 });
const step = (s, dt) => {
  if (s.wait > 0) { s.wait -= dt; return true; }
  const a = (-s.k * (s.v - s.to) - s.c * s.vel) / s.m;
  s.vel += a * dt; s.v += s.vel * dt;
  if (Math.abs(s.v - s.to) < 1e-3 && Math.abs(s.vel) < 1e-2) { s.v = s.to; s.vel = 0; return false; }
  return true;
};

function mountJellyRadio(select, options = {}) {
  const o = { ...DEFAULTS, ...options };
  const [h, font, px] = SIZES[o.size] ?? SIZES.md;
  const items = [...select.options].map((op) => ({ value: op.value, label: op.textContent.trim(), disabled: op.disabled }));

  const group = document.createElement('div');
  group.className = 'jelly-radio';
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-label', select.getAttribute('aria-label') || 'Lựa chọn');
  Object.entries({
    '--jr-chip': o.chipColor, '--jr-active': o.activeColor, '--jr-text': o.textColor, '--jr-active-text': o.activeTextColor,
    '--jr-gap': `${o.gap}px`, '--jr-radius': `${o.radius}px`, '--jr-h': `${h}px`, '--jr-font': `${font}px`, '--jr-px': `${px}px`
  }).forEach(([k, v]) => group.style.setProperty(k, v));

  const chips = items.map((it) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'jelly-radio__chip';
    b.setAttribute('role', 'radio');
    b.disabled = !!it.disabled;
    b.innerHTML = '<span class="jelly-radio__skin"><span class="jelly-radio__label"></span></span>';
    b.querySelector('.jelly-radio__label').textContent = it.label;
    group.append(b);
    return b;
  });
  const mv = chips.map(() => ({ x: springValue(0), sx: springValue(1), sy: springValue(1) }));
  let at = -1, widths = [], raf = 0, last = 0;

  const paint = () => chips.forEach((b, i) => {
    b.style.transform = `translateX(${mv[i].x.v}px) scale(${mv[i].sx.v}, ${mv[i].sy.v})`;
  });
  const tick = (t) => {
    const dt = Math.min(0.032, (t - last) / 1000 || 0.016); last = t;
    let busy = false;
    // chia nhỏ bước để lò xo cứng không bị nổ số khi máy chậm
    for (let n = 0; n < 4; n++) mv.forEach((m) => { busy = step(m.x, dt / 4) | step(m.sx, dt / 4) | step(m.sy, dt / 4) || busy; });
    paint();
    raf = busy ? requestAnimationFrame(tick) : 0;
  };

  const apply = (sel, instant) => {
    const push = ((widths[sel] ?? 0) * o.swell) / 2 + o.barge;
    mv.forEach((m, i) => {
      const far = Math.abs(i - sel);
      const x = Math.sign(i - sel) * push;
      const s = i === sel ? 1 + o.swell : 1 - o.shrink;
      if (instant || reduceMotion.matches) { jump(m.x, x); jump(m.sx, s); jump(m.sy, s); return; }
      const k = o.stiffness * (1 - 0.12 * Math.min(far, 3));
      const inFlight = m.x.vel || m.sx.vel || m.sy.vel;
      const delay = inFlight ? 0 : (far * o.stagger) / 1000;
      const j = o.jelly;
      setSpring(m.x, x, k, 0.9, o.bounce, delay);
      setSpring(m.sx, s, k * (1 + 0.24 * j), 0.9 - 0.1 * j, Math.min(0.85, o.bounce + 0.3 * j), delay);
      setSpring(m.sy, s, k * (1 - 0.14 * j), 0.9 + 0.05 * j, o.bounce, delay + 0.05 * j);
    });
    if (instant || reduceMotion.matches) { cancelAnimationFrame(raf); raf = 0; paint(); }
    else if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };

  const mark = (sel) => {
    at = sel;
    chips.forEach((b, i) => {
      b.dataset.on = String(i === sel);
      b.setAttribute('aria-checked', String(i === sel));
      b.tabIndex = i === sel ? 0 : -1;
    });
  };
  const measure = () => {
    widths = chips.map((b) => b.offsetWidth);
    const maxW = Math.max(0, ...widths);
    group.style.setProperty('--jr-pad-x', `${Math.ceil((maxW * o.swell * 1.3) / 2 + o.barge) + 2}px`);
    group.style.setProperty('--jr-pad-y', `${Math.ceil(((chips[0]?.offsetHeight ?? 0) * o.swell) / 2) + 2}px`);
    apply(at, true);
  };

  // Đồng bộ khi code khác đổi select.value (vd. nút "Xoá bộ lọc"), lúc đó không có sự kiện change.
  const sync = () => {
    const i = Math.max(0, items.findIndex((it) => it.value === select.value));
    if (i !== at) { mark(i); apply(i, true); }
  };

  const commit = (i, instant) => {
    if (i === at || !items[i] || items[i].disabled) return;
    mark(i);
    apply(i, instant);
    select.value = items[i].value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const stepFrom = (i, dir) => {
    let j = i;
    for (let n = 0; n < items.length; n++) { j = (j + dir + items.length) % items.length; if (!items[j].disabled) return j; }
    return i;
  };
  chips.forEach((b, i) => {
    b.addEventListener('click', (e) => commit(i, e.detail === 0));
    b.addEventListener('keydown', (e) => {
      const next = { ArrowRight: stepFrom(i, 1), ArrowDown: stepFrom(i, 1), ArrowLeft: stepFrom(i, -1), ArrowUp: stepFrom(i, -1),
        Home: stepFrom(-1, 1), End: stepFrom(items.length, -1), ' ': i, Enter: i }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      commit(next, true);
      chips[next].focus();
    });
  });

  select.hidden = true;
  select.after(group);
  mark(Math.max(0, items.findIndex((it) => it.value === select.value)));
  measure();
  new ResizeObserver(measure).observe(group);
  document.fonts?.ready.then(measure);
  select._jellySync = sync;
}

// Khung tổng quan bị vẽ lại khi chuyển màn hình, nên theo dõi DOM để gắn lại và đồng bộ giá trị.
const scan = () => document.querySelectorAll('select[data-jelly-radio]').forEach((sel) => {
  if (sel._jellySync) return sel._jellySync();
  let opts = {};
  try { opts = JSON.parse(sel.dataset.jellyRadio || '{}'); } catch { /* giữ mặc định */ }
  mountJellyRadio(sel, opts);
});
let queued = false;
new MutationObserver(() => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; scan(); });
}).observe(document.body, { childList: true, subtree: true });
scan();
})();
