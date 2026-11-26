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

export function mountStarBorder(root, options = {}) {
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
