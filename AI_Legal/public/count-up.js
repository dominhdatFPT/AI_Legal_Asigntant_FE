// Số đếm lên tới giá trị cuối. Chuyển từ <CountUp /> của React Bits sang JS thuần, chỉ giữ chế độ "count".
// shortcut: bỏ motion, chế độ roll (cột số quay), format compact, trigger view và replayOnHover vì trang Tìm nơi nộp
// chỉ cần số chạy một lần ngay khi kết quả hiện ra; cần thêm thì port tiếp từ bản gốc.
const easeOut = (t) => 1 - Math.pow(1 - t, 3); // gần với cubicBezier(0.33, 1, 0.68, 1) của bản gốc
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const running = new WeakMap();

// node: phần tử (đổi textContent) hoặc Text node (đổi nodeValue).
export function countUp(node, to, { from = 0, decimals = 0, duration = 0.8, delay = 0, locale = 'vi-VN' } = {}) {
  const format = (v) => v.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const write = (v) => { if (node.nodeType === Node.TEXT_NODE) node.nodeValue = format(v); else node.textContent = format(v); };
  cancelAnimationFrame(running.get(node));
  if (!Number.isFinite(to) || reduceMotion.matches || duration <= 0) return write(to);
  write(from);
  const start = performance.now() + delay * 1000;
  const tick = (now) => {
    const t = Math.min(1, Math.max(0, (now - start) / (duration * 1000)));
    write(from + (to - from) * easeOut(t));
    if (t < 1) running.set(node, requestAnimationFrame(tick));
  };
  running.set(node, requestAnimationFrame(tick));
}
