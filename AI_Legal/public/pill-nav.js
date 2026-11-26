// Thanh menu dạng viên thuốc: rê chuột thì một vòng tròn đỏ đô dâng lên trong mục và chữ cuộn sang chữ trắng,
// chấm vàng dưới mục đang mở trượt (lò xo) từ trang trước sang trang hiện tại. Chuyển từ <PillNav /> của React Bits sang JS thuần.
// Gắn lên thanh menu có sẵn (.unav-links trong partials/user-header.html) nên server vẫn đánh dấu mục đang chọn như cũ.
// shortcut: bỏ glide, indicator 'pill', layout joined/split, theme dark và menu gập (burger); màn hẹp vẫn cuộn ngang như cũ.
// Hiệu ứng mở màn (logo bật, thanh trải ra) chỉ chạy lần đầu trong phiên, không lặp mỗi lần chuyển trang.
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const PREV_KEY = 'pn-prev-active';
const ss = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* bỏ qua */ } } };

export function mountPillNav(nav) {
  const dot = document.createElement('span');
  dot.className = 'pill-nav__dot';
  dot.setAttribute('aria-hidden', 'true');
  let links = [], dotX = 0, vel = 0, alpha = 0, raf = 0, last = 0;

  const enhance = () => {
    links = [...nav.querySelectorAll('a.unav-link')];
    links.forEach((a) => {
      if (a.querySelector('.pill-nav__face')) return;
      const label = a.textContent.trim();
      a.textContent = '';
      a.insertAdjacentHTML('beforeend', '<span class="pill-nav__fill" aria-hidden="true"></span><span class="pill-nav__face"></span><span class="pill-nav__face-alt" aria-hidden="true"></span>');
      a.querySelector('.pill-nav__face').textContent = label;
      a.querySelector('.pill-nav__face-alt').textContent = label;
      a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') a.toggleAttribute('data-hover', true); });
      a.addEventListener('pointerleave', () => a.removeAttribute('data-hover'));
      a.addEventListener('focus', () => { if (a.matches(':focus-visible')) a.toggleAttribute('data-hover', true); });
      a.addEventListener('blur', () => a.removeAttribute('data-hover'));
    });
    if (!dot.isConnected) nav.append(dot);
    measure();
  };
  // vòng tròn phải đủ to để phủ kín mục khi dâng từ đáy lên
  const measure = () => links.forEach((a) => a.style.setProperty('--pn-fill', `${Math.ceil(2 * Math.hypot(a.offsetWidth / 2, a.offsetHeight)) + 2}px`));
  const center = (a) => a.offsetLeft + a.offsetWidth / 2;
  const active = () => links.find((a) => a.getAttribute('aria-current') === 'page' || a.classList.contains('is-active'));

  const paint = () => {
    const pull = Math.min(Math.abs(vel) / 700, 2.2);
    dot.style.transform = `translate3d(${dotX.toFixed(2)}px,0,0) scaleX(${(1 + pull).toFixed(3)})`;
    dot.style.opacity = alpha.toFixed(3);
  };
  const tick = (now) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now;
    const target = active();
    let busy = false;
    if (target) {
      const c = center(target), k = 360, zeta = 1 - 0.5 * 0.3, steps = Math.ceil(dt * 240), h = dt / steps;
      for (let i = 0; i < steps; i++) { vel += (-k * (dotX - c) - 2 * zeta * Math.sqrt(k) * vel) * h; dotX += vel * h; }
      alpha += (1 - alpha) * (1 - Math.exp(-dt / 0.1));
      busy = Math.abs(dotX - c) > 0.05 || Math.abs(vel) > 0.5 || alpha < 0.999;
      if (!busy) { dotX = c; vel = 0; alpha = 1; }
    }
    paint();
    if (busy) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };

  enhance();
  const target = active();
  if (target) {
    const prev = links.find((a) => a.dataset.path === ss.get(PREV_KEY));
    // Chấm bắt đầu ở mục của trang trước rồi trượt sang mục hiện tại; lần đầu thì hiện ngay tại chỗ.
    dotX = center(prev && !reduce.matches ? prev : target);
    alpha = prev || reduce.matches ? 1 : 0;
    ss.set(PREV_KEY, target.dataset.path || '');
    if (reduce.matches) { dotX = center(target); alpha = 1; paint(); } else wake();
  }
  new ResizeObserver(() => { measure(); const t = active(); if (t && !raf) { dotX = center(t); paint(); } }).observe(nav);
  document.fonts?.ready.then(() => { measure(); const t = active(); if (t && !raf) { dotX = center(t); paint(); } });
  // Trang công khai có thể thay cả danh sách menu (menu quản trị) nên gắn lại khi danh sách đổi.
  new MutationObserver(() => { if (links.some((a) => !a.isConnected) || nav.querySelector('a.unav-link:not(:has(.pill-nav__face))')) { enhance(); wake(); } })
    .observe(nav, { childList: true });
  return nav;
}

const intro = (nav) => {
  if (reduce.matches || ss.get('pn-intro')) return;
  ss.set('pn-intro', '1');
  document.querySelector('.unav-brand img')?.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }],
    { duration: 700, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' });
  nav.querySelectorAll('a.unav-link').forEach((a, i) => a.animate([{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }],
    { duration: 560, delay: 200 + i * 50, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
};

// Logo quay một vòng khi rê chuột (như logo của PillNav).
const logo = document.querySelector('.unav-brand img');
logo?.closest('a')?.addEventListener('pointerenter', (e) => {
  if (e.pointerType === 'touch' || reduce.matches || logo.getAnimations().length) return;
  logo.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 900, easing: 'cubic-bezier(.65,0,.25,1)' });
});

const nav = document.querySelector('.unav-links');
if (nav) { mountPillNav(nav); intro(nav); }
