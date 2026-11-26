// Port vanilla ES module theo chiều dọc của <JellyRadio /> (React Bits).
// Tạo vật lý lò xo 3 kênh (y, sx, sy) có độ trễ lệch pha giữa chiều dọc và chiều ngang (hiệu ứng jelly)
// cùng độ trễ lan tỏa (stagger) đẩy nhẹ các thẻ lân cận khi chọn một phiên tư vấn.

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

const makeSpringChannel = (pos = 0) => ({
  pos,
  vel: 0,
  target: pos,
  k: 540,
  damping: 30,
  mass: 0.9,
  delayUntil: 0,
  active: false
});

const springParams = (k, mass, bounce) => ({
  k,
  mass,
  damping: 2 * Math.sqrt(k * mass) * Math.max(0.12, 1 - bounce)
});

export function createJellyList(container, options = {}) {
  if (!container) return null;

  const cfg = {
    swell: options.swell ?? 0.032,
    barge: options.barge ?? 5,
    shrink: options.shrink ?? 0.018,
    jelly: options.jelly ?? 1.15,
    bounce: options.bounce ?? 0.34,
    stagger: options.stagger ?? 26,
    stiffness: options.stiffness ?? 540
  };

  let items = []; // [{ key, el }]
  let activeKey = null;
  const states = new Map(); // key -> { el, y, sx, sy, height }
  let rafId = 0;
  let lastNow = 0;

  const scheduleChannel = (ch, target, params, delayMs, now) => {
    ch.target = target;
    ch.k = params.k;
    ch.mass = params.mass;
    ch.damping = params.damping;
    const isRunning = ch.active;
    if (Math.abs(ch.pos - target) < 0.0005 && Math.abs(ch.vel) < 0.002) {
      ch.pos = target;
      ch.vel = 0;
      ch.active = false;
      return false;
    }
    ch.delayUntil = isRunning || delayMs <= 0 ? 0 : now + delayMs;
    ch.active = true;
    return true;
  };

  const renderTransform = (st) => {
    const y = Math.abs(st.y.pos) < 0.01 ? 0 : st.y.pos;
    const sx = Math.abs(st.sx.pos - 1) < 0.0005 ? 1 : st.sx.pos;
    const sy = Math.abs(st.sy.pos - 1) < 0.0005 ? 1 : st.sy.pos;
    if (y === 0 && sx === 1 && sy === 1) {
      st.el.style.transform = '';
    } else {
      st.el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    }
  };

  const stepChannel = (ch, dt, now) => {
    if (!ch.active) return false;
    if (ch.delayUntil && now < ch.delayUntil) return true;
    ch.delayUntil = 0;
    const accel = (-ch.k * (ch.pos - ch.target) - ch.damping * ch.vel) / ch.mass;
    ch.vel += accel * dt;
    ch.pos += ch.vel * dt;
    if (Math.abs(ch.pos - ch.target) < 0.0008 && Math.abs(ch.vel) < 0.004) {
      ch.pos = ch.target;
      ch.vel = 0;
      ch.active = false;
      return false;
    }
    return true;
  };

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const tick = (now) => {
    const dt = lastNow ? Math.min(0.032, (now - lastNow) / 1000) : 0.016;
    lastNow = now;
    let anyActive = false;

    for (const { key } of items) {
      const st = states.get(key);
      if (!st) continue;
      const a = stepChannel(st.y, dt, now);
      const b = stepChannel(st.sx, dt, now);
      const c = stepChannel(st.sy, dt, now);
      if (a || b || c || st.y.active || st.sx.active || st.sy.active) anyActive = true;
      renderTransform(st);
    }

    if (anyActive) {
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

  const updateAttributes = () => {
    const hasActive = activeKey !== null && items.some((it) => it.key === activeKey);
    items.forEach(({ key, el }, idx) => {
      const on = key === activeKey;
      el.dataset.on = on ? 'true' : 'false';
      el.setAttribute('aria-checked', String(on));
      el.setAttribute('aria-pressed', String(on));
      el.tabIndex = on || (!hasActive && idx === 0) ? 0 : -1;
    });
  };

  const measure = () => {
    let maxH = 0;
    for (const { key, el } of items) {
      const h = el.offsetHeight || 0;
      const st = states.get(key);
      if (st) st.height = h;
      if (h > maxH) maxH = h;
    }
    const padY = maxH > 0 ? Math.max(10, Math.ceil((maxH * cfg.swell * 1.2) / 2 + cfg.barge) + 2) : 12;
    container.style.setProperty('--jl-pad-y', `${padY}px`);
  };

  const applyTargets = (animate) => {
    const instant = !animate || prefersReducedMotion();
    const selIdx = activeKey === null ? -1 : items.findIndex((it) => it.key === activeKey);
    const selHeight = selIdx >= 0 ? (states.get(items[selIdx].key)?.height || items[selIdx].el.offsetHeight || 0) : 0;
    const push = selIdx >= 0 ? (selHeight * cfg.swell) / 2 + cfg.barge : 0;
    const now = performance.now();
    let needsLoop = false;

    items.forEach(({ key }, i) => {
      const st = states.get(key);
      if (!st) return;

      let yTarget = 0;
      let sTarget = 1;
      let far = 0;
      if (selIdx >= 0) {
        const on = i === selIdx;
        far = Math.abs(i - selIdx);
        yTarget = Math.sign(i - selIdx) * push;
        sTarget = on ? 1 + cfg.swell : 1 - cfg.shrink;
      }

      if (instant) {
        st.y.pos = yTarget;
        st.y.vel = 0;
        st.y.target = yTarget;
        st.y.active = false;
        st.sx.pos = sTarget;
        st.sx.vel = 0;
        st.sx.target = sTarget;
        st.sx.active = false;
        st.sy.pos = sTarget;
        st.sy.vel = 0;
        st.sy.target = sTarget;
        st.sy.active = false;
        renderTransform(st);
        return;
      }

      const k = cfg.stiffness * (1 - 0.12 * Math.min(far, 3));
      const delayMs = far * cfg.stagger;
      const j = cfg.jelly;

      // Trục dọc: sy căng nhanh hơn một nhịp để tạo cảm giác tách pha mềm dẻo giống JellyRadio
      const yChanged = scheduleChannel(st.y, yTarget, springParams(k, 0.9, cfg.bounce), delayMs, now);
      const syChanged = scheduleChannel(
        st.sy,
        sTarget,
        springParams(k * (1 + 0.24 * j), Math.max(0.55, 0.9 - 0.1 * j), Math.min(0.85, cfg.bounce + 0.3 * j)),
        delayMs,
        now
      );
      const sxChanged = scheduleChannel(
        st.sx,
        sTarget,
        springParams(k * (1 - 0.14 * j), 0.9 + 0.05 * j, cfg.bounce),
        delayMs + 48 * j,
        now
      );
      if (yChanged || syChanged || sxChanged) needsLoop = true;
    });

    if (instant) stopLoop();
    else if (needsLoop) ensureLoop();
  };

  const sync = (nextEntries, nextActiveKey = activeKey, { animate = false } = {}) => {
    const prevOrder = items.map((it) => it.key).join('\0');
    const prevActive = activeKey;
    const nextKeys = new Set(nextEntries.map((entry) => entry.key));
    for (const oldKey of states.keys()) {
      if (!nextKeys.has(oldKey)) states.delete(oldKey);
    }
    items = nextEntries.map(({ key, el }) => {
      let st = states.get(key);
      if (!st) {
        st = {
          el,
          y: makeSpringChannel(0),
          sx: makeSpringChannel(1),
          sy: makeSpringChannel(1),
          height: el.offsetHeight || 0
        };
        states.set(key, st);
      } else {
        st.el = el;
      }
      return { key, el };
    });
    activeKey = nextActiveKey;
    updateAttributes();
    measure();
    const nextOrder = items.map((it) => it.key).join('\0');
    const activeChanged = prevActive !== activeKey;
    const orderChanged = prevOrder !== nextOrder;
    if (activeChanged || orderChanged) {
      applyTargets(animate || Boolean(rafId));
    } else if (!rafId) {
      applyTargets(false);
    }
  };

  const setActive = (nextActiveKey, { animate = true } = {}) => {
    activeKey = nextActiveKey;
    updateAttributes();
    measure();
    applyTargets(animate);
  };

  const stepFrom = (key, dir) => {
    if (!items.length) return null;
    const idx = items.findIndex((it) => it.key === key);
    const start = idx === -1 ? (dir > 0 ? -1 : items.length) : idx;
    const nextIdx = (start + dir + items.length) % items.length;
    return items[nextIdx] || null;
  };

  const edge = (first = true) => (first ? items[0] : items[items.length - 1]) || null;

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      measure();
      if (!rafId) applyTargets(false);
    });
    ro.observe(container);
  }
  document.fonts?.ready?.then(() => {
    measure();
    if (!rafId) applyTargets(false);
  });

  return {
    sync,
    setActive,
    measure,
    stepFrom,
    edge,
    getActiveKey: () => activeKey
  };
}
