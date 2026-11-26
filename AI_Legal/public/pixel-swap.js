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
