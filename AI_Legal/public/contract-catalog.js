import { domainLabels, downloadReferencePdf, proceduresOf, procedureText, repeatsName } from './reference-catalog.mjs';
import { mountGlideSelect } from '/glide-select.js';

const byId = (id) => document.getElementById(id);
const search = byId('catalog-search');
const domain = byId('catalog-domain');
const procedure = byId('catalog-procedure');
// Hai ô lọc dùng Glide Select; select gốc vẫn giữ giá trị và phát change nên phần lọc bên dưới không đổi.
mountGlideSelect(domain);
mountGlideSelect(procedure);

let page = 1;

// Bộ lọc Lĩnh vực chỉ có Đất đai và Kinh doanh (phạm vi của hệ thống); mẫu thuộc lĩnh vực khác vẫn hiện ở "Tất cả lĩnh vực".
const DOMAIN_OPTIONS = [['land', 'Đất đai'], ['business', 'Kinh doanh']];

// Hiệu ứng chuyển động (motion-kit.js) chỉ tải lúc trình duyệt rảnh, sau khi danh sách đã hiện.
const motion = () => import('/motion-kit.js');
let enhanced = false;
function enhanceWhenIdle() {
  if (enhanced) return;
  enhanced = true;
  const run = () => motion().then(({ enhanceCatalog }) => enhanceCatalog({
    searchBox: document.querySelector('.search-box'),
    input: search,
    ribbon: byId('catalog-ribbon'),
    results: byId('catalog-results'),
    // Dải chữ: tên thủ tục lấy từ ô lọc Thủ tục (danh mục giờ phân trang ở server nên không còn mảng items đầy đủ).
    names: [...new Set([...procedure.options].slice(1).map((option) => option.textContent.split(' · ').pop().trim()))]
      .filter((name) => name && name.length <= 48).slice(0, 10)
  })).catch(() => {});
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 2500 }); else setTimeout(run, 600);
}
const pageSize = 12;
let domainsLoaded = false;
let lastMetaDomain = null;
let activeController = null;
let requestSeq = 0;
let searchDebounceTimer = 0;

// Bộ nhớ đệm từng trang (client-side) để chuyển qua lại giữa các trang đã xem tức thì (0 ms)
const pageCache = new Map();
const PAGE_CACHE_TTL = 120000; // 2 phút
const MAX_CACHED_PAGES = 30;
const PAGE_SESSION_PREFIX = 'catalog_page_v3:';

const docSvg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 280" fill="none"><rect width="200" height="280" rx="4" fill="%23faf6f2" stroke="%23dfd1cc"/><path d="M40 35 h120 M40 50 h90 M40 75 h120 M40 90 h120 M40 105 h100 M40 130 h120 M40 145 h120 M40 160 h80 M40 185 h120 M40 200 h110 M40 225 h60" stroke="%23e2d9d5" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="40" r="14" fill="%23b91c1c" fill-opacity="0.15"/><path d="M95 38 l3 3 7-7" stroke="%23b91c1c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function getInitialState() {
  const urlParams = new URLSearchParams(window.location.search);
  let saved = null;
  try {
    saved = JSON.parse(sessionStorage.getItem('catalog_last_state') || 'null');
  } catch {}

  const pageParam = parseInt(urlParams.get('page'), 10);
  const initialPage = !isNaN(pageParam) && pageParam > 0
    ? pageParam
    : (saved && typeof saved.page === 'number' && saved.page > 0 ? saved.page : 1);

  return {
    page: initialPage,
    domain: urlParams.get('domain') ?? saved?.domain ?? '',
    procedure: urlParams.get('procedure') ?? saved?.procedure ?? '',
    query: urlParams.get('q') ?? saved?.query ?? '',
    scrollY: saved?.scrollY ?? 0
  };
}

function syncState(updateHistory = true) {
  const state = {
    page,
    domain: domain.value,
    procedure: procedure.value,
    query: search.value,
    scrollY: window.scrollY
  };
  try {
    sessionStorage.setItem('catalog_last_state', JSON.stringify(state));
  } catch {}

  if (updateHistory) {
    const params = new URLSearchParams();
    if (page > 1) params.set('page', page);
    if (domain.value) params.set('domain', domain.value);
    if (procedure.value) params.set('procedure', procedure.value);
    if (search.value.trim()) params.set('q', search.value.trim());

    const newUrl = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}`;
    window.history.replaceState({ ...state }, '', newUrl);
  }
}

function cacheKeyOf({ page: p, domain: d, procedure: pr, query: q }) {
  return `${p}|${d}|${pr}|${q.trim().toLowerCase()}`;
}

function readCachedPage(key, needMeta) {
  const now = Date.now();
  const mem = pageCache.get(key);
  if (mem && (now - mem.ts) < PAGE_CACHE_TTL && (!needMeta || (mem.data.domains && mem.data.procedure_choices))) {
    return mem.data;
  }
  try {
    const raw = sessionStorage.getItem(PAGE_SESSION_PREFIX + key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.ts && (now - parsed.ts) < PAGE_CACHE_TTL && parsed.data) {
        if (!needMeta || (parsed.data.domains && parsed.data.procedure_choices)) {
          pageCache.set(key, parsed);
          return parsed.data;
        }
      }
    }
  } catch {}
  return null;
}

function writeCachedPage(key, data) {
  const entry = { ts: Date.now(), data };
  if (pageCache.size >= MAX_CACHED_PAGES) {
    const oldest = pageCache.keys().next().value;
    if (oldest !== undefined) pageCache.delete(oldest);
  }
  pageCache.set(key, entry);
  // Lưu trang đầu không lọc vào sessionStorage để lần mở tiếp theo trong tab hiển thị tức thì (0 ms).
  if (key === '1|||') {
    try {
      sessionStorage.setItem(PAGE_SESSION_PREFIX + key, JSON.stringify(entry));
    } catch {}
  }
}

function applyMetadata(data, desiredDomain, desiredProcedure) {
  if (Array.isArray(data.domains) && !domainsLoaded) {
    domain.replaceChildren(new Option('Tất cả lĩnh vực', ''));
    for (const [code, name] of DOMAIN_OPTIONS) domain.add(new Option(name, code));
    domainsLoaded = true;
    if (desiredDomain && DOMAIN_OPTIONS.some(([code]) => code === desiredDomain)) {
      domain.value = desiredDomain;
    } else if (desiredDomain === '') {
      domain.value = '';
    }
  }
  if (Array.isArray(data.procedure_choices)) {
    const targetProc = desiredProcedure !== undefined ? desiredProcedure : procedure.value;
    procedure.replaceChildren(new Option('Tất cả thủ tục', ''));
    const validKeys = new Set();
    for (const [value, label] of data.procedure_choices) {
      validKeys.add(value);
      procedure.add(new Option(label, value));
    }
    procedure.value = validKeys.has(targetProc) ? targetProc : '';
    lastMetaDomain = domain.value;
  }
}

function renderCards(data, shouldScroll = false) {
  const shown = data.items || [];
  const total = data.pagination?.total ?? shown.length;
  const pages = Math.max(1, data.pagination?.total_pages || Math.ceil(total / pageSize) || 1);
  page = Math.min(Math.max(1, data.pagination?.page || page), pages);
  const first = (page - 1) * pageSize;

  const results = byId('catalog-results');
  const fragment = document.createDocumentFragment();

  byId('catalog-count').textContent = total
    ? `Hiển thị ${first + 1}-${first + shown.length} trong ${total} biểu mẫu${domain.value ? ` · ${domain.selectedOptions[0]?.textContent || domainLabels[domain.value]}` : ' · Tất cả lĩnh vực'}`
    : 'Không có biểu mẫu phù hợp với bộ lọc';
  byId('catalog-empty').hidden = total > 0;
  byId('catalog-reset').hidden = !search.value && !domain.value && !procedure.value;
  byId('catalog-pagination').hidden = pages < 2;
  byId('catalog-prev').disabled = page <= 1;
  byId('catalog-next').disabled = page >= pages;
  byId('catalog-page').textContent = `Trang ${page} / ${pages}`;

  syncState(true);

  if (shouldScroll) {
    byId('results-title').scrollIntoView({ block: 'start' });
  }

  shown.forEach((item, index) => {
    const card = document.createElement('article'); card.className = 'template-card';
    const preview = document.createElement('div'); preview.className = 'document-thumbnail';
    const image = document.createElement('img');
    const primarySrc = item.thumb || item.preview || docSvg;
    image.src = primarySrc;
    image.alt = item.name;
    image.decoding = 'async';
    if (index < 3) {
      image.loading = 'eager';
      image.fetchPriority = 'high';
    } else {
      image.loading = 'lazy';
    }
    if (item.thumb && item.preview && item.thumb !== item.preview) {
      image.addEventListener('error', () => {
        if (image.dataset.fallbackDone) return;
        image.dataset.fallbackDone = '1';
        image.src = item.preview;
      });
    } else if (primarySrc !== docSvg) {
      image.addEventListener('error', () => {
        if (image.dataset.fallbackDone) return;
        image.dataset.fallbackDone = '1';
        image.src = docSvg;
      });
    }
    const format = document.createElement('span'); format.className = 'file-format';
    format.textContent = item.is_custom_form ? (item.format || 'Mẫu tham khảo') : `PDF · ${item.page_count} trang`;
    preview.append(image, format);

    const content = document.createElement('div'); content.className = 'card-content';
    const title = document.createElement('h3'); title.textContent = item.name; title.title = item.name;
    const meta = document.createElement('p'); meta.className = 'card-meta';
    meta.textContent = [domainLabels[item.domain] || 'Biểu mẫu', procedureText(proceduresOf(item)[0], item.name)].filter(Boolean).join(' · ');
    const description = document.createElement('p'); description.className = 'card-description'; description.textContent = item.description;
    description.hidden = repeatsName(item.description, item.name);
    const bottom = document.createElement('div'); bottom.className = 'card-bottom';
    const actions = document.createElement('div'); actions.className = 'card-actions';

    // Link "Xem mẫu" mang theo tham số trang và bộ lọc để khi quay lại vẫn giữ đúng vị trí
    const link = document.createElement('a'); link.className = 'view-button';
    const linkParams = new URLSearchParams();
    linkParams.set('template', item.id);
    if (page > 1) linkParams.set('from_page', page);
    if (domain.value) linkParams.set('domain', domain.value);
    if (procedure.value) linkParams.set('procedure', procedure.value);
    if (search.value.trim()) linkParams.set('q', search.value.trim());

    link.href = `/document-viewer?${linkParams.toString()}`;
    link.textContent = 'Xem mẫu';
    link.setAttribute('aria-label', `Xem mẫu: ${item.name}`);
    link.addEventListener('click', () => { syncState(true); });

    const dlBtn = document.createElement('button');
    dlBtn.type = 'button';
    dlBtn.className = 'card-download-btn';
    dlBtn.setAttribute('aria-label', `Tải PDF mẫu: ${item.name}`);
    dlBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span>Tải PDF</span>';
    dlBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      dlBtn.disabled = true;
      const oldHtml = dlBtn.innerHTML;
      dlBtn.textContent = 'Đang tải…';
      try {
        if (item.is_custom_form && item.pdf) {
          const res = await fetch(item.pdf);
          if (!res.ok) throw new Error('Chưa thể tải file biểu mẫu.');
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${item.name.replace(/[^\w\s\u00C0-\u024F\u1EA0-\u1EF9-]/gi, '').trim().replace(/\s+/g, '_') || 'mau-don'}.pdf`;
          a.click();
          URL.revokeObjectURL(url);
        } else {
          await downloadReferencePdf(item);
        }
        motion().then(({ sparkAt }) => sparkAt(dlBtn)).catch(() => {});
      } catch (err) {
        // report-ui.js nạp lười (develop) nên chỉ import lúc cần báo lỗi.
        import('/report-ui.js').then(({ showToast }) => showToast(err.message || 'Không thể tải tệp PDF.', { tone: 'error' })).catch(() => alert(err.message || 'Không thể tải tệp PDF.'));
      } finally {
        dlBtn.disabled = false;
        dlBtn.innerHTML = oldHtml;
      }
    });

    actions.append(link, dlBtn);
    bottom.append(actions);
    content.append(title, meta, description, bottom);
    card.append(preview, content);
    fragment.append(card);
  });

  results.replaceChildren(fragment);
  enhanceWhenIdle();
}

async function fetchPage({ forceRefresh = false, shouldScroll = false, initialDomain, initialProcedure, initialScrollY = 0 } = {}) {
  const targetDomain = initialDomain !== undefined ? initialDomain : domain.value;
  const targetProcedure = initialProcedure !== undefined ? initialProcedure : procedure.value;
  const targetQuery = search.value;
  const needMeta = !domainsLoaded || lastMetaDomain !== targetDomain || forceRefresh;
  const cacheKey = cacheKeyOf({ page, domain: targetDomain, procedure: targetProcedure, query: targetQuery });

  if (forceRefresh) {
    pageCache.clear();
    try { sessionStorage.removeItem(PAGE_SESSION_PREFIX + '1|||'); } catch {}
  }

  if (!forceRefresh) {
    const cached = readCachedPage(cacheKey, needMeta);
    if (cached) {
      applyMetadata(cached, targetDomain, targetProcedure);
      byId('catalog-loading').hidden = true;
      byId('catalog-status').hidden = true;
      byId('catalog-retry').hidden = true;
      search.disabled = false; domain.disabled = false; procedure.disabled = false;
      renderCards(cached, shouldScroll);
      if (initialScrollY > 0) {
        requestAnimationFrame(() => window.scrollTo({ top: initialScrollY, behavior: 'instant' }));
      }
      return;
    }
  }

  activeController?.abort();
  const controller = new AbortController();
  activeController = controller;
  const seq = ++requestSeq;

  byId('catalog-retry').hidden = true;
  byId('catalog-status').hidden = true;
  if (!byId('catalog-results').children.length) {
    byId('catalog-loading').hidden = false;
    byId('catalog-count').textContent = 'Đang tải danh sách…';
    byId('catalog-pagination').hidden = true;
  }

  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
    include_meta: needMeta ? '1' : '0'
  });
  if (targetDomain) params.set('domain', targetDomain);
  if (targetProcedure) params.set('procedure', targetProcedure);
  if (targetQuery.trim()) params.set('q', targetQuery.trim());
  if (forceRefresh) params.set('refresh', '1');

  try {
    const response = await fetch(`/api/reference-catalog/page?${params.toString()}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) throw new Error('REFERENCE_CATALOG_UNAVAILABLE');
    const envelope = await response.json();
    const data = envelope?.data;
    if (!data || !Array.isArray(data.items)) throw new Error('REFERENCE_CATALOG_INVALID');
    if (seq !== requestSeq) return;

    writeCachedPage(cacheKey, data);
    applyMetadata(data, targetDomain, targetProcedure);
    renderCards(data, shouldScroll);

    if (initialScrollY > 0) {
      requestAnimationFrame(() => window.scrollTo({ top: initialScrollY, behavior: 'instant' }));
    }
    search.disabled = false; domain.disabled = false; procedure.disabled = false;
  } catch (err) {
    if (err?.name === 'AbortError' || seq !== requestSeq) return;
    console.error('Catalog load error:', err);
    byId('catalog-status').textContent = 'Chưa tải được thư viện mẫu. Kiểm tra kết nối và thử lại.';
    byId('catalog-status').hidden = false;
    byId('catalog-retry').hidden = false;
    byId('catalog-count').textContent = 'Danh sách tạm thời chưa sẵn sàng';
  } finally {
    if (seq === requestSeq) {
      byId('catalog-loading').hidden = true;
    }
  }
}

async function load(forceRefresh = false) {
  const initialState = getInitialState();
  page = initialState.page;
  search.value = initialState.query;
  await fetchPage({
    forceRefresh,
    shouldScroll: false,
    initialDomain: initialState.domain,
    initialProcedure: initialState.procedure,
    initialScrollY: initialState.scrollY
  });
}

search.addEventListener('input', () => {
  window.clearTimeout(searchDebounceTimer);
  searchDebounceTimer = window.setTimeout(() => {
    page = 1;
    void fetchPage({ shouldScroll: false });
  }, 220);
});

domain.addEventListener('change', () => {
  page = 1;
  procedure.value = '';
  void fetchPage({ shouldScroll: false, initialProcedure: '' });
});

procedure.addEventListener('change', () => {
  page = 1;
  void fetchPage({ shouldScroll: false });
});

byId('catalog-reset').addEventListener('click', () => {
  window.clearTimeout(searchDebounceTimer);
  search.value = '';
  domain.value = '';
  procedure.value = '';
  page = 1;
  void fetchPage({ shouldScroll: false, initialDomain: '', initialProcedure: '' });
});

byId('catalog-prev').addEventListener('click', () => {
  if (page <= 1) return;
  page -= 1;
  void fetchPage({ shouldScroll: true });
});

byId('catalog-next').addEventListener('click', () => {
  page += 1;
  void fetchPage({ shouldScroll: true });
});

byId('catalog-retry').addEventListener('click', () => void load(true));

window.addEventListener('popstate', () => {
  const state = getInitialState();
  page = state.page;
  search.value = state.query;
  domain.value = state.domain;
  void fetchPage({ shouldScroll: false, initialDomain: state.domain, initialProcedure: state.procedure });
});

await load();
