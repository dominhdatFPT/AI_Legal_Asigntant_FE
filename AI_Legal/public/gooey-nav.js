// Gooey Nav (React Bits) viết lại bằng JS thuần cho cặp Đăng nhập / Đăng ký ở thanh trên trang auth.
// Viên vàng nằm sau mục đang chọn; đổi mục thì viên vỡ thành giọt, giọt bay sang mục mới và dính lại thành viên.
// shortcut: dùng bộ lọc SVG "goo" (blur + ngưỡng alpha) thay cho shader WebGL của bản gốc; không có props theme/size/hover.
// Mục đang chọn là link có aria-current="page" (auth-deck.js đặt lại mỗi lần đổi khung).
(() => {
  const nav = document.querySelector('[data-gooey-nav]');
  if (!nav) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const links = [...nav.querySelectorAll('.gooey-nav__link')];
  const goo = document.createElement('span');
  goo.className = 'gooey-nav__goo';
  goo.setAttribute('aria-hidden', 'true');
  const pill = document.createElement('span');
  pill.className = 'gooey-nav__pill';
  goo.append(pill);
  nav.prepend(goo);
  if (!document.getElementById('gooey-nav-filter')) {
    document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><filter id="gooey-nav-filter"><feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/><feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10"/></filter></svg>');
  }

  const activeLink = () => links.find((a) => a.getAttribute('aria-current') === 'page')
    || links.find((a) => a.classList.contains(`nav-${document.documentElement.dataset.authMode}`));
  let current = null;
  const place = (link) => {
    pill.style.width = `${link.offsetWidth}px`;
    pill.style.height = `${link.offsetHeight}px`;
    pill.style.transform = `translate(${link.offsetLeft}px, ${link.offsetTop}px)`;
  };

  const burst = (from, to) => {
    const count = 12;
    const fx = from.offsetLeft + from.offsetWidth / 2, fy = from.offsetTop + from.offsetHeight / 2;
    const tx = to.offsetLeft + to.offsetWidth / 2, ty = to.offsetTop + to.offsetHeight / 2;
    for (let i = 0; i < count; i++) {
      const drop = document.createElement('span');
      drop.className = 'gooey-nav__drop';
      const size = 10 + Math.random() * 10;
      Object.assign(drop.style, { width: `${size}px`, height: `${size}px`, left: `${-size / 2}px`, top: `${-size / 2}px` });
      goo.append(drop);
      const angle = Math.random() * Math.PI * 2, spread = 18 + Math.random() * 28;
      const mx = (fx + tx) / 2 + Math.cos(angle) * spread, my = (fy + ty) / 2 + Math.sin(angle) * spread * 0.6;
      drop.animate([
        { transform: `translate(${fx + (Math.random() - 0.5) * from.offsetWidth * 0.6}px, ${fy}px) scale(1)` },
        { transform: `translate(${mx}px, ${my}px) scale(.85)`, offset: 0.45 },
        { transform: `translate(${tx + (Math.random() - 0.5) * to.offsetWidth * 0.5}px, ${ty}px) scale(.4)` }
      ], { duration: 520 + Math.random() * 260, delay: Math.random() * 90, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' })
        .finished.then(() => drop.remove(), () => drop.remove());
    }
    // Viên cũ co lại thành giọt, viên mới phồng lên khi giọt tới (lắc nhẹ như bản gốc)
    pill.animate([{ transform: pill.style.transform, opacity: 1 }, { transform: `${pill.style.transform} scale(.3)`, opacity: 0 }], { duration: 220, easing: 'ease-in' });
    place(to);
    pill.animate([
      { transform: `${pill.style.transform} scale(.2)`, opacity: 0 },
      { transform: `${pill.style.transform} scale(.2)`, opacity: 0, offset: 0.55 },
      { transform: `${pill.style.transform} scale(1.08, .9)`, opacity: 1, offset: 0.8 },
      { transform: `${pill.style.transform} scale(.97, 1.03)`, offset: 0.9 },
      { transform: pill.style.transform, opacity: 1 }
    ], { duration: 820, easing: 'ease-out' });
  };

  const sync = (animate) => {
    const next = activeLink();
    if (!next) return;
    if (animate && current && current !== next && !reduced.matches && typeof pill.animate === 'function') burst(current, next);
    else place(next);
    current = next;
  };

  nav.classList.add('is-gooey');
  sync(false);
  // auth-deck.js đổi data-auth-mode (bấm link, bấm khung sau, Back/Forward) → chạy hiệu ứng
  new MutationObserver(() => sync(true)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-auth-mode'] });
  new ResizeObserver(() => current && place(current)).observe(nav);
  document.fonts?.ready.then(() => current && place(current));
})();
