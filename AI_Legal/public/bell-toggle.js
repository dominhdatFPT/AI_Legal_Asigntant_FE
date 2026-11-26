// Port vanilla ES module của <BellToggle /> (React Bits) — không phụ thuộc React/Motion.
// Tạo hiệu ứng rung chuông kèm quả lắc trễ nhịp, sóng âm 2 bên và bung viên thuốc bằng spring.

const SVG_NS = 'http://www.w3.org/2000/svg';
const SEG_EASE = 'cubic-bezier(0.77, 0, 0.175, 1)';
const WARP = 0.6;
const SIZES = {
  sm: [36, 12.5, 14, 15, 8],
  md: [44, 13.5, 16, 19, 9],
  lg: [52, 15, 18, 23, 10]
};
const WOBBLE = { amplitude: 0.4, passes: 3, duration: 420 };
const BELL_BODY = 'M6 16.5V10a6 6 0 0 1 12 0v6.5l1.6 2.3H4.4L6 16.5z';

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

const svgEl = (tag, attrs = {}) => {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
};

const passOffset = (k, passes) => 1 - Math.pow(1 - (k + 2 / 3) / (passes + 1), WARP);

const ringKeyframes = (from, amplitude, passes, decay) => {
  const frames = [{ transform: `rotate(${from}deg)`, offset: 0, easing: SEG_EASE }];
  for (let k = 0; k < passes; k += 1) {
    const angle = amplitude * Math.pow(1 - k / passes, decay) * (k % 2 ? 1 : -1);
    frames.push({
      transform: `rotate(${angle.toFixed(2)}deg)`,
      offset: passOffset(k, passes),
      easing: SEG_EASE
    });
  }
  frames.push({ transform: 'rotate(0deg)', offset: 1 });
  return frames;
};

const liveAngle = (node) => {
  const tf = getComputedStyle(node).transform;
  if (!tf || tf === 'none') return 0;
  const m = new DOMMatrix(tf);
  return (Math.atan2(m.b, m.a) * 180) / Math.PI;
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

export function createBellToggle(root, options = {}) {
  if (!root) return null;
  const {
    offLabel = 'Notify me',
    onLabel = "You'll be notified",
    label,
    color,
    background,
    onColor,
    onBackground,
    size = 'md',
    radius = 22,
    ringAmplitude = 17,
    ringPasses = 5,
    ringDecay = 1,
    ringDuration = 820,
    ringPivot = 16,
    crossfadeMs = 200,
    revealBounce = 0,
    count: initialCount = 0,
    badge = true,
    badgeColor,
    badgeTextColor,
    waves = true,
    clapper = false,
    defaultPressed = false,
    disabled: initialDisabled = false,
    onToggle
  } = options;

  const [h, fs, iconSize, px, gap] = SIZES[size] ?? SIZES.md;
  let on = Boolean(defaultPressed);
  let disabled = Boolean(initialDisabled);
  let count = Number(initialCount) || 0;
  let t = on ? 1 : 0;
  let v = 0;
  let wOff = 0;
  let wOn = 0;
  let rafId = 0;
  let lastInput = 'pointer';

  root.classList.add('bell-toggle');
  root.dataset.on = on ? 'true' : 'false';
  if (disabled) root.dataset.disabled = '';
  else delete root.dataset.disabled;

  const vars = {
    '--bt-radius': `${radius}px`,
    '--bt-fade': `${crossfadeMs}ms`,
    '--bt-pivot': `${ringPivot}%`,
    '--bt-h': `${h}px`,
    '--bt-fs': `${fs}px`,
    '--bt-icon': `${iconSize}px`,
    '--bt-px': `${px}px`,
    '--bt-gap': `${gap}px`
  };
  if (color) vars['--bt-color'] = color;
  if (background) vars['--bt-bg'] = background;
  if (onColor) vars['--bt-on-color'] = onColor;
  if (onBackground) vars['--bt-on-bg'] = onBackground;
  if (badgeColor) vars['--bt-badge'] = badgeColor;
  if (badgeTextColor) vars['--bt-badge-ink'] = badgeTextColor;
  for (const [k, val] of Object.entries(vars)) root.style.setProperty(k, val);

  const button = el('button', 'bell-toggle__button');
  button.type = 'button';
  button.setAttribute('aria-pressed', String(on));
  button.setAttribute('aria-label', label ?? offLabel);
  button.disabled = disabled;

  const bellWrap = el('span', 'bell-toggle__bell');
  bellWrap.setAttribute('aria-hidden', 'true');

  const glyphEl = el('span', 'bell-toggle__glyph');
  const bellSvg = svgEl('svg', {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round'
  });
  bellSvg.append(svgEl('path', { d: BELL_BODY }));
  if (clapper) {
    bellSvg.append(svgEl('path', { d: 'M12 2.5V4' }));
  } else {
    bellSvg.append(svgEl('path', { d: 'M10 19.2a2 2 0 0 0 4 0' }));
  }
  glyphEl.append(bellSvg);
  bellWrap.append(glyphEl);

  let clapperEl = null;
  if (clapper) {
    clapperEl = el('span', 'bell-toggle__clapper');
    const clapperSvg = svgEl('svg', { viewBox: '0 0 24 24' });
    clapperSvg.append(svgEl('circle', { cx: '12', cy: '20.4', r: '1.7', fill: 'currentColor' }));
    clapperEl.append(clapperSvg);
    bellWrap.append(clapperEl);
  }

  let waveLeft = null;
  let waveRight = null;
  if (waves) {
    waveLeft = svgEl('svg', { class: 'bell-toggle__wave bell-toggle__wave--left', viewBox: '0 0 14 14' });
    waveLeft.append(svgEl('path', { d: 'M14 8a6 6 0 0 0-6 6' }), svgEl('path', { d: 'M14 4A10 10 0 0 0 4 14' }));
    waveRight = svgEl('svg', { class: 'bell-toggle__wave bell-toggle__wave--right', viewBox: '0 0 14 14' });
    waveRight.append(svgEl('path', { d: 'M0 8a6 6 0 0 1 6 6' }), svgEl('path', { d: 'M0 4a10 10 0 0 1 10 10' }));
    bellWrap.append(waveLeft, waveRight);
  }

  let badgeEl = null;
  if (badge) {
    badgeEl = el('span', 'bell-toggle__badge');
    bellWrap.append(badgeEl);
  }

  const sayWrap = el('span', 'bell-toggle__say');
  sayWrap.setAttribute('aria-hidden', 'true');
  const offEl = el('span', 'bell-toggle__face bell-toggle__face--off', offLabel);
  const onEl = el('span', 'bell-toggle__face bell-toggle__face--on', onLabel);
  sayWrap.append(offEl, onEl);

  button.append(bellWrap, sayWrap);
  root.replaceChildren(button);

  const updateClip = () => {
    const clip = Math.max(0, Math.max(wOff, wOn) - (wOff + (wOn - wOff) * t));
    root.style.setProperty('--bt-clip', `${clip.toFixed(2)}px`);
  };

  const measure = () => {
    wOff = offEl.offsetWidth;
    wOn = onEl.offsetWidth;
    updateClip();
  };

  const syncBadge = () => {
    if (!badgeEl) return;
    const show = badge && on && count > 0;
    if (show) badgeEl.setAttribute('data-show', '');
    else badgeEl.removeAttribute('data-show');
    const digit = el('span', 'bell-toggle__digit', count > 9 ? '9+' : String(count));
    badgeEl.replaceChildren(digit);
  };

  const swing = (amplitude, passes, duration) => {
    if (prefersReducedMotion()) return;
    glyphEl.getAnimations?.().forEach((a) => a.cancel());
    glyphEl.animate?.(ringKeyframes(liveAngle(glyphEl), amplitude, passes, ringDecay), {
      duration,
      easing: 'linear'
    });
    if (clapperEl) {
      clapperEl.getAnimations?.().forEach((a) => a.cancel());
      clapperEl.animate?.(ringKeyframes(liveAngle(clapperEl), amplitude * 1.6, passes, ringDecay), {
        duration,
        delay: 70,
        easing: 'linear'
      });
    }
    if (!waves) return;
    for (let k = 0; k < passes; k += 1) {
      const side = k % 2 ? waveRight : waveLeft;
      if (!side) continue;
      const strength = Math.pow(1 - k / passes, ringDecay);
      side.animate?.(
        [
          { opacity: 0, transform: 'scale(0.55)' },
          { opacity: 0.9 * strength, offset: 0.3 },
          { opacity: 0, transform: 'scale(1.25)' }
        ],
        { duration: 380, delay: passOffset(k, passes) * duration, easing: 'ease-out' }
      );
    }
  };

  const stopSpring = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  // Spring gần khớp SPRING_UI { duration: 0.3, bounce: revealBounce }
  const animateT = (target) => {
    stopSpring();
    const stiffness = 420;
    const dampingRatio = Math.max(0.45, 1 - revealBounce * 1.4);
    const damping = 2 * dampingRatio * Math.sqrt(stiffness);
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const force = -stiffness * (t - target) - damping * v;
      v += force * dt;
      t += v * dt;
      updateClip();
      if (Math.abs(t - target) < 0.002 && Math.abs(v) < 0.01) {
        t = target;
        v = 0;
        rafId = 0;
        updateClip();
        return;
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
  };

  const setOn = (next, { animate = true, pointer = true } = {}) => {
    const nextBool = Boolean(next);
    const changed = on !== nextBool;
    on = nextBool;
    root.dataset.on = on ? 'true' : 'false';
    button.setAttribute('aria-pressed', String(on));
    syncBadge();

    const runAnim = animate && pointer && !prefersReducedMotion();
    if (runAnim) {
      animateT(on ? 1 : 0);
      if (on && changed) swing(ringAmplitude, ringPasses, ringDuration);
    } else {
      stopSpring();
      t = on ? 1 : 0;
      v = 0;
      updateClip();
    }
  };

  const setDisabled = (next) => {
    disabled = Boolean(next);
    button.disabled = disabled;
    if (disabled) root.dataset.disabled = '';
    else delete root.dataset.disabled;
  };

  const setCount = (next) => {
    const prev = count;
    count = Number(next) || 0;
    syncBadge();
    if (count > prev && on && !prefersReducedMotion()) {
      swing(ringAmplitude * WOBBLE.amplitude, WOBBLE.passes, WOBBLE.duration);
    }
  };

  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(measure);
    observer.observe(offEl);
    observer.observe(onEl);
  }
  document.fonts?.ready?.then(measure);
  measure();
  syncBadge();

  const clearPressed = () => {
    delete root.dataset.pressed;
  };

  button.addEventListener('pointerdown', (e) => {
    lastInput = 'pointer';
    if (e.button === 0 && !disabled) root.dataset.pressed = '';
  });
  button.addEventListener('pointerup', clearPressed);
  button.addEventListener('pointercancel', clearPressed);
  button.addEventListener('pointerleave', clearPressed);
  button.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') lastInput = 'keyboard';
  });
  button.addEventListener('click', () => {
    if (disabled) return;
    const pointer = lastInput === 'pointer';
    if (onToggle) {
      onToggle({ currentOn: on, pointer });
    } else {
      setOn(!on, { animate: true, pointer });
    }
  });

  return {
    button,
    isOn: () => on,
    setOn,
    setDisabled,
    setCount,
    ring: () => swing(ringAmplitude, ringPasses, ringDuration),
    measure
  };
}
