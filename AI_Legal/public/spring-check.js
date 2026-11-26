// Ô tick có lò xo: ô phồng nhẹ, nền đổ màu, dấu tick tự vẽ, chữ mờ và có vạch gạch ngang.
// Dùng chung cho danh sách chuẩn bị và checkbox đồng ý của form đăng ký.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const SWELL = 0.18, STRIKE_LAG = 0.12, DONE_OPACITY = 0.55;
const STIFFNESS = 420, BOUNCE = 0.2;
const SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5L9.5 17L19 7" pathLength="1"/></svg>';

const load = (key) => { try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { return {}; } };
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* chế độ riêng tư: chỉ không nhớ */ } };

export function mountSpringChecks(root, storageKey) {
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

// Form đăng ký giữ checkbox native (required, focus và kiểm tra hiện có); chỉ phần hiển thị được tạo hiệu ứng lò xo.
document.querySelectorAll('input[data-spring-check]').forEach((input) => {
  const box = input.nextElementSibling;
  const fill = box?.querySelector('.spring-check__fill');
  const tick = box?.querySelector('.spring-check__tick path');
  if (!box || !fill || !tick) return;

  input.addEventListener('change', () => {
    if (reduceMotion.matches || typeof fill.animate !== 'function') return;
    [box, fill, tick].forEach((element) => element.getAnimations().forEach((animation) => animation.cancel()));
    if (input.checked) {
      box.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.25,1)' });
      fill.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.25,1)' });
      tick.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 180, delay: 65, easing: 'cubic-bezier(.23,1,.32,1)' });
    } else {
      fill.animate([{ transform: 'scale(1)' }, { transform: 'scale(0)' }], { duration: 150, easing: 'ease-out' });
      tick.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: 1 }], { duration: 100, easing: 'ease-out' });
    }
  });
});
