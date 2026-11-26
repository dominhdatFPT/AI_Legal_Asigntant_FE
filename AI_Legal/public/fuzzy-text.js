// Fuzzy Text (React Bits) viết lại bằng JS thuần: chữ vẽ lên canvas, từng dải ngang 1px bị xô lệch như tín hiệu nhiễu.
// Gắn bằng data-fuzzy trên một thẻ chứa chữ; tham số qua data-fuzzy-*: base, hover, range. Chỉ giữ hướng ngang, không tách màu.
(() => {
  const INTRO_PEAK = 2;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const mount = (host, { baseIntensity = 0.1, hoverIntensity = 0.4, fuzzRange = 14, fps = 60, intro = true, introDuration = 1200, fontWeight } = {}) => {
    const text = host.textContent.trim();
    if (!text) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'fuzzy-text';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    const source = document.createElement('canvas');
    const sourceCtx = source.getContext('2d');
    if (!ctx || !sourceCtx) return;

    const padX = fuzzRange + 8;
    const inset = 5;
    let built = false;
    let visible = true;
    let frame = 0;
    let lastFrame = 0;
    let hovering = false;
    let intensity = reduceMotion ? 0 : baseIntensity;
    let coarse = 1;
    let drawn = -1;
    let dpr = 1;
    let fontPx = 16;
    let rows = new Int32Array(1);
    let box = { left: 0, ascent: 0, width: 0, cssWidth: 0, cssHeight: 0 };
    const introState = { start: 0, done: !intro || reduceMotion };

    const style = () => getComputedStyle(host);
    const font = () => `${fontWeight || style().fontWeight} ${fontPx}px ${style().fontFamily}`;

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      fontPx = parseFloat(style().fontSize) || 16;
      sourceCtx.setTransform(1, 0, 0, 1, 0, 0);
      sourceCtx.font = font();
      const m = sourceCtx.measureText(text);
      const left = m.actualBoundingBoxLeft ?? 0;
      const width = Math.max(1, Math.ceil(left + (m.actualBoundingBoxRight ?? m.width)));
      const ascent = m.actualBoundingBoxAscent ?? fontPx;
      const height = Math.max(1, Math.ceil(ascent + (m.actualBoundingBoxDescent ?? fontPx * 0.2)));
      box = { left, ascent, width, cssWidth: width + inset * 2 + padX * 2, cssHeight: height };
      source.width = Math.ceil((width + inset * 2) * dpr);
      source.height = Math.ceil(height * dpr);
      canvas.width = Math.ceil(box.cssWidth * dpr);
      canvas.height = source.height;
      canvas.style.width = `${box.cssWidth}px`;
      canvas.style.height = `${box.cssHeight}px`;
      // Canvas rộng hơn chữ để có chỗ xô lệch; kéo lề âm để chữ vẫn thẳng hàng với nội dung.
      canvas.style.marginLeft = canvas.style.marginRight = `${-(padX + inset)}px`;
      rows = new Int32Array(source.height + 1);
      sourceCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sourceCtx.clearRect(0, 0, source.width, source.height);
      sourceCtx.font = font();
      sourceCtx.textBaseline = 'alphabetic';
      sourceCtx.fillStyle = style().color;
      sourceCtx.fillText(text, inset + left, ascent);
      built = true;
      draw();
    };

    const draw = () => {
      const step = Math.max(1, Math.round(coarse * dpr));
      const amp = intensity * fuzzRange * dpr;
      const ox = Math.round(padX * dpr);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawn = intensity;
      if (amp < 0.5) {
        ctx.drawImage(source, ox, 0);
        return;
      }
      for (let y = 0, i = 0; y < source.height; y += step, i += 1) {
        rows[i] = Math.round((Math.random() - 0.5) * amp);
        const h = Math.min(step, source.height - y);
        ctx.drawImage(source, 0, y, source.width, h, ox + rows[i], y, source.width, h);
      }
    };

    const tick = (now) => {
      frame = 0;
      if (!visible) return;
      frame = requestAnimationFrame(tick);
      const interval = 1000 / fps;
      if (now - lastFrame < interval - 1) return;
      lastFrame = Math.max(lastFrame + interval, now - interval);
      let level = reduceMotion ? 0 : hovering ? hoverIntensity : baseIntensity;
      let energy = 0;
      if (!introState.done) {
        if (!introState.start) introState.start = now;
        const progress = Math.min(1, (now - introState.start) / introDuration);
        const envelope = Math.pow(1 - progress, 2.5);
        level += (INTRO_PEAK - level) * envelope;
        energy = envelope;
        canvas.style.opacity = progress < 0.3 ? (1 - Math.pow(1 - progress / 0.3, 2)).toFixed(3) : '';
        if (progress >= 1) introState.done = true;
      }
      intensity = level;
      coarse = 1 + 3 * energy * energy;
      if (intensity === 0 && drawn === 0) return;
      draw();
    };

    host.replaceChildren(canvas);
    if (!introState.done) canvas.style.opacity = '0';

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && built && !frame) frame = requestAnimationFrame(tick);
    }).observe(canvas);

    // Chỉ tính là đang rê chuột khi con trỏ nằm trên phần chữ, không tính phần lề canvas.
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      hovering = built && x >= padX + inset && x <= padX + inset + box.width;
    });
    canvas.addEventListener('pointerleave', () => { hovering = false; });

    let resizeFrame = 0;
    window.addEventListener('resize', () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        if (built && (parseFloat(style().fontSize) !== fontPx || Math.min(window.devicePixelRatio || 1, 2) !== dpr)) build();
      });
    });

    const start = async () => {
      fontPx = parseFloat(style().fontSize) || 16;
      try { await document.fonts?.load(font(), text); } catch { /* dùng font dự phòng */ }
      build();
      if (visible && !frame) frame = requestAnimationFrame(tick);
    };
    start();
  };

  document.querySelectorAll('[data-fuzzy]').forEach((host) => {
    const num = (key, fallback) => (host.dataset[key] !== undefined ? Number(host.dataset[key]) : fallback);
    mount(host, {
      baseIntensity: num('fuzzyBase', 0.1),
      hoverIntensity: num('fuzzyHover', 0.4),
      fuzzRange: num('fuzzyRange', 14),
    });
  });
})();
