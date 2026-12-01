import { loadReferenceCatalog, domainLabels, proceduresOf, procedureCode, procedureText, repeatsName, downloadReferencePdf } from './reference-catalog.mjs';
import { fetchCurrentUser, fetchProcedures } from '/auth-api.js';
const byId = (id) => document.getElementById(id);

const getCachedRole = () => {
  try {
    return JSON.parse(sessionStorage.getItem('ai_legal_user') || 'null')?.role || null;
  } catch {
    return null;
  }
};

const isAdminViewerSource = (from) =>
  from === 'land-form-templates' || from === 'landforms' || from === 'land-forms' || from === 'businessforms' || from === 'business-form-templates';

const TEMPLATE_NAME_FALLBACK_CODES = [
  { pattern: /01\/gtgt|thue gia tri gia tang/i, code: 'DN-012' },
  { pattern: /phuong an.*tang dat mat/i, code: 'DD-022' },
  { pattern: /nghiem thu cong viec xay dung/i, code: 'DD-020' },
  { pattern: /37\.\s*mau don giay phep sua chua/i, code: 'DD-021' },
  { pattern: /sua chua, cai tao cong trinh nha o rieng le/i, code: 'DD-019' },
  { pattern: /xay dung moi doi voi nha o rieng le/i, code: 'DD-018' },
  { pattern: /chuyen hinh thuc giao dat/i, code: 'DD-017' },
  { pattern: /xac nhan lai thoi han su dung dat nong nghiep/i, code: 'DD-016' },
  { pattern: /do dac dia chinh/i, code: 'DD-015' },
  { pattern: /hoa giai tranh chap dat dai/i, code: 'DD-014' },
  { pattern: /giao dat, cho thue dat/i, code: 'DD-013' },
  { pattern: /13-hsb|bao hiem xa hoi/i, code: 'BHXH-001' },
  { pattern: /hop tac xa/i, code: 'HTX-001' },
];

const normalizeAscii = (value) =>
  String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();

const resolveProcedureCode = (item, classifications = []) => {
  const raw = procedureCode(proceduresOf(item)[0]) || item?.procedure_code || item?.code || '';
  const cleaned = String(raw).replace(/^mẫu\s*(số)?\s*/i, '').trim();
  if (/^(DD|HKD|DN|HTX|BHXH)-\d{3}$/i.test(cleaned)) {
    return cleaned.toUpperCase();
  }
  const procRef = item?.procedure_id || item?.procedure;
  if (procRef) {
    const matched = classifications.find(
      (c) => c.procedure_id === procRef || c.key === procRef || c.code === procRef
    );
    if (matched?.code && /^(DD|HKD|DN|HTX|BHXH)-\d{3}$/i.test(matched.code)) {
      return matched.code.toUpperCase();
    }
  }
  const normalizedName = normalizeAscii(`${item?.name || ''} ${item?.procedure_name || ''} ${cleaned}`);
  for (const entry of TEMPLATE_NAME_FALLBACK_CODES) {
    if (entry.pattern.test(normalizedName)) {
      return entry.code;
    }
  }
  return cleaned;
};

let backLinkBound = false;
// Thiết lập nút Quay lại kho mẫu: giữ đúng trang và bộ lọc trước đó (hoặc quay về trang quản trị nếu đi từ trang quản trị)
const setupBackLink = (domain = '', forceAdmin = false) => {
  const backLink = document.querySelector('.back-link');
  if (!backLink) return;

  const urlParams = new URLSearchParams(window.location.search);
  const from = urlParams.get('from');
  const isAdmin = forceAdmin || isAdminViewerSource(from);

  if (isAdmin) {
    backLink.href = (from === 'businessforms' || from === 'business-form-templates' || domain === 'business')
      ? '/business-form-templates'
      : '/land-form-templates';
  } else {
    const fromPage = urlParams.get('from_page');
    const fromDomain = urlParams.get('domain');
    const fromProcedure = urlParams.get('procedure');
    const fromQuery = urlParams.get('q');

    const backParams = new URLSearchParams();
    if (fromPage && parseInt(fromPage, 10) > 1) backParams.set('page', fromPage);
    if (fromDomain) backParams.set('domain', fromDomain);
    if (fromProcedure) backParams.set('procedure', fromProcedure);
    if (fromQuery) backParams.set('q', fromQuery);

    backLink.href = `/document-storages${backParams.toString() ? '?' + backParams.toString() : ''}`;
  }

  if (!backLinkBound) {
    backLinkBound = true;
    backLink.addEventListener('click', (e) => {
      // Khi xem từ trang quản lý mẫu (landforms / businessforms), quay lại thẳng danh sách tương ứng
      if (isAdmin) {
        e.preventDefault();
        window.location.href = backLink.href;
        return;
      }
      // Nếu là người dân xem từ kho mẫu chung:
      if (
        window.history.length > 1 &&
        document.referrer &&
        document.referrer.includes('/document-storages')
      ) {
        e.preventDefault();
        window.history.back();
      }
    });
  }
};

setupBackLink();

try {
  const id = new URLSearchParams(location.search).get('template');
  // "Báo lỗi biểu mẫu" gắn đúng mẫu đang xem (report-ui.js đọc data-report-target-id).
  const reportButton = byId('reader-report-btn');
  if (reportButton && id) reportButton.dataset.reportTargetId = id;

  // Chỉ tải đúng 1 biểu mẫu theo ?template=<id> qua /api/reference-catalog/item/:id (~1.5 KB)
  // thay vì kéo toàn bộ danh mục 30+ mẫu (~285 KB) + form-template-service.
  let item = null;
  let classifications = [];
  if (id) {
    const singleRes = await fetch(`/api/reference-catalog/item/${encodeURIComponent(id)}`, {
      headers: { Accept: 'application/json' }
    }).catch(() => null);
    if (singleRes?.ok) {
      const envelope = await singleRes.json().catch(() => null);
      item = envelope?.data?.item || null;
      classifications = Array.isArray(envelope?.data?.classifications) ? envelope.data.classifications : [];
    } else if (singleRes?.status === 404) {
      throw new Error('NOT_FOUND');
    }
  }

  if (!item) {
    const catalog = await loadReferenceCatalog().catch(() => ({ items: [], classifications: [] }));
    const items = catalog.items || [];
    classifications = catalog.classifications || [];
    item = id ? items.find((entry) => entry.id === id) : items[0];
    if (!item && id) {
      const { formTemplates } = await import('/form-template-service.js');
      const customTemplate = await formTemplates.getPublished(id).catch(() => null);
      if (customTemplate) {
        const t = customTemplate;
        const domainCode = t.domain === 'dat_dai' ? 'land' : 'business';
        const formCode = (t.content?.code || t.code || '').trim();
        const formCodeLabel = formCode ? (formCode.toLowerCase().startsWith('mẫu') ? formCode : `Mẫu số ${formCode}`) : '';
        const matchedClassification = classifications.find((c) =>
          t.procedure_id && (c.procedure_id === t.procedure_id || c.key === t.procedure_id || c.code === t.procedure_id)
        );
        const procKey = matchedClassification ? matchedClassification.key : (t.procedure_id || 'general');
        const procCode = matchedClassification ? (matchedClassification.code || formCodeLabel) : formCodeLabel;
        const procName = matchedClassification ? matchedClassification.name : (formCodeLabel || 'Mẫu đơn dùng chung');
        const catalogPdfItem = items.find((it) =>
          (procCode && (it.procedure_code === procCode || (it.procedures || []).some((p) => p.code === procCode))) ||
          (procKey && (it.procedure === procKey || (it.procedures || []).some((p) => p.key === procKey))) ||
          (t.procedure_id && (it.procedure === t.procedure_id || (it.procedures || []).some((p) => p.key === t.procedure_id || p.procedure_id === t.procedure_id)))
        );
        item = (catalogPdfItem && catalogPdfItem.pages && catalogPdfItem.pages.length > 0)
          ? catalogPdfItem
          : {
            id: t.id, name: t.name,
            description: t.content?.description || 'Biểu mẫu do quản trị viên ban hành, dùng để tham khảo và đối chiếu.',
            domain: domainCode, procedure: procKey, procedure_code: procCode, procedure_name: procName,
            procedures: [{ key: procKey, code: procCode, name: procName }],
            page_count: 1, format: 'PDF', pdf: `/api/procedures/form-templates/${t.id}/reference-pdf`,
            pages: [], page_dimensions: [], is_custom_form: true
          };
      }
    }
  }

  if (!item) throw new Error('NOT_FOUND');

  document.title = `${item.name} | Biểu mẫu thủ tục`;
  byId('viewer-title').textContent = item.name;
  byId('viewer-description').textContent = item.description;
  byId('viewer-description').hidden = repeatsName(item.description, item.name);
  byId('viewer-domain').textContent = domainLabels[item.domain] || 'Biểu mẫu';
  byId('viewer-procedure').textContent = proceduresOf(item).map((group) => procedureText(group, item.name)).join('\n');
  // Trang Tạo hồ sơ tự mở form theo ?procedure=<mã>&templateId=<id>; mẫu gắn nhiều thủ tục thì lấy thủ tục đầu.
  const code = resolveProcedureCode(item, classifications);
  const createBtn = byId("viewer-create");
  const fromParam = new URLSearchParams(window.location.search).get('from');
  const applyViewerRole = (role) => {
    const isAdminSource = isAdminViewerSource(fromParam);
    setupBackLink(item.domain, isAdminSource);
    if (createBtn) {
      if (!code && !item.id) {
        createBtn.hidden = true;
        createBtn.removeAttribute('href');
      } else {
        const targetParams = new URLSearchParams();
        if (code) targetParams.set('procedure', code);
        if (item.id) targetParams.set('templateId', item.id);
        if (item.name) targetParams.set('templateName', item.name);
        createBtn.href = `/application-submission?${targetParams.toString()}`;
        createBtn.hidden = false;
        // Nạp sẵn danh mục thủ tục vào cache 5 phút để trang Tạo hồ sơ không phải chờ bước này.
        if (!createBtn.dataset.warmed) {
          createBtn.dataset.warmed = 'true';
          const warm = () => ['land', 'business'].forEach((domain) => fetchProcedures(domain).catch(() => {}));
          if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 2000 }); else setTimeout(warm, 300);
        }
      }
    }
    if (role === 'admin' && isAdminSource) {
      const targetPath = item.domain === 'business' ? 'ho-so-ho-kinh-doanh' : 'ho-so-dat-dai';
      const navLinks = document.querySelector('header.unav .unav-links');
      if (navLinks?.dataset.roleNav === 'admin') {
        navLinks.querySelectorAll('.unav-link').forEach((link) => {
          const active = link.dataset.path === targetPath;
          link.classList.toggle('is-active', active);
          if (active) link.setAttribute('aria-current', 'page');
          else link.removeAttribute('aria-current');
        });
      }
    }
  };
  applyViewerRole(getCachedRole());
  fetchCurrentUser().then((user) => applyViewerRole(user?.role || null)).catch(() => {});
  byId("viewer-page-count").textContent = item.is_custom_form ? "Biểu mẫu PDF" : `PDF · ${item.page_count} trang`;
  byId("reader-total").textContent = item.is_custom_form ? "Bản PDF tham khảo" : `${item.page_count} trang · Chỉ xem`;

  const onDownload = async (btn) => {
    if (!btn) return;
    const originalText = btn.innerHTML;
    btn.disabled = true;
    try {
      if (item.is_custom_form && item.pdf) {
        const res = await fetch(item.pdf);
        if (!res.ok) throw new Error('Không thể tải file PDF.');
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
    } catch (error) {
      import('/report-ui.js').then(({ showToast }) => showToast(error.message || 'Không thể tải tệp PDF biểu mẫu.', { tone: 'error' })).catch(() => alert(error.message || 'Không thể tải tệp PDF biểu mẫu.'));
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalText;
    }
  };

  const dlBtn = byId('viewer-download-btn');
  dlBtn?.addEventListener('click', () => onDownload(dlBtn));

  if (item.is_custom_form) {
    const pagesContainer = byId('viewer-pages');
    pagesContainer.replaceChildren();

    const iframe = document.createElement('iframe');
    iframe.src = item.pdf;
    iframe.title = item.name;
    iframe.style.width = '100%';
    iframe.style.height = '850px';
    iframe.style.border = '1px solid #dfd1cc';
    iframe.style.borderRadius = '6px';
    iframe.style.background = '#faf6f2';
    pagesContainer.append(iframe);
  } else {
    const pagesContainer = byId('viewer-pages');
    const fragment = document.createDocumentFragment();
    const deferredImages = [];
    item.pages.forEach((page, index) => {
      const figure = document.createElement('figure');
      const caption = document.createElement('figcaption');
      caption.textContent = `Trang ${index + 1} / ${item.page_count}`;
      const image = document.createElement('img');
      image.alt = `${item.name}, trang ${index + 1}.`;
      image.width = item.page_dimensions[index].width;
      image.height = item.page_dimensions[index].height;
      image.decoding = 'async';
      if (index === 0) {
        image.src = page;
        image.loading = 'eager';
        image.fetchPriority = 'high';
      } else {
        // Trang 2..N chỉ tải ảnh scan gốc khi người dùng cuộn tới gần (IntersectionObserver lazy load).
        image.dataset.src = page;
        image.loading = 'lazy';
        deferredImages.push(image);
      }
      image.addEventListener('error', () => {
        byId('viewer-status').hidden = false;
        byId('viewer-status').textContent = 'Một trang tài liệu chưa tải được. Hãy tải lại trang để xem đầy đủ.';
      });
      figure.append(caption, image);
      fragment.append(figure);
    });
    pagesContainer.append(fragment);

    if (deferredImages.length) {
      if ('IntersectionObserver' in window) {
        const pageObserver = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const img = entry.target;
            if (img.dataset.src) {
              img.src = img.dataset.src;
              delete img.dataset.src;
            }
            pageObserver.unobserve(img);
          });
        }, { rootMargin: '450px 0px' });
        deferredImages.forEach((img) => pageObserver.observe(img));
      } else {
        deferredImages.forEach((img) => {
          img.src = img.dataset.src;
          delete img.dataset.src;
        });
      }
    }
  }

  byId('viewer').hidden = false;
  byId('viewer-status').hidden = true;
} catch (error) {
  byId('viewer-status').textContent = error.message === 'NOT_FOUND'
    ? 'Không tìm thấy mẫu này. Quay lại kho để chọn mẫu hiện có.'
    : 'Chưa tải được tài liệu. Kiểm tra kết nối rồi tải lại trang.';
}
