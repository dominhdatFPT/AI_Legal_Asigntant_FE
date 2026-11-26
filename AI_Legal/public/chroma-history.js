// Chroma Grid (React Bits) viết lại bằng JS thuần cho hai cột ảnh lịch sử ở trang Đăng nhập/Đăng ký.
// Ảnh để đen trắng; rê chuột gần cột thì một quầng sáng theo con trỏ trả lại màu thật, viền ô sáng màu cờ (đỏ hoặc vàng).
// Ô ảnh luôn trôi nên vị trí quầng sáng được tính lại cho từng ô mỗi khung hình, chỉ khi chuột đang ở gần cột.
// shortcut: chỉ chế độ spotlight, không có thẻ link/khung kính; máy cảm ứng giữ nguyên ảnh đen trắng.
(() => {
  const grid = document.querySelector('[data-history-grid]');
  if (!grid || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RADIUS = 120, SOFTNESS = 0.55, DAMPING = 0.12, FADE_OUT = 0.6, REACH = 24;
  const ACCENT = { 1945: '#e0525a', 1954: '#F2B544', 1975: '#e0525a', 1986: '#F2B544' };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const stops = (() => {
    const core = clamp(1 - SOFTNESS, 0, 0.95), out = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, u = clamp((t - core) / Math.max(0.0001, 1 - core), 0, 1);
      out.push(`rgba(0,0,0,${(1 - u * u * u * (u * (u * 6 - 15) + 10)).toFixed(3)}) ${(t * 100).toFixed(1)}%`);
    }
    return out.join(', ');
  })();
  grid.style.setProperty('--chroma-r', `${RADIUS}px`);
  grid.style.setProperty('--chroma-stops', stops);

  const tiles = [...grid.querySelectorAll('.auth-history-tile')];
  tiles.forEach((tile) => {
    const img = tile.querySelector('img');
    if (!img || tile.classList.contains('chroma-card')) return;
    tile.classList.add('chroma-card');
    img.classList.add('chroma-mono');
    const color = img.cloneNode();
    color.className = 'chroma-color';
    color.alt = '';
    const wash = document.createElement('span');
    wash.className = 'chroma-wash';
    const glow = document.createElement('span');
    glow.className = 'chroma-card-glow';
    img.after(color, wash);
    tile.append(glow);
    const year = (img.getAttribute('src').match(/(\d{4})\./) || [])[1];
    tile.style.setProperty('--chroma-accent', ACCENT[year] || '#F2B544');
  });

  const columns = [...grid.querySelectorAll('.auth-history-column')];
  const s = { x: 0, y: 0, tx: 0, ty: 0, power: 0, target: 0, primed: false };
  let raf = 0, last = 0;

  const near = (x, y) => columns.some((c) => {
    const r = c.getBoundingClientRect();
    return x > r.left - REACH && x < r.right + REACH && y > r.top - REACH && y < r.bottom + REACH;
  });

  const frame = (now) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    const follow = reduce ? 1 : 1 - Math.exp(-dt / Math.max(0.01, DAMPING * 0.32));
    s.x += (s.tx - s.x) * follow;
    s.y += (s.ty - s.y) * follow;
    const span = s.target > s.power ? 0.1 : Math.max(0.02, FADE_OUT * 0.35);
    s.power += (s.target - s.power) * (reduce ? 1 : 1 - Math.exp(-dt / span));
    if (s.target === 0 && s.power < 0.002) s.power = 0;
    grid.style.setProperty('--chroma-power', s.power.toFixed(4));
    if (s.power > 0) {
      const vh = window.innerHeight;
      for (const tile of tiles) {
        const r = tile.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) continue;
        tile.style.setProperty('--chroma-lx', `${(s.x - r.left).toFixed(1)}px`);
        tile.style.setProperty('--chroma-ly', `${(s.y - r.top).toFixed(1)}px`);
      }
      raf = requestAnimationFrame(frame); // ô vẫn trôi nên còn sáng là còn vẽ
    } else last = 0;
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    s.tx = e.clientX;
    s.ty = e.clientY;
    if (!s.primed || s.power < 0.02) { s.x = s.tx; s.y = s.ty; s.primed = true; }
    s.target = near(e.clientX, e.clientY) ? 1 : 0;
    if (s.target || s.power) wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { s.target = 0; wake(); });
})();
