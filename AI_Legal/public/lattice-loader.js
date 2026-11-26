// Lưới chấm sáng lần lượt khi đang chờ, xong thì đông lại thành dấu tick (hoặc dấu X khi lỗi).
// Chuyển từ <LatticeLoader /> của React Bits sang JS thuần, chỉ giữ phần lưới.
// shortcut: bỏ chữ nhãn, đồng hồ bấm giờ và glow vì dòng trạng thái của trang đã báo "Đang tìm..." cho cả trình đọc màn hình;
// chỉ giữ lưới 3x3 và các mẫu 3x3 của bản gốc.
const PATTERNS = {
  arrow: { cells: [1, 2, 3, 0, 1, 2, 1, 2, 3], loop: 7.2, scale: 1 },
  dots: { cells: [0, 1, 2, 0, 1, 2, 0, 1, 2], loop: 3, scale: 2.4 },
  ripple: { cells: [2, 1, 2, 1, 0, 1, 2, 1, 2], loop: 4.8, scale: 1.5 },
  spiral: { cells: [0, 1, 2, 7, 8, 3, 6, 5, 4], loop: 9, scale: 1.2, lit: 0.35 },
  orbit: { cells: [0, 1, 2, 7, null, 3, 6, 5, 4], loop: 8, scale: 1.2 },
  snake: { cells: [0, 1, 2, 5, 4, 3, 6, 7, 8], loop: 9, scale: 1, lit: 0.35 }
};
const MARKS = { done: [2, 3, 5, 7], error: [0, 2, 4, 6, 8] };

export function createLatticeLoader({ pattern = 'orbit', shape = 'round', step = 90, className = '' } = {}) {
  const pat = PATTERNS[pattern] || PATTERNS.orbit;
  const d = step * pat.scale;
  const root = document.createElement('span');
  root.className = `lattice-loader${className ? ` ${className}` : ''}`;
  root.dataset.shape = shape;
  root.dataset.status = 'working';
  root.setAttribute('aria-hidden', 'true');
  root.style.setProperty('--ll-cycle', `${Math.round(pat.loop * d)}ms`);
  const grid = document.createElement('span');
  grid.className = 'lattice-loader__grid';
  const run = document.createElement('span');
  run.className = 'lattice-loader__layer lattice-loader__run';
  const mark = document.createElement('span');
  mark.className = 'lattice-loader__layer lattice-loader__mark';
  pat.cells.forEach((unit) => {
    const cell = document.createElement('span');
    cell.className = 'lattice-loader__cell';
    if (unit == null) cell.dataset.hole = '';
    else cell.style.animationDelay = `${Math.round(unit * d)}ms`;
    if (pat.lit) cell.dataset.lit = Math.round(pat.lit * 100);
    run.append(cell);
    const m = document.createElement('span');
    m.className = 'lattice-loader__cell';
    mark.append(m);
  });
  grid.append(run, mark);
  root.append(grid);

  const setStatus = (status) => {
    root.dataset.status = status;
    if (status === 'working') return;
    [...mark.children].forEach((m, i) => { m.toggleAttribute('data-on', MARKS[status].includes(i)); });
  };
  return { el: root, setStatus };
}
