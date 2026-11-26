// Hiệu ứng chuyển động cho Kho mẫu và Tạo hồ sơ. Ý tưởng từ React Bits (https://reactbits.dev,
// MIT + Commons Clause, © David Haz), viết lại bằng JS thường. Module chỉ được import() lúc trình duyệt rảnh,
// sau khi danh sách mẫu / form đã hiện, nên không làm chậm lúc mở trang.
// Mọi vòng lặp dừng khi khuất màn hình hoặc chuyển tab; bật "giảm chuyển động" thì không chạy.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const GOLD = '#d49a2a';

// Gọi onChange(true/false) khi phần tử vào/ra màn hình hoặc khi đổi tab.
function watchVisibility(element, onChange) {
  let inView = false;
  const update = () => onChange(inView && !document.hidden);
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; update(); }).observe(element);
  document.addEventListener('visibilitychange', update);
}

/* ---------------- Click Spark: 8 tia vàng nhỏ ---------------- */
export function spark(x, y) {
  if (reduceMotion) return;
  const size = 96;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size * ratio;
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', left: `${x - size / 2}px`, top: `${y - size / 2}px`,
    width: `${size}px`, height: `${size}px`, pointerEvents: 'none', zIndex: '2147483000'
  });
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  const start = performance.now();
  const duration = 380;
  const frame = (now) => {
    const t = Math.min(1, (now - start) / duration);
    const ease = 1 - (1 - t) ** 3;
    ctx.clearRect(0, 0, size, size);
    ctx.strokeStyle = GOLD;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 1 - t * t;
    for (let i = 0; i < 8; i += 1) {
      const angle = (i * Math.PI) / 4;
      const inner = 9 + ease * 24;
      const length = 11 * (1 - ease) + 3;
      ctx.beginPath();
      ctx.moveTo(size / 2 + Math.cos(angle) * inner, size / 2 + Math.sin(angle) * inner);
      ctx.lineTo(size / 2 + Math.cos(angle) * (inner + length), size / 2 + Math.sin(angle) * (inner + length));
      ctx.stroke();
    }
    if (t < 1) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

export function sparkAt(element) {
  const box = element?.getBoundingClientRect();
  if (box?.width) spark(box.left + box.width / 2, box.top + box.height / 2);
}

// Nút có data-spark: tia tỏa ra tại chỗ bấm (bấm bằng bàn phím thì ở giữa nút).
let sparkBound = false;
function bindSparks() {
  if (sparkBound) return;
  sparkBound = true;
  document.addEventListener('click', (event) => {
    const target = event.target.closest?.('[data-spark]');
    if (!target || target.disabled) return;
    if (event.detail) spark(event.clientX, event.clientY);
    else sparkAt(target);
  });
}

/* ---------------- Star Border: vệt sáng vàng chạy quanh khung ---------------- */
function starBorder(box) {
  if (reduceMotion || !CSS.supports('offset-path', 'inset(0 round 12px)') || box.querySelector('.mk-star-track')) return;
  box.classList.add('mk-star');
  const track = document.createElement('span');
  track.className = 'mk-star-track';
  track.setAttribute('aria-hidden', 'true');
  const dot = document.createElement('span');
  dot.className = 'mk-star-dot';
  track.append(dot);
  box.append(track);
  const radius = parseFloat(getComputedStyle(box).borderTopLeftRadius) || 12;
  dot.style.offsetPath = `inset(1.5px round ${radius}px)`;
  // Đổi tốc độ bằng playbackRate nên vệt không bị nhảy vị trí khi chuyển nhanh/chậm.
  const run = dot.animate([{ offsetDistance: '0%' }, { offsetDistance: '100%' }], { duration: 9000, iterations: Infinity });
  const setFast = () => run.updatePlaybackRate(box.matches(':hover, :focus-within') ? 3.4 : 1);
  ['pointerenter', 'pointerleave', 'focusin', 'focusout', 'input'].forEach((name) => box.addEventListener(name, () => requestAnimationFrame(setFast)));
  watchVisibility(box, (visible) => (visible ? run.play() : run.pause()));
}

/* ---------------- Text Type: ô tìm kiếm tự gõ các gợi ý ---------------- */
function typePlaceholder(input, phrases, prefix = 'Thử tìm: ') {
  const original = input.placeholder;
  if (reduceMotion) { input.placeholder = `${prefix}${phrases[0]}`; return; }
  let phrase = 0; let chars = 0; let deleting = false; let timer = 0; let visible = false;
  const idle = () => document.activeElement !== input && !input.value;
  const tick = () => {
    timer = 0;
    if (!visible || !idle()) return;
    const text = phrases[phrase];
    chars += deleting ? -1 : 1;
    input.placeholder = `${prefix}${text.slice(0, chars)}`;
    let wait = deleting ? 28 : 60;
    if (!deleting && chars === text.length) { deleting = true; wait = 1800; }
    else if (deleting && chars === 0) { deleting = false; phrase = (phrase + 1) % phrases.length; wait = 350; }
    timer = setTimeout(tick, wait);
  };
  const resume = () => { if (!timer && visible && idle()) timer = setTimeout(tick, 400); };
  input.addEventListener('focus', () => { clearTimeout(timer); timer = 0; input.placeholder = original; });
  input.addEventListener('blur', () => { chars = 0; deleting = false; resume(); });
  watchVisibility(input, (value) => { visible = value; if (value) resume(); else { clearTimeout(timer); timer = 0; } });
}

/* ---------------- Text Loop: dải lụa đỏ sẫm viền vàng, chữ chạy theo đường cong ---------------- */
const SVG = 'http://www.w3.org/2000/svg';
let ribbonCount = 0;
function textRibbon(host, names) {
  if (!host || !names.length || host.firstChild) return;
  const id = `mk-ribbon-path-${(ribbonCount += 1)}`;
  const svg = document.createElementNS(SVG, 'svg');
  const path = document.createElementNS(SVG, 'path');
  path.id = id;
  path.setAttribute('fill', 'none');
  const edge = document.createElementNS(SVG, 'use');
  const body = document.createElementNS(SVG, 'use');
  edge.setAttribute('href', `#${id}`);
  body.setAttribute('href', `#${id}`);
  edge.setAttribute('stroke', '#e2b04a'); edge.setAttribute('stroke-width', '31'); edge.setAttribute('fill', 'none');
  body.setAttribute('stroke', '#6e0f1c'); body.setAttribute('stroke-width', '27'); body.setAttribute('fill', 'none');
  const text = document.createElementNS(SVG, 'text');
  text.setAttribute('dominant-baseline', 'middle');
  const along = document.createElementNS(SVG, 'textPath');
  along.setAttribute('href', `#${id}`);
  text.append(along);
  const defs = document.createElementNS(SVG, 'defs');
  defs.append(path);
  svg.append(defs, edge, body, text);
  host.append(svg);

  const unit = `${names.join('   ·   ')}   ·   `;
  let unitLength = 0; let offset = 0; let raf = 0; let last = 0; let visible = false; let hovered = false;
  const layout = () => {
    const width = host.clientWidth || 600;
    const height = host.clientHeight || 64;
    const mid = height / 2; const swing = height * 0.32;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    path.setAttribute('d', `M -40 ${mid} C ${width * 0.25} ${mid - swing}, ${width * 0.25} ${mid + swing}, ${width * 0.5} ${mid} S ${width * 0.75} ${mid - swing}, ${width + 40} ${mid}`);
    along.textContent = unit;
    unitLength = along.getComputedTextLength() || 1;
    along.textContent = unit.repeat(Math.ceil((path.getTotalLength() * 1.2) / unitLength) + 1);
  };
  const frame = (now) => {
    const dt = last ? Math.min(now - last, 50) : 16;
    last = now;
    offset -= dt * (reduceMotion ? 0.014 : 0.032); // ~32px/giây; máy bật giảm chuyển động thì chạy chậm ~14px/giây
    if (offset <= -unitLength) offset += unitLength;
    along.setAttribute('startOffset', offset.toFixed(1));
    raf = requestAnimationFrame(frame);
  };
  const sync = () => {
    // Dải chữ luôn chạy (theo yêu cầu); rê chuột vào thì dừng để đọc.
    const shouldRun = visible && !hovered;
    if (shouldRun && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    if (!shouldRun && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  layout();
  new ResizeObserver(() => layout()).observe(host);
  host.addEventListener('pointerenter', () => { hovered = true; sync(); });
  host.addEventListener('pointerleave', () => { hovered = false; sync(); });
  watchVisibility(host, (value) => { visible = value; sync(); });
}

/* ---------------- Pixel Swap: mặt sau thẻ mẫu hiện dần từng ô ---------------- */
const CELL = 28;
function buildBack(card) {
  const box = card.getBoundingClientRect();
  const cols = Math.ceil(box.width / CELL); const rows = Math.ceil(box.height / CELL);
  const layer = document.createElement('div');
  layer.className = 'mk-px';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
  layer.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
  const cells = [];
  for (let i = 0; i < cols * rows; i += 1) {
    const cell = document.createElement('span');
    cell.className = 'mk-px-cell';
    cells.push(cell);
  }
  layer.append(...cells);
  const face = document.createElement('div');
  face.className = 'mk-px-face';
  const title = document.createElement('strong');
  title.textContent = card.querySelector('h3')?.textContent || '';
  const meta = document.createElement('span');
  meta.textContent = [card.querySelector('.file-format')?.textContent, 'Bấm để xem mẫu'].filter(Boolean).join(' · ');
  face.append(title, meta);
  layer.append(face);
  card.append(layer);
  return { layer, cells, cols, rows };
}

function pixelSwap(results) {
  if (reduceMotion || !finePointer || !results) return;
  const backs = new WeakMap();
  const spread = (card, event, on) => {
    let back = backs.get(card);
    if (!back) { back = buildBack(card); backs.set(card, back); }
    const box = card.getBoundingClientRect();
    const px = (event.clientX - box.left) / box.width * back.cols;
    const py = (event.clientY - box.top) / box.height * back.rows;
    const far = Math.hypot(back.cols, back.rows);
    back.cells.forEach((cell, i) => {
      const dist = Math.hypot((i % back.cols) + 0.5 - px, Math.floor(i / back.cols) + 0.5 - py);
      cell.style.setProperty('--d', `${Math.round((dist / far) * (on ? 300 : 180))}ms`);
    });
    card.classList.toggle('is-px-on', on);
  };
  results.addEventListener('pointerover', (event) => {
    const card = event.target.closest('.template-card');
    if (card && !card.contains(event.relatedTarget)) spread(card, event, true);
  });
  results.addEventListener('pointerout', (event) => {
    const card = event.target.closest('.template-card');
    if (card && !card.contains(event.relatedTarget)) spread(card, event, false);
  });
}

/* ---------------- Folder Float: bìa hồ sơ trong hộp "Đã tạo hồ sơ" ---------------- */
function folderFloat(modal) {
  const folder = modal?.querySelector('.mk-folder');
  if (!folder || folder.dataset.ready) return;
  folder.dataset.ready = 'true';
  const cover = folder.querySelector('.mk-folder-cover');
  const sheet = folder.querySelector('.mk-folder-sheet');
  const setOpen = (open) => {
    folder.classList.toggle('is-open', open);
    cover.setAttribute('aria-expanded', String(open));
    sheet.inert = !open;
  };
  setOpen(false);
  cover.addEventListener('click', () => setOpen(!folder.classList.contains('is-open')));
  // Esc đóng bìa khi hộp đang hiện, kể cả lúc focus không nằm trong bìa.
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || modal.classList.contains('hidden') || !folder.classList.contains('is-open')) return;
    setOpen(false);
    cover.focus({ preventScroll: true });
  });
  folder.querySelector('[data-folder-download]')?.addEventListener('click', () => modal.querySelector('#btn-download-application')?.click());
  // Hộp hiện ra (bỏ class hidden) thì điền tên mẫu, bìa tự mở một lần, nút Tạo hồ sơ tỏa tia.
  new MutationObserver(() => {
    if (modal.classList.contains('hidden')) return;
    const name = document.getElementById('application-template-name')?.textContent.trim();
    const label = folder.querySelector('[data-folder-name]');
    if (label && name) label.textContent = name;
    if (folder.dataset.opened) return;
    folder.dataset.opened = 'true';
    // Đưa focus vào hộp để bàn phím / trình đọc màn hình không ở lại trang phía sau.
    modal.querySelector('#btn-download-application')?.focus({ preventScroll: true });
    sparkAt(document.getElementById('btn-submit-form'));
    setTimeout(() => setOpen(true), reduceMotion ? 0 : 420);
  }).observe(modal, { attributes: true, attributeFilter: ['class'] });
}

/* ---------------- Gắn vào từng trang ---------------- */
export function enhanceCatalog({ searchBox, input, ribbon, results, names = [] }) {
  bindSparks();
  if (searchBox) starBorder(searchBox);
  if (input) typePlaceholder(input, ['Đăng ký đất đai lần đầu', 'Tách thửa đất', 'Đăng ký hộ kinh doanh', 'Thay đổi nội dung hộ kinh doanh']);
  textRibbon(ribbon, names);
  pixelSwap(results);
}

export function enhanceSubmission(root = document) {
  bindSparks();
  folderFloat(root.querySelector('#success-modal'));
}
