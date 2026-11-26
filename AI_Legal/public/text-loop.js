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

export function mountTextLoop(root, options = {}) {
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
