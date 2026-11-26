// Viên trạng thái cho một việc chạy nền: biểu tượng, tên việc, đối số; nền đầy dần khi chạy, ánh vàng khi xong, rung nhẹ khi lỗi.
// Chuyển từ <CallChip /> của React Bits sang JS thuần. Ở đây dùng cho bước tra thêm số điện thoại và giờ làm việc.
// shortcut: bỏ đồng hồ bấm giờ, nút thử lại và chế độ thu gọn vì việc tra cứu tự chạy và lỗi thì vẫn giữ thông tin cũ.
export function createCallChip({ icon = 'search', name = '', arg = '' } = {}) {
  const el = document.createElement('p');
  el.className = 'call-chip';
  el.hidden = true;
  el.setAttribute('role', 'status');
  el.innerHTML = '<span class="call-chip__fill" aria-hidden="true"></span><span class="material-symbols-outlined call-chip__icon" aria-hidden="true"></span><span class="call-chip__name"></span><span class="call-chip__arg"></span>';
  const iconEl = el.querySelector('.call-chip__icon'), nameEl = el.querySelector('.call-chip__name'), argEl = el.querySelector('.call-chip__arg');
  let timer = 0;
  const set = (status, ic, n, a) => {
    clearTimeout(timer);
    el.dataset.status = status;
    iconEl.textContent = ic; nameEl.textContent = n; argEl.textContent = a;
    argEl.hidden = !a;
    el.hidden = false;
  };
  const hideLater = (ms) => { timer = setTimeout(() => { el.hidden = true; }, ms); };
  return {
    el,
    // đặt về 0 rồi mới chạy để nền đầy dần lại từ đầu mỗi lần tra
    run: () => { set('idle', icon, name, arg); void el.offsetWidth; el.dataset.status = 'running'; },
    done: (text) => { set('done', 'check_circle', text, ''); hideLater(3200); },
    error: (text) => { set('error', 'info', text, ''); hideLater(5000); },
    hide: () => { clearTimeout(timer); el.hidden = true; }
  };
}
