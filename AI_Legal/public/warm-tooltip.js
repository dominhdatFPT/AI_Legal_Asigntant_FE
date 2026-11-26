// Nhãn gợi ý bật ra mềm (thu nhỏ + mờ nhoè rồi hiện rõ). Chuyển từ <WarmTooltip /> của React Bits sang JS thuần.
// Gắn lên <button data-warm-tooltip="Nội dung">: rê chuột chờ 400ms, Tab hiện ngay, chạm/bấm để bật tắt, Esc hoặc bấm ra ngoài để đóng.
// shortcut: bỏ group (nhiều tooltip dùng chung độ trễ), glide và lean theo con trỏ vì trang chỉ có một nút gợi ý.
const DELAY = 400, GAP = 8;
let uid = 0;

export function mountWarmTooltip(trigger) {
  const tip = document.createElement('span');
  tip.className = 'warm-tooltip';
  tip.id = `warm-tooltip-${++uid}`;
  tip.setAttribute('role', 'tooltip');
  tip.textContent = trigger.dataset.warmTooltip;
  tip.hidden = true;
  document.body.append(tip);
  trigger.setAttribute('aria-describedby', tip.id);
  let timer = 0, pinned = false;

  const place = () => {
    const r = trigger.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight;
    const above = r.top - h - GAP > 8;
    const left = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2));
    tip.style.left = `${left}px`;
    tip.style.top = `${above ? r.top - h - GAP : r.bottom + GAP}px`;
    tip.dataset.side = above ? 'top' : 'bottom';
    tip.style.setProperty('--wt-arrow', `${r.left + r.width / 2 - left}px`);
  };
  const show = () => { clearTimeout(timer); if (!tip.hidden) return; tip.hidden = false; place(); tip.dataset.open = ''; trigger.setAttribute('aria-expanded', 'true'); };
  const hide = () => { clearTimeout(timer); pinned = false; tip.hidden = true; delete tip.dataset.open; trigger.setAttribute('aria-expanded', 'false'); };

  trigger.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') timer = setTimeout(show, DELAY); });
  trigger.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !pinned) hide(); });
  trigger.addEventListener('focus', () => { if (trigger.matches(':focus-visible')) show(); });
  trigger.addEventListener('blur', hide);
  trigger.addEventListener('click', (e) => { e.preventDefault(); if (tip.hidden || !pinned) { pinned = true; show(); } else hide(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !tip.hidden) hide(); });
  document.addEventListener('pointerdown', (e) => { if (!tip.hidden && !trigger.contains(e.target)) hide(); });
  addEventListener('scroll', () => { if (!tip.hidden) place(); }, { capture: true, passive: true });
  addEventListener('resize', () => { if (!tip.hidden) place(); });
}

document.querySelectorAll('[data-warm-tooltip]').forEach(mountWarmTooltip);
