// Glide Select (React Bits) viết lại bằng JS thuần: ô chọn có menu bung ra từ góc, nền chọn trượt mượt giữa các dòng.
// Gắn lên <select>: select gốc vẫn giữ giá trị và phát sự kiện change/input, nên code lọc sẵn có không phải sửa.
// Thêm cho trang pháp lý: ô tìm trong menu khi danh sách dài (gõ không dấu cũng được), dấu đỏ đô ở lề dòng đang chọn.
// shortcut: không có tag, controlled value, RTL, nhóm <optgroup>; chỉ chọn một giá trị.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const valueDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
const norm = (s) => s.toLocaleLowerCase('vi').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').trim().replace(/\s+/g, ' ');
const CHEVRON = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';
const TICK = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 7.5 5.5 10.5 11.5 3.5"/></svg>';
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
let uid = 0;

export function mountGlideSelect(select, options = {}) {
  const o = { search: 'auto', searchThreshold: 8, emptyIsPlaceholder: false, searchPlaceholder: 'Gõ để tìm trong danh sách…', emptyText: 'Không tìm thấy kết quả', ...options };
  const id = `gs${++uid}`;
  const popOutMs = 140;

  const root = el('div', 'glide-select');
  const trigger = el('button', 'glide-select__trigger');
  trigger.type = 'button';
  trigger.id = `${id}-trigger`;
  trigger.setAttribute('role', 'combobox');
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', `${id}-list`);
  const labelEl = select.id ? document.querySelector(`label[for="${select.id}"]`) : null;
  let aria = select.getAttribute('aria-label') || '';
  if (!aria && labelEl) {
    const copy = labelEl.cloneNode(true);
    copy.querySelector('select, .glide-select')?.remove();
    aria = copy.textContent.replace(/\s+/g, ' ').replace(/^\d+\s/, '').replace(/\*/g, '').trim();
  }
  trigger.setAttribute('aria-label', aria || 'Chọn');
  if (labelEl) labelEl.htmlFor = trigger.id;
  const text = el('span', 'glide-select__label');
  const chevron = el('span', 'glide-select__chevron');
  chevron.innerHTML = CHEVRON;
  trigger.append(text, chevron);
  root.append(trigger);
  select.after(root);
  select.classList.add('glide-select__native');
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');

  let items = [];
  let visible = [];
  let rows = [];
  let active = -1;
  let phase = 'closed';
  let side = 'bottom';
  let closeTimer = 0;
  let menu, list, pill, searchInput, emptyNote;
  let typed = '';

  const readItems = () => {
    items = [...select.options].map((op) => ({ value: op.value, label: op.textContent.trim(), disabled: op.disabled, blank: op.value === '' }));
  };
  const useSearch = () => (o.search === true) || (o.search === 'auto' && items.filter((i) => !(o.emptyIsPlaceholder && i.blank)).length > o.searchThreshold);
  const selectedIndexIn = (arr) => arr.findIndex((it) => it.value === select.value);

  const paintLabel = () => {
    const op = select.selectedOptions[0];
    text.textContent = op ? op.textContent.trim() : '';
    text.toggleAttribute('data-empty', !!(op && op.value === '' && o.emptyIsPlaceholder));
    trigger.disabled = select.disabled;
    root.toggleAttribute('data-disabled', select.disabled);
    if (select.disabled && phase !== 'closed') close(true);
  };

  const placePill = (i, instant) => {
    const row = rows[i];
    if (!pill || !row) { if (pill) pill.style.opacity = '0'; return; }
    const was = pill.style.opacity === '1';
    if (instant || !was || reduceMotion.matches) pill.style.transition = 'none';
    pill.style.height = `${row.offsetHeight}px`;
    pill.style.transform = `translateY(${row.offsetTop}px)`;
    pill.style.opacity = '1';
    if (pill.style.transition === 'none') { void pill.offsetHeight; pill.style.transition = ''; }
  };
  const setActive = (i, { instant = false, scroll = false } = {}) => {
    active = i;
    list.toggleAttribute('data-live', i >= 0);
    const row = rows[i];
    const aid = row ? row.id : '';
    for (const n of [trigger, searchInput]) if (n) (aid ? n.setAttribute('aria-activedescendant', aid) : n.removeAttribute('aria-activedescendant'));
    if (!row) { pill.style.opacity = '0'; return; }
    if (scroll) {
      const top = row.offsetTop - 4, bottom = row.offsetTop + row.offsetHeight + 4;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    }
    placePill(i, instant);
  };

  const buildRows = (query = '') => {
    const q = norm(query);
    visible = items.filter((it) => !(o.emptyIsPlaceholder && it.blank) && (!q || norm(it.label).includes(q)));
    list.scrollTop = 0;
    list.replaceChildren(pill);
    rows = visible.map((it, i) => {
      const row = el('div', 'glide-select__option');
      row.id = `${id}-${i}`;
      row.setAttribute('role', 'option');
      row.dataset.index = String(i);
      const sel = it.value === select.value;
      row.setAttribute('aria-selected', String(sel));
      if (it.disabled) row.setAttribute('aria-disabled', 'true');
      const name = el('span', 'glide-select__name', it.label);
      const check = el('span', 'glide-select__check');
      check.innerHTML = TICK;
      row.append(name, check);
      list.append(row);
      return row;
    });
    emptyNote.hidden = visible.length > 0;
    pill.style.opacity = '0';
    active = -1;
  };

  const open = (viaKey) => {
    if (select.disabled || phase === 'open') return;
    clearTimeout(closeTimer);
    if (phase === 'closing') menu.remove();
    readItems();
    for (const other of document.querySelectorAll('.glide-select[data-open]')) if (other !== root) other.dispatchEvent(new Event('glide:close'));
    menu = el('div', 'glide-select__menu');
    menu.setAttribute('data-lenis-prevent', '');
    // Ở trang Mẫu đơn, <label> bọc cả ô chọn: chặn label "bấm hộ" nút mở, nếu không chọn xong menu lại bật ra.
    menu.addEventListener('click', (e) => e.preventDefault());
    if (useSearch()) {
      const wrap = el('div', 'glide-select__search');
      searchInput = el('input');
      searchInput.type = 'search';
      searchInput.autocomplete = 'off';
      searchInput.placeholder = o.searchPlaceholder;
      searchInput.setAttribute('aria-label', `Tìm trong danh sách ${trigger.getAttribute('aria-label').toLocaleLowerCase('vi')}`);
      searchInput.setAttribute('aria-controls', `${id}-list`);
      wrap.append(searchInput);
      menu.append(wrap);
      searchInput.addEventListener('input', () => { buildRows(searchInput.value); if (visible.length && searchInput.value) setActive(0, { instant: true }); });
    } else searchInput = null;
    list = el('div', 'glide-select__list');
    list.id = `${id}-list`;
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', trigger.getAttribute('aria-label'));
    pill = el('span', 'glide-select__pill');
    pill.setAttribute('aria-hidden', 'true');
    emptyNote = el('p', 'glide-select__empty', o.emptyText);
    emptyNote.setAttribute('role', 'status');
    emptyNote.hidden = true;
    menu.append(list, emptyNote);
    list.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'touch') return;
      const row = e.target.closest('[data-index]');
      if (row && Number(row.dataset.index) !== active) setActive(Number(row.dataset.index));
    });
    list.addEventListener('click', (e) => {
      const row = e.target.closest('[data-index]');
      if (row) pick(Number(row.dataset.index));
    });
    buildRows();
    root.append(menu);
    root.setAttribute('data-open', '');
    trigger.setAttribute('aria-expanded', 'true');
    const r = root.getBoundingClientRect();
    const need = menu.offsetHeight + 8;
    let topLimit = 0, bottomLimit = window.innerHeight;
    for (let parent = root.parentElement; parent; parent = parent.parentElement) {
      if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(parent).overflowY)) {
        const bounds = parent.getBoundingClientRect();
        topLimit = Math.max(topLimit, bounds.top);
        bottomLimit = Math.min(bottomLimit, bounds.bottom);
      }
    }
    const below = bottomLimit - r.bottom, above = r.top - topLimit;
    side = below < need && above > below ? 'top' : 'bottom';
    menu.dataset.side = side;
    // Keep the search field and the scrollable list inside the viewport.
    const available = Math.max(0, (side === 'top' ? above : below) - 14);
    menu.style.maxHeight = `${available}px`;
    const selIdx = selectedIndexIn(visible);
    if (selIdx >= 0) list.scrollTop = Math.max(0, rows[selIdx].offsetTop - list.clientHeight / 2 + rows[selIdx].offsetHeight / 2);
    menu.dataset.state = 'closed';
    void menu.offsetHeight;
    menu.dataset.state = 'open';
    phase = 'open';
    const start = selIdx >= 0 ? selIdx : (viaKey ? 0 : -1);
    if (start >= 0) setActive(start, { instant: true, scroll: true });
    if (searchInput) searchInput.focus({ preventScroll: true });
  };

  const close = (instant, restoreFocus) => {
    if (phase === 'closed' || !menu) return;
    clearTimeout(closeTimer);
    root.removeAttribute('data-open');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-activedescendant');
    const gone = menu;
    const done = () => { gone.remove(); if (menu === gone) { phase = 'closed'; menu = null; } };
    if (instant || reduceMotion.matches) done();
    else {
      phase = 'closing';
      gone.dataset.state = 'closed';
      closeTimer = setTimeout(done, popOutMs);
    }
    if (instant) phase = 'closed';
    if (restoreFocus) trigger.focus({ preventScroll: true });
  };

  const pick = (i) => {
    const it = visible[i];
    if (!it || it.disabled) return;
    if (it.value !== select.value) {
      valueDesc.set.call(select, it.value);
      paintLabel();
      root.dataset.swap = '';
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    close(false, true);
  };

  trigger.addEventListener('click', () => (phase === 'open' ? close(false) : open(false)));
  root.addEventListener('animationend', (e) => { if (e.animationName === 'gs-swap') delete root.dataset.swap; });
  root.addEventListener('glide:close', () => close(false));
  root.addEventListener('keydown', (e) => {
    const k = e.key;
    if (phase !== 'open') {
      if (e.target === trigger && ['ArrowDown', 'ArrowUp'].includes(k)) { e.preventDefault(); open(true); }
      return;
    }
    const n = visible.length;
    const go = (i) => { e.preventDefault(); if (n) setActive(Math.min(n - 1, Math.max(0, i)), { instant: true, scroll: true }); };
    if (k === 'ArrowDown' || k === 'ArrowUp') go(active < 0 ? (k === 'ArrowDown' ? 0 : n - 1) : active + (k === 'ArrowDown' ? 1 : -1));
    else if (k === 'Home' && !searchInput) go(0);
    else if (k === 'End' && !searchInput) go(n - 1);
    else if (k === 'Enter' || (k === ' ' && !searchInput)) { e.preventDefault(); if (active >= 0) pick(active); }
    else if (k === 'Escape') { e.preventDefault(); close(false, true); }
    else if (k === 'Tab') close(true);
    else if (!searchInput && k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // gõ chữ cái để nhảy tới dòng bắt đầu bằng chữ đó (không có ô tìm)
      const c = norm(k);
      for (let step = 1; step <= n; step++) {
        const i = (Math.max(0, active) + step) % n;
        if (norm(visible[i].label).startsWith(c)) { go(i); break; }
      }
    }
  });
  const onOutside = (e) => { if (phase === 'open' && !root.contains(e.target)) close(false); };
  document.addEventListener('pointerdown', onOutside, true);
  select.addEventListener('invalid', (e) => { e.preventDefault(); trigger.focus({ preventScroll: true }); open(true); });
  select.addEventListener('change', paintLabel);

  // select.value = ... trong code không phát sự kiện: bắt lại để nhãn luôn đúng.
  Object.defineProperty(select, 'value', {
    configurable: true,
    get() { return valueDesc.get.call(this); },
    set(v) { valueDesc.set.call(this, v); paintLabel(); }
  });
  const observer = new MutationObserver(() => {
    readItems();
    paintLabel();
    if (phase === 'open') buildRows(searchInput?.value || '');
  });
  observer.observe(select, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'label'] });

  readItems();
  paintLabel();
  return {
    refresh() { readItems(); paintLabel(); },
    destroy() {
      observer.disconnect();
      document.removeEventListener('pointerdown', onOutside, true);
      delete select.value;
      select.classList.remove('glide-select__native');
      select.removeAttribute('aria-hidden');
      root.remove();
    }
  };
}

// Gắn tự động cho mọi <select data-glide-select='{"search":true}'>.
export function mountAllGlideSelects(scope = document) {
  scope.querySelectorAll('select[data-glide-select]').forEach((s) => {
    let opts = {};
    try { opts = JSON.parse(s.dataset.glideSelect || '{}'); } catch {}
    mountGlideSelect(s, opts);
  });
}
