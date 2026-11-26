// Port vanilla ES module của <RubberSegment /> (React Bits) — không phụ thuộc React/Motion.
// Hỗ trợ nhấn giãn đàn hồi 2 pha (dilate -> contract + squash), kéo thả mượt (rubber overdrag) và hất nhanh (flick + glide).

const DILATE = 0.19;
const HANDOFF = 0.15;
const FLICK = 110;
const MAX_VELOCITY = 2000;
const DEADZONE = 4;
const SLOP = 10;
const RUBBER = 0.55;
const SIZES = {
  sm: { height: 28, font: 12, pad: 10, min: 36 },
  md: { height: 36, font: 13, pad: 14, min: 44 },
  lg: { height: 44, font: 14, pad: 18, min: 48 }
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const rubber = (over, dim) => (over * dim * RUBBER) / (dim + RUBBER * Math.abs(over));
const project = (v, glide) => {
  const d = 1 - 0.1 * Math.pow(0.05, glide / 100);
  return ((v / 1000) * d) / (1 - d);
};
const velocityOf = (hist, now) => {
  const recent = hist.filter(([t]) => now - t <= 100);
  if (recent.length < 2) return 0;
  const [t0, x0] = recent[0];
  const [t1, x1] = recent[recent.length - 1];
  return t1 - t0 >= 8 ? ((x1 - x0) / (t1 - t0)) * 1000 : 0;
};
const nearestSlot = (slots, x) => {
  let best = 0;
  for (let i = 1; i < slots.length; i += 1) {
    if (Math.abs((slots[i].l + slots[i].r) / 2 - x) < Math.abs((slots[best].l + slots[best].r) / 2 - x)) best = i;
  }
  return best;
};
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

// Bezier (0.23, 1, 0.32, 1) — tương ứng EASE_OUT trong React Bits
const cubicBezier = (x1, y1, x2, y2) => {
  const sampleX = (t) => ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
  const sampleY = (t) => ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
  const slopeX = (t) => (3 * (1 - 3 * x2 + 3 * x1) * t + 2 * (3 * x2 - 6 * x1)) * t + 3 * x1;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i += 1) {
      const err = sampleX(t) - x;
      const d = slopeX(t);
      if (Math.abs(err) < 1e-4 || Math.abs(d) < 1e-5) break;
      t = clamp(t - err / d, 0, 1);
    }
    return sampleY(t);
  };
};
const easeOut = cubicBezier(0.23, 1, 0.32, 1);

const springParams = (duration, bounce) => {
  const w = (2 * Math.PI) / Math.max(0.08, duration);
  const stiffness = w * w;
  const damping = 2 * w * Math.max(0.15, 1 - bounce);
  return { stiffness, damping };
};

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

export function createRubberSegment(trackEl, options = {}) {
  if (!trackEl) return null;

  const {
    items = [],
    defaultValue,
    onChange,
    trackColor,
    thumbColor,
    textColor,
    activeTextColor,
    size = 'md',
    radius = 10,
    inset = 3,
    equalSlots = true,
    stretch = 100,
    squash = 3,
    speed = 1,
    glide = 75,
    draggable = true,
    disabled: initialDisabled = false,
    ariaLabel = 'Segmented control'
  } = options;

  const list = items.map((item) => (typeof item === 'string' ? { value: item, label: item } : item));
  const preset = SIZES[size] || SIZES.md;
  const thumbRadius = Math.max(0, radius - inset);

  let currentVal = defaultValue ?? list[0]?.value;
  let committed = Math.max(0, list.findIndex((item) => item.value === currentVal));
  let disabled = Boolean(initialDisabled);
  let slots = [];
  let innerW = 0;
  let box = null;
  let handoffTimer = 0;
  let drag = null;
  let gen = 0;
  let rafId = 0;
  let lastNow = 0;

  const makeEdge = () => ({
    pos: 0,
    vel: 0,
    mode: 'idle', // 'idle' | 'tween' | 'spring'
    from: 0,
    to: 0,
    startTime: 0,
    durMs: 0,
    stiffness: 400,
    damping: 40,
    onDone: null
  });
  const edgeL = makeEdge();
  const edgeR = makeEdge();

  trackEl.classList.add('rubber-segment');
  trackEl.setAttribute('role', 'radiogroup');
  trackEl.setAttribute('aria-label', ariaLabel);
  if (equalSlots) trackEl.setAttribute('data-equal', '');
  else trackEl.removeAttribute('data-equal');
  if (draggable && !disabled) trackEl.setAttribute('data-draggable', '');
  else trackEl.removeAttribute('data-draggable');
  if (disabled) trackEl.setAttribute('aria-disabled', 'true');
  else trackEl.removeAttribute('aria-disabled');

  const vars = {
    '--rs-radius': `${radius}px`,
    '--rs-inset': `${inset}px`,
    '--rs-thumb-radius': `${thumbRadius}px`,
    '--rs-h': `${preset.height}px`,
    '--rs-font': `${preset.font}px`,
    '--rs-pad': `${preset.pad}px`,
    '--rs-min': `${preset.min}px`
  };
  if (trackColor) vars['--rs-track'] = trackColor;
  if (thumbColor) vars['--rs-thumb'] = thumbColor;
  if (textColor) vars['--rs-ink'] = textColor;
  if (activeTextColor) vars['--rs-ink-active'] = activeTextColor;
  for (const [k, val] of Object.entries(vars)) trackEl.style.setProperty(k, val);

  const itemRefs = [];
  const thumb = el('div', 'rubber-segment__thumb');
  thumb.setAttribute('aria-hidden', 'true');

  list.forEach((item, i) => {
    const btn = el('button', 'rubber-segment__item', item.label);
    btn.type = 'button';
    btn.dataset.tab = item.value;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(i === committed));
    btn.tabIndex = i === committed ? 0 : -1;
    btn.disabled = disabled;
    itemRefs.push(btn);

    const copy = el('span', 'rubber-segment__item rubber-segment__copy', item.label);
    thumb.append(copy);
  });

  trackEl.replaceChildren(...itemRefs, thumb);

  const renderClip = () => {
    const right = Math.max(0, innerW - edgeR.pos);
    const left = Math.max(0, edgeL.pos);
    thumb.style.clipPath = `inset(0 ${right.toFixed(2)}px 0 ${left.toFixed(2)}px round ${thumbRadius}px)`;
  };

  const stopMotion = () => {
    edgeL.mode = 'idle';
    edgeR.mode = 'idle';
    edgeL.vel = 0;
    edgeR.vel = 0;
    edgeL.onDone = null;
    edgeR.onDone = null;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastNow = 0;
  };

  const stepEdge = (edge, dt, now) => {
    if (edge.mode === 'idle') return false;
    if (edge.mode === 'tween') {
      const p = clamp((now - edge.startTime) / Math.max(1, edge.durMs), 0, 1);
      const prev = edge.pos;
      edge.pos = edge.from + (edge.to - edge.from) * easeOut(p);
      edge.vel = dt > 0 ? (edge.pos - prev) / dt : 0;
      if (p >= 1) {
        edge.pos = edge.to;
        edge.mode = 'idle';
        return false;
      }
      return true;
    }
    if (edge.mode === 'spring') {
      const accel = -edge.stiffness * (edge.pos - edge.to) - edge.damping * edge.vel;
      edge.vel += accel * dt;
      edge.pos += edge.vel * dt;
      if (Math.abs(edge.pos - edge.to) < 0.08 && Math.abs(edge.vel) < 0.5) {
        edge.pos = edge.to;
        edge.vel = 0;
        edge.mode = 'idle';
        const done = edge.onDone;
        edge.onDone = null;
        done?.();
        return edge.mode !== 'idle';
      }
      return true;
    }
    return false;
  };

  const tick = (now) => {
    const dt = lastNow ? Math.min(0.032, (now - lastNow) / 1000) : 0.016;
    lastNow = now;
    const a = stepEdge(edgeL, dt, now);
    const b = stepEdge(edgeR, dt, now);
    renderClip();
    if (a || b) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
      lastNow = 0;
    }
  };

  const ensureLoop = () => {
    if (!rafId) {
      lastNow = 0;
      rafId = requestAnimationFrame(tick);
    }
  };

  const tweenEdge = (edge, to, durSec) => {
    edge.mode = 'tween';
    edge.from = edge.pos;
    edge.to = to;
    edge.startTime = performance.now();
    edge.durMs = Math.max(16, durSec * 1000);
    edge.onDone = null;
    ensureLoop();
  };

  const springEdge = (edge, to, duration, bounce, velocity = null, onDone = null) => {
    const { stiffness, damping } = springParams(duration, bounce);
    edge.mode = 'spring';
    edge.to = to;
    edge.stiffness = stiffness;
    edge.damping = damping;
    if (velocity !== null) edge.vel = clamp(velocity, -MAX_VELOCITY, MAX_VELOCITY);
    edge.onDone = onDone;
    ensureLoop();
  };

  const t = (seconds) => seconds / speed;

  const syncAria = () => {
    itemRefs.forEach((btn, i) => {
      const on = i === committed;
      btn.setAttribute('aria-checked', String(on));
      btn.tabIndex = on ? 0 : -1;
    });
  };

  const jumpTo = (i) => {
    const s = slots[i];
    if (!s) return;
    clearTimeout(handoffTimer);
    gen += 1;
    stopMotion();
    edgeL.pos = s.l;
    edgeR.pos = s.r;
    renderClip();
  };

  const measure = () => {
    const rect = trackEl.getBoundingClientRect();
    if (rect.width <= 0) return;
    box = rect;
    slots = list.map((_, i) => {
      const node = itemRefs[i];
      if (!node) return { l: 0, r: 0 };
      const r = node.getBoundingClientRect();
      return { l: r.left - rect.left - inset, r: r.right - rect.left - inset };
    });
    innerW = Math.max(0, rect.width - inset * 2);
    if (!drag?.live && edgeL.mode === 'idle' && edgeR.mode === 'idle') {
      jumpTo(committed);
    }
  };

  const land = (to, v, flick, withSquash) => {
    const b = slots[to];
    if (!b) return;
    const g = ++gen;
    const dir = Math.sign((b.l + b.r) / 2 - (edgeL.pos + edgeR.pos) / 2) || 1;
    const [lead, leadTo, trail, trailTo] = dir > 0 ? [edgeR, b.r, edgeL, b.l] : [edgeL, b.l, edgeR, b.r];
    springEdge(lead, leadTo, t(flick ? 0.4 : 0.3), flick ? 0.2 : 0, v);
    if (!withSquash || squash <= 0) {
      springEdge(trail, trailTo, t(0.3), 0, v);
      return;
    }
    springEdge(trail, trailTo + dir * squash, t(0.3), 0, v, () => {
      if (gen === g) springEdge(trail, trailTo, t(0.16), 0);
    });
  };

  const travel = (from, to) => {
    const a = slots[from];
    const b = slots[to];
    if (!a || !b) return;
    clearTimeout(handoffTimer);
    gen += 1;
    if (prefersReducedMotion()) {
      jumpTo(to);
      return;
    }
    const u = stretch / 100;
    const dur = t(DILATE);
    tweenEdge(edgeL, b.l + (Math.min(a.l, b.l) - b.l) * u, dur);
    tweenEdge(edgeR, b.r + (Math.max(a.r, b.r) - b.r) * u, dur);
    handoffTimer = setTimeout(() => land(to, null, false, true), t(HANDOFF) * 1000);
  };

  const commit = (i) => {
    if (i === committed || !list[i]) return;
    committed = i;
    currentVal = list[i].value;
    syncAria();
    onChange?.(list[i].value, i);
  };

  const localX = (e) => e.clientX - (box ? box.left : 0) - inset;

  itemRefs.forEach((btn, i) => {
    btn.addEventListener('pointerdown', (e) => {
      if (disabled || drag || e.button !== 0) return;
      measure();
      box = trackEl.getBoundingClientRect();
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {}
      const x = localX(e);
      const onThumb = draggable && x >= edgeL.pos && x <= edgeR.pos;
      drag = { id: e.pointerId, x0: x, slot: i, onThumb, live: false, offset: 0, w: 0, hist: [[e.timeStamp, x]] };
      if (onThumb) {
        clearTimeout(handoffTimer);
        gen += 1;
        stopMotion();
      } else if (!prefersReducedMotion()) {
        btn.dataset.pressed = '';
      }
    });

    btn.addEventListener('keydown', (e) => {
      if (disabled) return;
      const last = list.length - 1;
      let next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = Math.min(last, committed + 1);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = Math.max(0, committed - 1);
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = last;
      if (next === null) return;
      e.preventDefault();
      if (next === committed) return;
      commit(next);
      jumpTo(next);
      itemRefs[next]?.focus();
    });
  });

  trackEl.addEventListener('pointermove', (e) => {
    const d = drag;
    if (!d || e.pointerId !== d.id || !d.onThumb) return;
    const x = localX(e);
    d.hist.push([e.timeStamp, x]);
    if (d.hist.length > 8) d.hist.shift();
    if (!d.live) {
      if (Math.abs(x - d.x0) < DEADZONE) return;
      d.live = true;
      d.offset = x - edgeL.pos;
      d.w = edgeR.pos - edgeL.pos;
      trackEl.dataset.held = '';
    }
    const l = x - d.offset;
    const maxL = Math.max(0, innerW - d.w);
    if (prefersReducedMotion()) {
      const c = clamp(l, 0, maxL);
      edgeL.pos = c;
      edgeR.pos = c + d.w;
    } else if (l < 0) {
      edgeL.pos = 0;
      edgeR.pos = d.w - rubber(-l, d.w);
    } else if (l > maxL) {
      edgeR.pos = innerW;
      edgeL.pos = maxL + rubber(l - maxL, d.w);
    } else {
      edgeL.pos = l;
      edgeR.pos = l + d.w;
    }
    renderClip();
  });

  const releaseDrag = () => {
    const d = drag;
    drag = null;
    delete trackEl.dataset.held;
    if (d && itemRefs[d.slot]) delete itemRefs[d.slot].dataset.pressed;
    return d;
  };

  trackEl.addEventListener('pointerup', (e) => {
    const d = drag;
    if (!d || e.pointerId !== d.id) return;
    releaseDrag();
    const x = localX(e);
    if (!d.live) {
      if (Math.abs(x - d.x0) <= SLOP && d.slot !== committed) {
        const from = committed;
        commit(d.slot);
        travel(from, d.slot);
      }
      return;
    }
    const v = velocityOf(d.hist, e.timeStamp);
    const flick = Math.abs(v) > FLICK;
    let to = nearestSlot(slots, (edgeL.pos + edgeR.pos) / 2 + project(v, glide));
    if (flick && to === committed) to = clamp(to + Math.sign(v), 0, list.length - 1);
    commit(to);
    if (prefersReducedMotion()) jumpTo(to);
    else land(to, v, flick, flick);
  });

  const cancelDrag = (e) => {
    const d = drag;
    if (!d || (e.pointerId !== undefined && e.pointerId !== d.id)) return;
    releaseDrag();
    if (!d.live) return;
    if (prefersReducedMotion()) jumpTo(committed);
    else land(committed, null, false, false);
  };
  trackEl.addEventListener('pointercancel', cancelDrag);
  trackEl.addEventListener('lostpointercapture', cancelDrag);

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(measure);
    ro.observe(trackEl);
  }
  document.fonts?.ready?.then(measure);
  measure();

  const setValue = (val, { animate = false } = {}) => {
    const next = list.findIndex((item) => item.value === val);
    if (next === -1 || next === committed) return;
    const from = committed;
    committed = next;
    currentVal = val;
    syncAria();
    measure();
    if (animate && !prefersReducedMotion()) travel(from, next);
    else jumpTo(next);
  };

  const setDisabled = (next) => {
    disabled = Boolean(next);
    if (disabled) trackEl.setAttribute('aria-disabled', 'true');
    else trackEl.removeAttribute('aria-disabled');
    if (draggable && !disabled) trackEl.setAttribute('data-draggable', '');
    else trackEl.removeAttribute('data-draggable');
    itemRefs.forEach((btn) => { btn.disabled = disabled; });
  };

  return {
    setValue,
    getValue: () => currentVal,
    measure,
    setDisabled
  };
}
