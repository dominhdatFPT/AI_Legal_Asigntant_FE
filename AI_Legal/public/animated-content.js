// Cho từng phần tử trượt vào chỗ, mờ nhoè rồi rõ dần, lần lượt cách nhau một nhịp. Chuyển từ <AnimatedContent /> của React Bits sang JS thuần.
// Dùng Web Animations API thay gsap; fill 'backwards' giữ trạng thái đầu trong lúc chờ nhịp, xong thì không để lại style nào.
// shortcut: chỉ giữ trigger 'mount' (gọi khi kết quả vừa vẽ ra); bỏ ScrollTrigger, scrub, wipe, tilt, disappear vì danh sách chỉ có tối đa 5 thẻ.
const EASES = { 'power3.out': 'cubic-bezier(.215,.61,.355,1)', 'expo.out': 'cubic-bezier(.16,1,.3,1)', 'power2.out': 'cubic-bezier(.25,.46,.45,.94)' };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

export function animateIn(targets, { distance = 100, direction = 'vertical', reverse = false, duration = 0.8, ease = 'power3.out',
  initialOpacity = 0, scale = 1, blur = 0, delay = 0, stagger = 0 } = {}) {
  if (reduceMotion.matches) return [];
  const axis = direction === 'horizontal' ? 'X' : 'Y';
  const from = { transform: `translate${axis}(${distance * (reverse ? -1 : 1)}px) scale(${scale})`, opacity: initialOpacity };
  const to = { transform: 'none', opacity: 1 };
  if (blur > 0) { from.filter = `blur(${blur}px)`; to.filter = 'blur(0px)'; }
  return [...targets].map((el, i) => el.animate([from, to], {
    duration: duration * 1000, delay: (delay + i * stagger) * 1000, easing: EASES[ease] || ease, fill: 'backwards'
  }));
}
