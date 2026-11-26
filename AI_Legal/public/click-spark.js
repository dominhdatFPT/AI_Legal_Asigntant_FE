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
