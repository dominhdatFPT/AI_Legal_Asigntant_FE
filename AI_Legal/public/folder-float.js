// Bìa hồ sơ mở ra, các bước bay lên phía trên. Chuyển từ <FolderFloat /> của React Bits sang JS thuần.
// Markup có sẵn trong HTML (.folder-float[data-folder-float]); file này tính vị trí từng thẻ và bật/tắt data-open.
// shortcut: bỏ matter-js (thả trôi, kéo ném thẻ) vì trang pháp lý không cần trò chơi vật lý; thẻ là link nên bỏ onSelect/closeOnSelect.
const GAP = 12, ROW = 48;
const jitter = (i) => { const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return x - Math.floor(x); };

// Xếp thẻ thành hàng trong bề rộng 2*spread, hàng sau nằm cao hơn hàng trước.
const layout = (widths, spread, lift, tilt) => {
  const rows = [];
  let row = [], width = 0;
  widths.forEach((pw, i) => {
    if (row.length && width + GAP + pw > spread * 2) { rows.push({ items: row, width }); row = []; width = 0; }
    row.push({ i, pw });
    width += (row.length > 1 ? GAP : 0) + pw;
  });
  if (row.length) rows.push({ items: row, width });
  const pos = [];
  rows.forEach((r, ri) => {
    let x = -r.width / 2;
    const shift = (ri % 2 ? 1 : -1) * Math.min(10, spread * 0.06);
    r.items.forEach(({ i, pw }) => {
      const j = jitter(i);
      pos[i] = { x: x + pw / 2 + shift, y: -lift - ri * ROW - j * 4, r: tilt * (j * 2 - 1) };
      x += pw + GAP;
    });
  });
  return { pos, rows: rows.length };
};

export function mountFolderFloat(root) {
  if (root.dataset.ffMounted) return;
  root.dataset.ffMounted = '1';
  const o = { spread: 250, lift: 22, tilt: 4, ...JSON.parse(root.dataset.folderFloat || '{}') };
  const items = [...root.querySelectorAll('.folder-float__item')];
  const trigger = root.querySelector('.folder-float__trigger');
  root.style.setProperty('--ff-n', items.length);

  const place = () => {
    const spread = Math.min(o.spread, (root.parentElement.clientWidth || 400) / 2 - 8);
    const { pos, rows } = layout(items.map((el) => el.offsetWidth), spread, o.lift, o.tilt);
    items.forEach((el, i) => {
      el.style.setProperty('--i', i);
      el.style.setProperty('--x', `${pos[i].x.toFixed(1)}px`);
      el.style.setProperty('--y', `${pos[i].y.toFixed(1)}px`);
      el.style.setProperty('--r', `${pos[i].r.toFixed(2)}deg`);
    });
    root.style.marginTop = `${o.lift + rows * ROW}px`;
  };
  const set = (open) => {
    root.toggleAttribute('data-open', open);
    trigger.setAttribute('aria-expanded', String(open));
    items.forEach((el) => { el.tabIndex = open ? 0 : -1; el.setAttribute('aria-hidden', String(!open)); });
  };
  place();
  document.fonts?.ready.then(place);
  new ResizeObserver(place).observe(root.parentElement);
  set(false);
  trigger.addEventListener('click', () => set(!root.hasAttribute('data-open')));
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.hasAttribute('data-open')) { set(false); trigger.focus(); } });
  // Tự mở một lần khi bìa lọt vào màn hình, để cả máy cảm ứng cũng thấy các bước.
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setTimeout(() => set(true), 250); } }, { threshold: 0.6 });
  io.observe(root);
}

// Bảng hồ sơ được vẽ lại bằng JS nên theo dõi DOM để gắn khi khung trống xuất hiện.
const scan = () => document.querySelectorAll('[data-folder-float]').forEach(mountFolderFloat);
scan();
const host = document.getElementById('my-applications-body');
if (host) new MutationObserver(scan).observe(host, { childList: true, subtree: true });
