// Mép mờ dần ở cạnh một khung cuộn: nhiều lớp backdrop-filter chồng nhau, mỗi lớp mạnh hơn khi gần mép. Chuyển từ <GradualBlur /> của React Bits sang JS thuần.
// autoHide: tự mờ đi khi đã cuộn tới cuối (hoặc không có gì để cuộn), nên chỉ hiện khi bên dưới còn thẻ.
// shortcut: chỉ làm cạnh dưới trong khung cha (không target 'page', không trái/phải, không hoverIntensity) vì chỉ dùng cho cột kết quả.
const CURVES = { linear: (t) => t, bezier: (t) => t * t * (3 - 2 * t), 'ease-in': (t) => t * t, 'ease-out': (t) => 1 - (1 - t) * (1 - t) };
const clamp01 = (v) => Math.min(Math.max(v, 0), 1);

export function mountGradualBlur(host, scroller, { height = '6rem', strength = 2, layers = 8, curve = 'linear', exponential = true,
  tint = 'transparent', duration = 0.3, className = '' } = {}) {
  const root = document.createElement('div');
  root.className = `gradual-blur${className ? ` ${className}` : ''}`;
  root.setAttribute('aria-hidden', 'true');
  root.style.height = typeof height === 'number' ? `${height}px` : height;
  const count = Math.min(Math.max(Math.round(layers) || 1, 1), 16);
  const shape = CURVES[curve] || CURVES.linear;
  const maxBlur = Math.max(strength, 0) * 12;
  const level = (u) => { const t = shape(clamp01(u)); return maxBlur * (exponential ? (2 ** (4 * t) - 1) / 15 : t); };
  const fade = `${duration}s ease-out`;
  for (let i = 0; i < count; i++) {
    const a = level(i / count), b = level((i + 1) / count);
    const layer = document.createElement('div');
    const filter = `blur(calc(${Math.sqrt(Math.max(b * b - a * a, 0)).toFixed(3)}px * var(--gradual-blur-reveal, 1)))`;
    const mask = `linear-gradient(to bottom, transparent ${(i / count * 100).toFixed(2)}%, #000 ${((i + 1) / count * 100).toFixed(2)}%)`;
    Object.assign(layer.style, { position: 'absolute', inset: '0', backdropFilter: filter, webkitBackdropFilter: filter, maskImage: mask, webkitMaskImage: mask, transition: `backdrop-filter ${fade}` });
    root.append(layer);
  }
  if (tint !== 'transparent') {
    const stops = Array.from({ length: 9 }, (_, k) => {
      const u = k / 8, t = shape(u);
      return `rgba(0,0,0,${(t * t * t * (t * (t * 6 - 15) + 10)).toFixed(3)}) ${(u * 100).toFixed(1)}%`;
    }).join(', ');
    const wash = document.createElement('div');
    Object.assign(wash.style, { position: 'absolute', inset: '0', background: tint, maskImage: `linear-gradient(to bottom, ${stops})`,
      webkitMaskImage: `linear-gradient(to bottom, ${stops})`, opacity: 'var(--gradual-blur-reveal, 1)', transition: `opacity ${fade}` });
    root.append(wash);
  }
  host.append(root);

  const update = () => {
    const room = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;
    root.style.setProperty('--gradual-blur-reveal', clamp01(room / Math.max(root.offsetHeight, 1)).toFixed(3));
  };
  scroller.addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  const ro = new ResizeObserver(update);
  ro.observe(scroller);
  new MutationObserver(() => [...scroller.children].forEach((c) => ro.observe(c))).observe(scroller, { childList: true, subtree: true });
  [...scroller.children].forEach((c) => ro.observe(c));
  update();
  return root;
}

const section = document.getElementById('results-section');
const body = section?.querySelector('.results-body');
if (body) mountGradualBlur(section, body, { height: 72, strength: 1.5, layers: 8, curve: 'bezier', tint: 'rgba(58,6,12,.55)', className: 'results-fade' });
