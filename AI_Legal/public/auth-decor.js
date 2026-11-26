// Đăng nhập, Đăng ký: trang trí nền và hộp form, cảm hứng trống đồng và sao vàng.
(() => {
  const small = window.innerWidth < 640;

  // Hai cột tư liệu lịch sử chuyển động dọc ngược chiều, chỉ tạo parallax nhẹ theo con trỏ.
  const historyGrid = document.querySelector('[data-history-grid]');
  if (historyGrid) {
    const columns = [...historyGrid.querySelectorAll('.auth-history-column')];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    // Nhân ảnh đủ dài để cuối vòng không lộ khoảng trống (lỗi ảnh nhảy một khúc ở màn hình cao), lặp đúng một bộ ảnh.
    const fill = () => columns.forEach((column) => {
      const track = column.querySelector('.auth-history-track');
      if (!track) return;
      track.querySelectorAll('[data-clone]').forEach((node) => node.remove());
      const tiles = [...track.children];
      const setHeight = track.scrollHeight;
      if (!setHeight) return;
      const copies = Math.ceil(column.clientHeight / setHeight) + 1;
      for (let i = 1; i < copies; i += 1) {
        tiles.forEach((tile) => {
          const copy = tile.cloneNode(true);
          copy.dataset.clone = '';
          track.append(copy);
        });
      }
      track.style.setProperty('--loop', `${-setHeight}px`);
    });
    fill();
    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(fill, 150);
    });
    let frame = 0;
    const move = (event) => {
      if (reduced.matches || small) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        columns.forEach((column, index) => {
          column.style.setProperty('--pointer-shift', `${y * (index ? -7 : 7)}px`);
        });
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
  }

  // 1. Mặt trống đồng ghép từ hạt sau hộp form (dùng chung với Welcome; máy nhỏ vẽ ít hạt hơn)
  const canvas = document.querySelector('[data-constellation="auth"]');
  if (canvas && window.initDrumConstellation) {
    window.initDrumConstellation(canvas, { sparks: small ? 160 : 320, ambient: small ? 30 : 70, scale: small ? 0.95 : 1.15, maxDpr: 1, fps: 30 });
  }

  // 2. Sao vàng năm cánh trước dòng chào: tự vẽ nét rồi tô vàng khi hộp form hiện, sau đó thỉnh thoảng sáng lên
  document.querySelectorAll('.auth-card .t-label').forEach((label) => {
    label.insertAdjacentHTML('afterbegin', '<svg class="auth-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.6.7-4.9 4.6 1.4 6.6L12 17.3 6 20.6l1.4-6.6-4.9-4.6 6.6-.7z"/></svg>');
  });

})();
