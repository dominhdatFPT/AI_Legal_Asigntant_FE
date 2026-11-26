export const domainLabels = {
  land: 'Đất đai & Bất động sản', business: 'Doanh nghiệp & Hộ kinh doanh',
  cooperative: 'Hợp tác xã', social_insurance: 'Bảo hiểm xã hội'
};
export const statusLabels = { source: 'Bản nguồn · Chỉ xem', needs_review: 'Cần rà soát nội dung', specific_case: 'Mẫu cho tình huống riêng' };

const FALLBACK_CODES = {
  'coop-branch-registration': 'HTX-001',
  'vat-declaration': 'DN-012',
  'household-certificate-reissue': 'HKD-003',
  'social-insurance-authorization': 'BHXH-001',
  'land-allocation-rental': 'DD-013',
  'land-dispute-mediation': 'DD-014',
  'land-survey': 'DD-015',
  'agricultural-land-term-confirmation': 'DD-016',
  'land-allocation-method-change': 'DD-017',
  'topsoil-plan': 'DD-022',
};

export const procedureCode = (group) => group.code || group.procedure_code || FALLBACK_CODES[group.key] || FALLBACK_CODES[group.procedure] || '';

export const groupLabel = (group) => {
  const code = procedureCode(group);
  const name = (group?.name || '').trim();
  if (!code) return name;
  if (!name || name === code) return code;
  return `${code} · ${name}`;
};

export const proceduresOf = (item) => item.procedures || [{ key: item.procedure, code: item.procedure_code ?? FALLBACK_CODES[item.procedure] ?? item.procedure, name: item.procedure_name }];
export const procedureLabel = (item) => groupLabel(proceduresOf(item)[0]);

// Nhiều mẫu có mô tả / tên thủ tục chỉ lặp lại tên mẫu: so khớp bỏ dấu câu, hoa thường để không in trùng.
const plainText = (text) => String(text || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const repeatsName = (text, name) => !plainText(text) || plainText(text).includes(plainText(name));
// Thủ tục trùng tên mẫu thì chỉ hiện mã thủ tục.
export const procedureText = (group, name) => (repeatsName(group?.name, name) ? procedureCode(group) : groupLabel(group));

export function procedureChoices(items) {
  const choices = new Map();
  for (const item of items) {
    for (const group of proceduresOf(item)) {
      choices.set(group.key, groupLabel(group));
    }
  }
  const sortedEntries = Array.from(choices.entries()).sort((a, b) => a[1].localeCompare(b[1], 'vi'));
  return new Map(sortedEntries);
}

export function normalizeSearch(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();
}

const searchIndexCache = new WeakMap();
function getItemSearchText(item) {
  let cached = searchIndexCache.get(item);
  if (cached === undefined) {
    cached = normalizeSearch(`${item.name} ${item.description || ''} ${item.source_filename || ''} ${domainLabels[item.domain] || ''} ${proceduresOf(item).map(groupLabel).join(' ')}`);
    searchIndexCache.set(item, cached);
  }
  return cached;
}

export function filterReferences(items, { query = '', domain = '', procedure = '', status = '' } = {}) {
  const words = normalizeSearch(query).split(/\s+/).filter(Boolean);
  return items.filter((item) => (!domain || item.domain === domain)
    && (!procedure || proceduresOf(item).some((p) => p.key === procedure || p.code === procedure))
    && (!status || item.content_status === status)
    && (!words.length || words.every((word) => getItemSearchText(item).includes(word))));
}

// Public, unfilled source PDFs, cached in process RAM only (keep sessionStorage clean & lightweight).
let memoryCatalog = null;
let memoryCatalogTime = 0;
let inFlightCatalog = null;
const CLIENT_CATALOG_TTL = 300000; // 5 minutes

const CATALOG_CACHE_KEY = 'reference_catalog_cache_v2';

export function invalidateReferenceCatalogCache() {
  memoryCatalog = null;
  memoryCatalogTime = 0;
  inFlightCatalog = null;
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.removeItem('reference_catalog_cache');
      sessionStorage.removeItem(CATALOG_CACHE_KEY);
    } catch {}
  }
}

export async function loadReferenceCatalog(fetcher = fetch, forceRefresh = false) {
  const isDefaultFetcher = fetcher === fetch;
  const now = Date.now();
  if (isDefaultFetcher && !forceRefresh && memoryCatalog && (now - memoryCatalogTime) < CLIENT_CATALOG_TTL) {
    return memoryCatalog;
  }

  if (isDefaultFetcher && !forceRefresh && inFlightCatalog) {
    return inFlightCatalog;
  }

  const runFetch = async () => {
    const url = forceRefresh ? '/api/reference-catalog?refresh=1' : '/api/reference-catalog';
    const response = await fetcher(url, { cache: 'no-cache' });
    if (!response.ok) throw new Error('REFERENCE_CATALOG_UNAVAILABLE');
    const envelope = await response.json();
    const payload = envelope.data || envelope;
    if (!payload.read_only || !Array.isArray(payload.items) || payload.items.some((item) =>
      typeof item.id !== 'string' || typeof item.name !== 'string' || typeof item.text !== 'string'
      || (item.procedure && (typeof item.procedure !== 'string' || typeof item.procedure_name !== 'string' || !item.procedure_name.trim()))
      || item.view_only !== true || item.can_fill !== false || !statusLabels[item.content_status]
      || !Array.isArray(item.procedures) || !item.procedures.length
      || !Array.isArray(item.pages) || !item.pages.length || item.pages.length !== item.page_count
      || !Array.isArray(item.page_dimensions) || item.page_dimensions.length !== item.pages.length
      || item.page_dimensions.some((size) => !Number.isFinite(size.width) || size.width <= 0 || !Number.isFinite(size.height) || size.height <= 0)
      || item.pages.some((page, index) => !/^\/reference-templates\/[a-z0-9-]+\.png$/.test(page)
        && (!/^\/api\/reference-assets\/[0-9a-f-]{36}-page-[1-9][0-9]{0,2}\.png$/.test(page)
          || page !== `/api/reference-assets/${item.id}-page-${index + 1}.png`)))) {
      throw new Error('REFERENCE_CATALOG_INVALID');
    }
    if (isDefaultFetcher) {
      memoryCatalog = payload;
      memoryCatalogTime = Date.now();
    }
    return payload;
  };

  if (isDefaultFetcher && !forceRefresh) {
    inFlightCatalog = runFetch().finally(() => { inFlightCatalog = null; });
    return inFlightCatalog;
  }
  return runFetch();
}

export async function loadReferences(fetcher = fetch, forceRefresh = false) { 
  return (await loadReferenceCatalog(fetcher, forceRefresh)).items; 
}

export function getPdfUrl(item) {
  if (item?.pdf && typeof item.pdf === 'string') return item.pdf;
  if (item?.pdf_url && typeof item.pdf_url === 'string') return item.pdf_url;
  if (Array.isArray(item?.pages) && item.pages.length > 0) {
    const firstPage = item.pages[0];
    const refMatch = String(firstPage).match(/^(\/reference-templates\/)([a-f0-9]+)-page-/i);
    if (refMatch) return `${refMatch[1]}${refMatch[2]}.pdf`;
    const assetMatch = String(firstPage).match(/^(\/api\/reference-assets\/)([a-z0-9-]+?)-page-/i);
    if (assetMatch) return `${assetMatch[1]}${assetMatch[2]}.pdf`;
  }
  if (item?.id) {
    return `/api/reference-assets/${item.id}.pdf`;
  }
  return null;
}

export function sanitizeFileName(name) {
  return String(name || 'bieu-mau')
    .replace(/[/\\?%*:|"<>]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function downloadReferencePdf(item) {
  const url = getPdfUrl(item);
  if (!url) {
    throw new Error('Không tìm thấy tệp PDF của biểu mẫu.');
  }
  const cleanName = sanitizeFileName(item.name || 'bieu-mau-tham-khao');
  const filename = cleanName.toLowerCase().endsWith('.pdf') ? cleanName : `${cleanName}.pdf`;

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Máy chủ trả về mã lỗi ${response.status}`);
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
  } catch (err) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
}
