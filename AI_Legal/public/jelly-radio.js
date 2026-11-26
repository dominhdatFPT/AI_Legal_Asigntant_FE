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

export function mountJellyRadio(select, options = {}) {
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
