// Split Flap Text (React Bits) viết lại bằng JS thuần: nhãn nhỏ trên hộp Đăng nhập/Đăng ký lật chữ như bảng giờ tàu.
(() => {
  const GLYPHS = 'ABCDĐEGHIKLMNOPQRSTUVXY';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pick = () => GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
  const glyph = (c) => (c === ' ' ? ' ' : c);
  const el = (cls, text) => {
    const node = document.createElement('span');
    node.className = cls;
    if (text !== undefined) {
      const ch = document.createElement('span');
      ch.className = 'split-flap-text__char';
      ch.textContent = glyph(text);
      node.append(ch);
    }
    return node;
  };

  const mount = (host, { flipMs = 110, staggerMs = 45, flips = 6, depth = 0.5, glare = 0.3 } = {}) => {
    const text = host.textContent.trim().toLocaleUpperCase('vi');
    if (!text) return null;
    [...host.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).forEach((n) => n.remove());

    const level = depth;
    const flat = Math.min(1, level * 2);
    const deep = Math.max(0, level - 0.5) * 2;
    const r = (v) => Number(v.toFixed(3));
    const board = document.createElement('span');
    board.className = 'split-flap-text' + (glare > 0 ? ' split-flap-text--glare' : '');
    Object.entries({
      '--split-flap-flip-duration': `${flipMs / 1000}s`,
      '--split-flap-front-from': r(1 + 0.08 * flat),
      '--split-flap-front-to': r(1 - 0.48 * flat - 0.3 * deep),
      '--split-flap-back-from': r(1 - 0.42 * flat - 0.3 * deep),
      '--split-flap-hinge': `calc(1px + ${r(deep * 0.05)}em)`,
      '--split-flap-hinge-shade': r(0.25 + 0.39 * flat + 0.21 * deep),
      '--split-flap-drop': r(0.28 * flat + 0.2 * deep),
      '--split-flap-lift': r(0.4 + 0.6 * flat + 0.7 * deep),
      '--split-flap-cast': r(deep * 0.62),
      '--split-flap-edge': `${r(deep * 0.035)}em`,
      '--split-flap-glare': r(glare * 0.55),
    }).forEach(([k, v]) => board.style.setProperty(k, v));

    const sr = el('split-flap-text__sr');
    sr.textContent = text;
    board.append(sr);
    const tiles = [...text].map(() => {
      const tile = el('split-flap-text__tile');
      tile.setAttribute('aria-hidden', 'true');
      board.append(tile);
      return tile;
    });
    [...text].forEach((ch, i) => tiles[i].classList.toggle('is-space', ch === ' '));
    host.append(board);

    // Vẽ lại một ô: nửa trên là chữ sắp tới, nửa dưới là chữ hiện tại; khi đang lật thì thêm hai cánh để chạy lại animation CSS.
    const paint = (tile, current, next, flipping) => {
      tile.replaceChildren(
        el('split-flap-text__half split-flap-text__half--top', flipping ? next : current),
        el('split-flap-text__half split-flap-text__half--bottom', current),
      );
      tile.classList.toggle('is-flipping', flipping);
      tile.classList.toggle('is-blank', !flipping && current === ' ');
      if (!flipping) return;
      if (deep > 0) tile.append(el('split-flap-text__shade split-flap-text__shade--top'), el('split-flap-text__shade split-flap-text__shade--bottom'));
      tile.append(el('split-flap-text__flap split-flap-text__flap--front', current), el('split-flap-text__flap split-flap-text__flap--back', next));
    };

    let frame = 0;
    const play = (instant = false) => {
      cancelAnimationFrame(frame);
      const target = [...text];
      if (instant || reduced.matches) {
        tiles.forEach((tile, i) => paint(tile, target[i], target[i], false));
        return;
      }
      const plans = target.map((ch, i) => {
        paint(tiles[i], ' ', ' ', false);
        if (ch === ' ') return null;
        const sequence = Array.from({ length: flips }, pick).concat(ch);
        return { i, ch, sequence, start: i * staggerMs, step: -1, done: false };
      }).filter(Boolean);
      const startedAt = performance.now();
      const tick = (now) => {
        const elapsed = now - startedAt;
        let running = false;
        plans.forEach((plan) => {
          const local = elapsed - plan.start;
          if (local < 0) { running = true; return; }
          const step = Math.floor(local / flipMs);
          if (step < plan.sequence.length) {
            running = true;
            if (step !== plan.step) {
              plan.step = step;
              paint(tiles[plan.i], step === 0 ? ' ' : plan.sequence[step - 1], plan.sequence[step], true);
            }
          } else if (!plan.done) {
            plan.done = true;
            paint(tiles[plan.i], plan.ch, plan.ch, false);
          }
        });
        if (running) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    return { play };
  };

  const boards = new Map();
  document.querySelectorAll('.auth-slot').forEach((slot) => {
    const label = slot.querySelector('.auth-card .t-label');
    const board = label && mount(label);
    if (board) boards.set(slot.dataset.mode, board);
  });
  const root = document.documentElement;
  const playActive = () => boards.get(root.dataset.authMode)?.play();
  // Hộp phía sau cũng hiện chữ đầy đủ, chỉ hộp đang chọn mới lật.
  boards.forEach((board, mode) => board.play(mode !== root.dataset.authMode));
  new MutationObserver(playActive).observe(root, { attributes: true, attributeFilter: ['data-auth-mode'] });
})();
