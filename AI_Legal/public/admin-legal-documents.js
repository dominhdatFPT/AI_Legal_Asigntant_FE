import { protectPage } from '/auth-api.js';
import { PAGE_SIZE, renderPager } from '/admin-pager.js';
import * as corpus from '/legal-corpus-api.js';
import * as view from '/legal-diff-view.js';

const admin = await protectPage(['admin']);
const $ = (id) => document.getElementById(`legal-${id}`);
const types = { luat: 'Luật', nghi_dinh: 'Nghị định', thong_tu: 'Thông tư', quyet_dinh: 'Quyết định', khac: 'Khác' };
const statusNames = { active: 'Đang tra cứu', superseded: 'Đã thay thế', draft: 'Bản nháp',
  pending: 'Chờ duyệt', processing: 'Đang xử lý', failed: 'Xử lý lỗi', done: 'Đã xử lý' };
const legalStatusNames = {
  unverified: 'Chưa xác minh', effective: 'Đang có hiệu lực', pending_effect: 'Chưa có hiệu lực',
  partially_expired: 'Hết hiệu lực một phần', expired: 'Hết hiệu lực', repealed: 'Bị bãi bỏ', draft: 'Bản nháp',
};
const relationTypeNames = {
  amends: 'Sửa đổi, bổ sung', replaces: 'Thay thế', repeals: 'Bãi bỏ', guides: 'Hướng dẫn', consolidates: 'Hợp nhất',
};
const relationStatusNames = { draft: 'Nháp', published: 'Đã công bố', amended_record: 'Đã đính chính' };
const scheduleStatusNames = {
  pending: 'Chờ kích hoạt', active: 'Đã kích hoạt', conflict: 'Xung đột lịch', cancelled: 'Đã hủy', rolled_back: 'Đã thu hồi',
};
const vbhnKindNames = { official_vbhn: 'VBHN chính thức', system_merged: 'Hợp nhất hệ thống' };
const revisionNames = { published: 'Đang dùng', archived: 'Đã lưu trữ', draft: 'Nháp', indexing: 'Đang xử lý',
  ready: 'Sẵn sàng', failed: 'Lỗi' };
const actions = { create_draft: 'Tạo bản nháp', approve_requested: 'Yêu cầu duyệt', approve_done: 'Duyệt thành công',
  approve_failed: 'Duyệt lỗi', replace_requested: 'Yêu cầu cập nhật', replace_done: 'Cập nhật thành công',
  replace_failed: 'Cập nhật lỗi', indexing_recovered: 'Thu hồi lần xử lý', delete_draft: 'Xóa bản nháp',
  restore_requested: 'Yêu cầu khôi phục', restore_failed: 'Khôi phục lỗi',
  revision_restored: 'Khôi phục phiên bản', metadata_updated: 'Sửa thông tin',
  validity_updated: 'Cập nhật hiệu lực', temporal_sync: 'Đồng bộ hiệu lực',
  relation_created: 'Tạo quan hệ văn bản', relation_amended: 'Đính chính quan hệ',
  schedule_created: 'Đặt lịch kích hoạt', schedule_activated: 'Kích hoạt theo lịch',
  schedule_cancelled: 'Hủy lịch kích hoạt', schedule_conflict: 'Xung đột lịch kích hoạt',
  vbhn_registered: 'Đăng ký VBHN', document_deleted: 'Xóa văn bản' };
// Theo dõi một lần duyệt/cập nhật/khôi phục: hỏi trạng thái mỗi POLL_MS, tối đa POLL_LIMIT_MS rồi để bảng tự cập nhật tiếp.
const POLL_MS = 3000;
const POLL_LIMIT_MS = 10 * 60 * 1000;
const LIST_REFRESH_MS = 5000;
const state = { page: 1, tab: 'documents', logs: false, seq: 0, busy: false, session: 0, source: null, plan: null,
  targets: [], allDocs: [], pending: null, approvalKey: null, diff: { filter: '', page: 1 }, history: null, meta: null };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEV_ACTOR_ID = '00000000-0000-0000-0000-000000000001';
const actorCache = new Map();
let adminDirectoryPromise = null;

function rememberUser(user) {
  if (!user?.id) return;
  const baseName = user.full_name || user.username || user.email || 'Quản trị viên';
  actorCache.set(String(user.id).toLowerCase(), {
    name: user.deleted_at ? `${baseName} (đã xóa)` : baseName,
    detail: user.email || user.username || String(user.id),
  });
}

if (admin) rememberUser(admin);

async function ensureAdminDirectory() {
  if (!adminDirectoryPromise) {
    adminDirectoryPromise = corpus.listAdminUsers()
      .then((data) => {
        for (const u of data?.items || []) rememberUser(u);
      })
      .catch(() => { adminDirectoryPromise = null; });
  }
  await adminDirectoryPromise;
}

async function resolveActorNames(ids) {
  const uniqueUuids = [...new Set(
    ids.map((id) => (typeof id === 'string' ? id.trim().toLowerCase() : ''))
      .filter((id) => UUID_RE.test(id) && !actorCache.has(id)),
  )];
  if (!uniqueUuids.length) return;
  await ensureAdminDirectory();
  const missing = uniqueUuids.filter((id) => !actorCache.has(id) && id !== DEV_ACTOR_ID);
  if (!missing.length) return;
  await Promise.allSettled(missing.map(async (id) => {
    try {
      const user = await corpus.getUser(id);
      if (user?.id) rememberUser(user);
      else actorCache.set(id, null);
    } catch {
      actorCache.set(id, null);
    }
  }));
}

function actorCell(actorId, actorRole = null) {
  const cell = node('td', null, 'legal-col-actor');
  const raw = typeof actorId === 'string' ? actorId.trim() : '';
  if (!raw) {
    cell.textContent = '—';
    return cell;
  }
  if (/^(worker|startup|system):/i.test(raw)) {
    cell.textContent = 'Hệ thống (tự động)';
    cell.title = raw;
    return cell;
  }
  const key = raw.toLowerCase();
  const cached = actorCache.get(key);
  if (cached) {
    cell.textContent = cached.name;
    cell.title = `${cached.name} · ${cached.detail}`;
    return cell;
  }
  if (key === DEV_ACTOR_ID) {
    cell.textContent = 'Quản trị viên (thử nghiệm)';
    cell.title = `Tài khoản thử nghiệm dev (${raw})`;
    return cell;
  }
  if (UUID_RE.test(raw)) {
    cell.textContent = actorRole === 'admin' ? 'Quản trị viên' : 'Người dùng';
    cell.append(node('small', `#${raw.slice(0, 8)}`));
    cell.title = raw;
    return cell;
  }
  cell.textContent = raw;
  return cell;
}
const date = (value) => value ? value.split('-').reverse().join('/') : '—';
const dateTime = (value) => value ? new Date(value).toLocaleString('vi-VN') : '—';
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());

function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function button(text, onClick, className) {
  const el = node('button', text, className);
  el.type = 'button';
  el.addEventListener('click', onClick);
  return el;
}

// Nút thao tác dạng icon: nhãn chữ giữ ở aria-label/title để người đọc màn hình và tooltip vẫn thấy.
function iconButton(icon, label, onClick, className) {
  const el = button(null, onClick, `legal-icon-btn ${className || ''}`.trim());
  el.append(node('span', icon, 'material-symbols-outlined'));
  el.setAttribute('aria-label', label);
  el.title = label;
  return el;
}

// Presentation helpers: colour tone per status value and a single wrapper for row action buttons.
const statusTone = { active: 'ok', published: 'ok', done: 'ok', ready: 'ok', draft: 'muted', superseded: 'muted',
  archived: 'muted', cancelled: 'muted', rolled_back: 'muted', pending: 'warn', amended_record: 'warn', indexing: 'info',
  processing: 'info', failed: 'danger', conflict: 'danger' };
const badge = (text, tone) => node('span', text, `legal-badge legal-tone-${tone || 'muted'}`);

// Một đoạn chunk = một khối riêng: tiêu đề "Đoạn n" + vị trí (Chương/Mục/Điều/Khoản/Điểm) + nội dung.
function chunkLabel(info = {}) {
  if (info.phu_luc) return String(info.phu_luc);
  return [['chuong', 'Chương'], ['muc', 'Mục'], ['dieu', 'Điều'], ['khoan', 'Khoản'], ['diem', 'Điểm']]
    .filter(([key]) => info[key]).map(([key, label]) => `${label} ${info[key]}`).join(' · ');
}

function chunkBlock(chunk) {
  const block = node('article', null, 'legal-chunk');
  const head = node('div', null, 'legal-chunk-head');
  head.append(node('strong', `Đoạn ${chunk.chunk_index + 1}`));
  const label = chunkLabel(chunk.section_info);
  if (label) head.append(node('small', label));
  block.append(head, node('pre', chunk.content));
  return block;
}

function actionsCell(...buttons) {
  const cell = node('td', null, 'legal-col-actions');
  if (buttons.length) {
    const wrap = node('div', null, 'legal-row-actions');
    wrap.append(...buttons);
    cell.append(wrap);
  }
  return cell;
}

function message(text, error = false, id = 'action-status') {
  $(id).textContent = text;
  $(id).classList.toggle('legal-error', error);
}

function showWarnings(id, warnings) {
  $(id).replaceChildren(...warnings.map((warning) => node('li', warning)));
}

function setBusy(busy) {
  state.busy = busy;
  // The close button stays usable: a running job keeps polling in the background.
  $('dialog').querySelectorAll('button, input, select, textarea').forEach((el) => {
    if (el.id !== 'legal-close') el.disabled = busy;
  });
  if (!busy) elMode();
}

const isCreateLikeMode = (mode) => ['create', 'replace_doc', 'amend_doc', 'consolidate'].includes(mode);
const selectedValues = (selectEl) => Array.from(selectEl.selectedOptions || []).map((opt) => opt.value).filter(Boolean);

function elMode() {
  const mode = $('mode').value;
  const creating = isCreateLikeMode(mode);
  const needsRelated = ['replace_doc', 'amend_doc', 'consolidate'].includes(mode);
  $('target-field').hidden = creating;
  $('target').required = !creating;
  $('related-targets-field').hidden = !needsRelated;
  $('vbhn-fields').hidden = mode !== 'consolidate';
  $('create-fields').hidden = !creating;
  $('title').required = creating;
  const missingTarget = (!creating && !$('target').value) || (needsRelated && !selectedValues($('related-targets')).length);
  $('preview-button').disabled = missingTarget;
  const validToErr = creating && $('effective').value && $('valid-to').value && $('effective').value >= $('valid-to').value
    ? 'Ngày hết hiệu lực phải sau ngày có hiệu lực.' : '';
  const futureWarn = creating && $('effective').value > today()
    ? 'Ngày hiệu lực còn ở tương lai. Sau khi duyệt, hệ thống sẽ gán trạng thái Chưa có hiệu lực cho tới ngày hiệu lực.' : '';
  $('effective-warning').textContent = validToErr || futureWarn;
  if (validToErr) $('preview-button').disabled = true;
}

function resetPlan() {
  state.plan = null;
  $('plan').hidden = true;
  $('diff').hidden = true;
  $('submit').disabled = true;
}

function renderSource(result, fillNumber = false) {
  state.source = result;
  $('content').value = result.extracted_text;
  $('extraction').textContent = `${result.filename} · ${result.stats.article_count} Điều · ${result.stats.chunk_count} đoạn`;
  showWarnings('warnings', [...result.warnings, ...(result.blocking_issues || [])]);
  $('outline').replaceChildren(...result.outline.map((article) => {
    const prefix = article.chuong ? `Chương ${article.chuong} · ` : '';
    const tail = article.clauses.map(c => `Khoản ${c.label}${c.points.length ? ` (${c.points.join(', ')})` : ''}`).join(' · ');
    const item = node('li', prefix + article.heading);
    if (tail) item.append(node('small', ` — ${tail}`));
    return item;
  }));
  if (fillNumber) $('number').value = result.suggested_doc_number || '';
}

async function loadTargets(matches) {
  state.targets = [];
  let page = 1;
  let result;
  do {
    result = await corpus.listDocuments({ status: 'active', page, page_size: 100 });
    state.targets.push(...result.items);
    page += 1;
  } while (state.targets.length < result.total && result.items.length);
  $('target').replaceChildren(new Option('Chọn văn bản', ''), ...state.targets.map(
    d => new Option(`${d.doc_number || 'Chưa có số hiệu'} · ${d.title}`, d.id)));
  $('related-targets').replaceChildren(...state.targets.map(
    d => new Option(`${d.doc_number || 'Chưa có số hiệu'} · ${d.title}`, d.id)));
  if (matches[0]) {
    $('extraction').textContent += ` · Trùng số hiệu với ${matches[0].title}`;
    if (matches[0].status === 'active') {
      $('mode').value = 'revise';
      $('target').value = matches[0].id;
    }
  }
}

function documentRow(doc) {
  const tr = node('tr');
  const title = node('td', null, 'legal-col-title');
  const chips = node('div', null, 'legal-chips');
  chips.append(node('span', doc.doc_number || '—', 'legal-chip legal-chip-code'));
  if (doc.short_name && doc.short_name !== doc.title) chips.append(node('span', `Tên ngắn: ${doc.short_name}`, 'legal-chip'));
  if (doc.law_family) chips.append(node('span', `Nhóm luật: ${doc.law_family}`, 'legal-chip'));
  title.append(node('strong', doc.title), chips);
  const validity = node('td', date(doc.effective_date), 'legal-col-nowrap');
  if (doc.valid_to) validity.append(node('small', `Đến: ${date(doc.valid_to)}`));
  const status = node('td', null, 'legal-col-status');
  const ls = doc.legal_status || 'unverified';
  const badges = node('div', null, 'legal-badges');
  if (statusNames[doc.status]) badges.append(badge(statusNames[doc.status], statusTone[doc.status]));
  // Bản nháp có cả status và legal_status là "Bản nháp": chỉ hiện một nhãn.
  if ((legalStatusNames[ls] || ls) !== statusNames[doc.status]) {
    badges.append(node('span', legalStatusNames[ls] || ls, `legal-badge legal-badge-${ls}`));
  }
  status.append(badges);
  if (statusNames[doc.ingest_status]) status.append(node('small', statusNames[doc.ingest_status], `legal-ingest legal-ingest-${doc.ingest_status}`));
  const controls = [];
  if (doc.status === 'draft') controls.push(iconButton('visibility', 'Xem', () => openView(doc)));
  if (doc.status === 'draft' && ['pending', 'failed'].includes(doc.ingest_status)) {
    controls.push(iconButton('check_circle', doc.ingest_status === 'failed' ? 'Duyệt lại' : 'Duyệt', () => openApproval(doc)));
  } else if (doc.ingest_status === 'processing' || doc.ingest_status === 'failed') {
    controls.push(iconButton('sync', 'Xem trạng thái', () => viewJob(doc.id)));
  }
  if (doc.ingest_status !== 'processing') controls.push(iconButton('edit', 'Sửa thông tin', () => openMetadata(doc)));
  if (doc.current_revision_id) controls.push(iconButton('history', 'Lịch sử phiên bản', () => openHistory(doc)));
  if (doc.ingest_status !== 'processing') controls.push(iconButton('delete', 'Xóa', () => removeDocument(doc), 'legal-danger'));
  tr.append(title, node('td', types[doc.doc_type], 'legal-col-nowrap'), node('td', doc.issuing_body || '—', 'legal-col-body'),
    validity, node('td', String(doc.chunk_count), 'legal-col-num'), status, actionsCell(...controls));
  return tr;
}

function logRow(log) {
  const row = node('tr');
  row.append(
    node('td', dateTime(log.created_at), 'legal-col-nowrap'),
    node('td', actions[log.action] || log.action, 'legal-col-nowrap'),
    node('td', log.title || log.doc_number || '—', 'legal-col-body'),
    actorCell(log.actor_user_id, log.actor_role),
    node('td', log.detail || '—', 'legal-col-body'),
  );
  return row;
}

// quiet: làm mới ngầm (khi có văn bản đang xử lý) thì giữ bảng cũ đến khi có dữ liệu mới, không nhấp nháy "Đang tải…".
async function loadList({ quiet = false } = {}) {
  const seq = ++state.seq;
  clearTimeout(state.refreshTimer);
  if (!quiet) {
    $('list-status').textContent = 'Đang tải…';
    $('list').replaceChildren();
    $('pager').replaceChildren();
  }
  const header = node('tr');
  const headings = state.logs
    ? [['Thời gian', 'legal-col-nowrap'], ['Thao tác', 'legal-col-nowrap'], ['Văn bản', 'legal-col-body'],
      ['Người thực hiện', 'legal-col-actor'], ['Kết quả', 'legal-col-body']]
    : [['Văn bản', 'legal-col-title'], ['Loại', 'legal-col-nowrap'], ['Cơ quan', 'legal-col-body'],
      ['Hiệu lực từ', 'legal-col-nowrap'], ['Số đoạn', 'legal-col-num'], ['Trạng thái', 'legal-col-status'],
      ['Thao tác', 'legal-col-actions']];
  header.append(...headings.map(([text, className]) => node('th', text, className)));
  $('head').replaceChildren(header);
  try {
    const filters = { page: state.page, page_size: PAGE_SIZE };
    let result;
    if (state.logs) {
      [result] = await Promise.all([corpus.listLogs(filters), ensureAdminDirectory()]);
      if (seq !== state.seq) return;
      await resolveActorNames(result.items.map((item) => item.actor_user_id));
    } else {
      result = await corpus.listDocuments({
        ...filters, status: $('status').value, legal_status: $('legal-status').value,
        doc_type: $('type').value, ingest_status: $('ingest').value,
      });
    }
    if (seq !== state.seq) return;
    $('list').replaceChildren(...result.items.map(state.logs ? logRow : documentRow));
    $('list-status').textContent = result.items.length ? '' : 'Chưa có dữ liệu phù hợp.';
    renderPager($('pager'), { page: result.page, total: result.total, onChange: (page) => { state.page = page; loadList(); } });
    // Còn văn bản đang xử lý ở nền: tự làm mới bảng để trạng thái (xong / lỗi) hiện ra mà không phải tải lại trang.
    // Xem chi tiết từng văn bản trước: backend dùng lần xem đó để chuyển job đã hết hạn (worker dừng) sang lỗi.
    const processing = state.logs ? [] : result.items.filter((doc) => doc.ingest_status === 'processing');
    if (processing.length) {
      state.refreshTimer = setTimeout(async () => {
        if (seq !== state.seq) return;
        await Promise.allSettled(processing.map((doc) => corpus.getDocument(doc.id)));
        if (seq === state.seq) loadList({ quiet: true });
      }, LIST_REFRESH_MS);
    }
  } catch (error) {
    if (seq === state.seq) $('list-status').textContent = error.message;
  }
}

async function removeDocument(doc) {
  const label = (doc.doc_number || doc.title).trim();
  if (doc.status === 'draft') {
    if (!window.confirm(`Xóa vĩnh viễn bản nháp "${doc.title}"?\nToàn văn và tệp nguồn đã tải lên cũng bị xóa. Không hoàn tác được.`)) return;
  } else {
    const typed = window.prompt(
      `Xóa vĩnh viễn "${doc.title}" (${statusNames[doc.status] || doc.status}).\n`
      + `Sẽ gỡ ${doc.chunk_count} đoạn khỏi kho tra cứu và xóa mọi phiên bản, quan hệ văn bản, lịch hiệu lực, tệp nguồn. `
      + 'Văn bản bị nó thay thế/bãi bỏ sẽ được khôi phục hiệu lực. Không hoàn tác được.\n\n'
      + `Nhập "${label}" để xác nhận:`);
    if (typed == null) return;
    if (typed.trim() !== label) {
      message('Nội dung xác nhận không khớp nên chưa xóa văn bản.', true, 'page-status');
      return;
    }
  }
  message(`Đang xóa "${doc.title}"…`, false, 'page-status');
  try {
    await corpus.deleteDocument(doc.id);
    message(doc.status === 'draft' ? `Đã xóa vĩnh viễn bản nháp "${doc.title}".`
      : `Đã xóa vĩnh viễn "${doc.title}" và gỡ ${doc.chunk_count} đoạn khỏi kho tra cứu.`, false, 'page-status');
  } catch (error) {
    message(`Chưa xóa được "${doc.title}": ${error.message}`, true, 'page-status');
  }
  loadList();
}

function initDialog() {
  state.session += 1;
  state.source = null;
  state.pending = null;
  state.diff = { filter: '', page: 1 };
  resetPlan();
  $('upload').reset();
  $('metadata').reset();
  $('review').hidden = true;
  $('upload').hidden = false;
  $('dialog-title').textContent = 'Tải tệp văn bản';
  message('');
  setBusy(false);
  $('dialog').showModal();
}

function showPlan(result, creating) {
  const counts = result.comparison;
  $('plan-counts').textContent = counts
    ? `${counts.reused_chunk_count} đoạn dùng lại vector · ${counts.embed_chunk_count} đoạn cần embedding · ${counts.removed_chunk_count} đoạn cũ bị gỡ`
    : `${result.article_count} Điều · ${result.chunk_count} đoạn dự kiến tạo embedding`;
  const warnings = [...result.warnings, ...(result.replace_warnings || [])];
  if (result.existing_document) warnings.push(`Số hiệu đã tồn tại trong kho — ${result.existing_document.title}`);
  showWarnings('plan-warnings', warnings);
  $('samples').replaceChildren(...result.sample_chunks.map(chunkBlock));
  $('plan-examples').hidden = false;
  $('submit').disabled = Boolean(result.existing_document);
  $('submit').textContent = creating ? 'Lưu bản nháp' : 'Công bố bản cập nhật';
  $('plan').hidden = false;
}

// ── Dual diff viewer ───────────────────────────────────────────────────────

function segmentNodes(segments) {
  return segments.map((segment) => segment.op === 'eq'
    ? document.createTextNode(segment.text)
    : node(segment.op === 'del' ? 'del' : 'ins', segment.text));
}

function decisionControl(item) {
  const group = node('fieldset', null, 'legal-decision');
  group.append(node('legend', 'Quyết định cho đơn vị thiếu'));
  for (const [value, label] of view.DECISIONS) {
    const option = node('label');
    const input = node('input');
    input.type = 'radio';
    input.name = `decision-${item.old_path}`;
    input.value = value;
    input.checked = item.decision === value;
    input.addEventListener('change', () => decide(item.old_path, value));
    option.append(input, document.createTextNode(` ${label}`));
    group.append(option);
  }
  return group;
}

function diffItem(item) {
  const li = node('li', null, `legal-diff-item legal-diff-${item.change}`);
  const head = node('div', null, 'legal-diff-head');
  head.append(node('strong', view.itemTitle(item)));
  if (item.high_risk) {
    const badge = node('span', '⚠ Rủi ro cao', 'legal-risk');
    badge.title = item.risk_reasons.join('; ');
    head.append(badge);
  }
  li.append(head);
  if (item.heading) li.append(node('small', item.heading));
  if (item.segments) {
    const text = node('p', null, 'legal-diff-text');
    text.append(...segmentNodes(item.segments));
    li.append(text);
  }
  if (item.risk_reasons.length) li.append(node('small', item.risk_reasons.join(' · '), 'legal-risk-reasons'));
  if (item.old_text) li.append(node('pre', item.old_text));
  if (item.new_text) li.append(node('pre', item.new_text));
  if (item.change === 'removed' && item.needs_decision) li.append(decisionControl(item));
  return li;
}

function renderFilters() {
  $('diff-filters').replaceChildren(...view.FILTERS.map(([value, label]) => {
    const el = button(label, () => { state.diff = { filter: value, page: 1 }; loadComparison(); });
    el.setAttribute('aria-pressed', String(state.diff.filter === value));
    return el;
  }));
}

function renderComparison(summary, diff) {
  $('diff').hidden = false;
  $('legal-bar').textContent = view.legalLine(summary.legal_summary);
  $('vector-bar').textContent = view.vectorLine(summary.vector_summary);
  renderFilters();
  $('diff-list').replaceChildren(...diff.items.map(diffItem));
  $('diff-empty').textContent = diff.items.length ? '' : 'Không có đơn vị nào trong nhóm này.';
  const pages = Math.max(1, Math.ceil(diff.total / diff.page_size));
  $('diff-pager').replaceChildren(
    button('Trang trước', () => { state.diff.page -= 1; loadComparison(); }),
    node('span', `Trang ${diff.page}/${pages}`),
    button('Trang sau', () => { state.diff.page += 1; loadComparison(); }));
  const [previous, , next] = $('diff-pager').children;
  previous.disabled = diff.page <= 1;
  next.disabled = diff.page >= pages;
  const reason = view.blockingReason(summary);
  $('diff-blocking').textContent = [reason, ...summary.blocking_issues.filter(issue => issue !== reason)].filter(Boolean).join(' ');
  $('submit').disabled = !view.canPublish(summary);
}

async function loadComparison(retried = false) {
  const plan = state.plan;
  if (!plan || plan.creating || !state.source) return;
  const id = state.source.import_id;
  const [summary, diff] = await Promise.all([
    corpus.importPlan(id, plan.target),
    corpus.importDiff(id, plan.target, { change: state.diff.filter, page: state.diff.page })
  ]).catch((error) => { message(error.message, true); return []; });
  if (!summary || !diff || plan !== state.plan) return;
  if (!retried && (summary.base_version !== diff.base_version || summary.import_version !== diff.import_version)) {
    return loadComparison(true);
  }
  plan.base = summary.base_version;
  if (summary.import_version) {
    state.source.version = summary.import_version;
    plan.body.import_version = summary.import_version;
  }
  plan.summary = summary;
  renderComparison(summary, diff);
}

async function decide(path, value) {
  const plan = state.plan;
  if (!plan || state.busy) return;
  setBusy(true);
  try {
    const saved = await corpus.decideUnits(
      state.source.import_id,
      plan.target,
      { [path]: value },
      { baseVersion: plan.base, importVersion: state.source.version }
    );
    if (saved?.import_version) {
      state.source.version = saved.import_version;
      plan.body.import_version = saved.import_version;
    }
    message('');
  } catch (error) {
    message(error.message, true);
  } finally {
    setBusy(false);
  }
  await loadComparison();
}

// ── Preview, approve, publish ──────────────────────────────────────────────

async function preview(event) {
  event.preventDefault();
  if (state.busy || !state.source) return;
  const session = state.session;
  resetPlan();
  setBusy(true);
  message('Đang phân tích…');
  try {
    if ($('content').value !== state.source.extracted_text) {
      renderSource(await corpus.correct(state.source.import_id, $('content').value, state.source.version));
    }
    const body = { import_id: state.source.import_id, import_version: state.source.version };
    const mode = $('mode').value;
    const creating = isCreateLikeMode(mode);
    const relatedTargets = selectedValues($('related-targets'));
    const vbhn = mode === 'consolidate' ? {
      source_kind: $('vbhn-kind').value,
      vbhn_number: $('vbhn-number').value.trim() || null,
      consolidated_date: $('vbhn-date').value || null,
    } : null;
    if (creating) Object.assign(body, { title: $('title').value, doc_type: $('doc-type').value,
      doc_number: $('number').value || null, issuing_body: $('issuer').value || null,
      effective_date: $('effective').value || null, valid_to: $('valid-to').value || null,
      law_family: $('law-family').value.trim() || null, issued_date: $('issued').value || null });
    const target = $('target').value;
    const result = creating ? await corpus.preview(body) : await corpus.previewReplace(target, body);
    if (session !== state.session) return;
    state.plan = { creating, mode, target, relatedTargets, vbhn, body, base: result.base_version, key: corpus.newIdempotencyKey() };
    showPlan(result, creating);
    message('');
  } catch (error) {
    message(error.message, true);
  } finally {
    const disabled = $('submit').disabled;
    setBusy(false);
    $('submit').disabled = disabled;
  }
  if (state.plan && !state.plan.creating) await loadComparison();
}

function showApproval(doc, fromList = false) {
  state.pending = doc.id;
  state.approvalKey = corpus.newIdempotencyKey();
  state.plan = null;
  $('dialog-title').textContent = 'Duyệt văn bản';
  $('upload').hidden = true;
  $('review').hidden = true;
  $('diff').hidden = true;
  $('plan').hidden = false;
  $('plan-counts').textContent = doc.title;
  $('plan-examples').hidden = true;
  showWarnings('plan-warnings', doc.effective_date && doc.effective_date > today()
    ? ['Ngày hiệu lực còn ở tương lai. Duyệt ngay có thể đưa văn bản vào tra cứu trước ngày hiệu lực.'] : []);
  $('submit').textContent = 'Duyệt và tạo embedding';
  message(fromList ? 'Duyệt bản nháp này để cắt đoạn, tạo embedding và đưa vào kho tra cứu.'
    : 'Bản nháp đã lưu. Có thể duyệt ngay hoặc duyệt sau từ danh sách văn bản.');
}

function openApproval(doc) {
  initDialog();
  showApproval(doc, true);
  $('submit').disabled = false;
}

// Hỏi trạng thái tới khi xong/lỗi hoặc quá POLL_LIMIT_MS; onTick(giây đã chờ) để hộp thoại báo tiến độ.
async function poll(id, onTick = () => {}) {
  const started = Date.now();
  let detail;
  for (;;) {
    detail = await corpus.getDocument(id);
    const waited = Date.now() - started;
    if (detail.ingest_status !== 'processing' || waited >= POLL_LIMIT_MS) return detail;
    onTick(Math.round(waited / 1000));
    await new Promise(resolve => setTimeout(resolve, POLL_MS));
  }
}

const waitedText = (seconds) => seconds < 60 ? `${seconds} giây` : `${Math.floor(seconds / 60)} phút ${seconds % 60} giây`;

async function viewJob(id) {
  initDialog();
  $('dialog-title').textContent = 'Trạng thái xử lý';
  $('upload').hidden = true;
  try {
    const doc = await corpus.getDocument(id);
    message(`${doc.title} · ${statusNames[doc.ingest_status]}${doc.ingest_error ? ` · ${doc.ingest_error}` : ''}`,
      doc.ingest_status === 'failed');
  } catch (error) { message(error.message, true); }
}

async function track(queued, session, plan) {
  // Runs after the dialog may have been closed: only the table and a still-open session are updated.
  const visible = () => session === state.session && $('dialog').open;
  try {
    const detail = await poll(queued.id, (seconds) => {
      if (visible()) message(`Đang tạo embedding và cập nhật kho tra cứu… đã chạy ${waitedText(seconds)}. `
        + 'Có thể đóng hộp thoại, bảng sẽ tự cập nhật.');
    });
    if (!visible()) return;
    if (detail.ingest_status === 'done') {
      message(`Hoàn tất: đã cập nhật kho tra cứu · ${detail.chunk_count} đoạn.`);
      state.plan = null;
      state.pending = null;
    } else if (detail.ingest_status === 'failed') {
      const reason = detail.ingest_error || 'Không rõ lý do.';
      // A retry is a new request: the old key would replay the failed job.
      if (plan) {
        message(`Cập nhật thất bại: ${reason} Bấm "Xem trước" để thử lại.`, true);
        resetPlan();
      } else {
        message(`Duyệt thất bại: ${reason} Bấm "Duyệt lại" để thử lại.`, true);
        state.approvalKey = corpus.newIdempotencyKey();
        $('submit').textContent = 'Duyệt lại';
        $('submit').disabled = false;
      }
    } else {
      message(`Đã chờ hơn ${POLL_LIMIT_MS / 60000} phút, văn bản vẫn đang được xử lý (bộ luật lớn có thể lâu hơn). `
        + 'Có thể đóng hộp thoại: bảng vẫn tự cập nhật; nếu tiến trình xử lý bị dừng, văn bản tự chuyển sang '
        + '"Xử lý lỗi" trong khoảng 5 phút và có thể duyệt lại.');
    }
  } catch (error) {
    if (visible()) message(error.message, true);
  } finally {
    loadList();
  }
}

async function submit() {
  if (state.busy || (!state.plan && !state.pending)) return;
  const session = state.session;
  setBusy(true);
  const plan = state.plan;
  let queued = null;
  let keepAction = true;
  try {
    if (plan?.creating) {
      const draftPayload = { ...plan.body };
      let linkNote = '';
      if (plan.mode === 'replace_doc' || plan.mode === 'amend_doc') {
        const relType = plan.mode === 'replace_doc' ? 'replaces' : 'amends';
        draftPayload.initial_relation = {
          target_document_ids: plan.relatedTargets,
          relation_type: relType,
          effective_date: plan.body.effective_date || null,
          publish: false,
        };
        linkNote = ` Đã tạo nháp quan hệ ${relationTypeNames[relType]} cho ${plan.relatedTargets.length} văn bản đích.`;
      } else if (plan.mode === 'consolidate' && plan.vbhn) {
        draftPayload.initial_consolidation = {
          vbhn_number: plan.vbhn.vbhn_number,
          consolidated_date: plan.vbhn.consolidated_date,
          source_kind: plan.vbhn.source_kind,
          source_document_ids: plan.relatedTargets,
        };
        linkNote = ` Đã đăng ký VBHN (${vbhnKindNames[plan.vbhn.source_kind]}) từ ${plan.relatedTargets.length} văn bản nguồn.`;
      }
      const draft = await corpus.createDraft(draftPayload);
      showApproval(draft);
      if (linkNote) message(`Bản nháp đã lưu.${linkNote} Có thể duyệt ngay hoặc duyệt sau từ danh sách văn bản.`);
      loadList();
      return;
    }
    queued = plan ? await corpus.replace(plan.target, plan.body, plan.base, plan.key)
      : await corpus.approve(state.pending, state.approvalKey);
    keepAction = false;
    message('Đang tạo embedding và cập nhật kho tra cứu… Có thể đóng hộp thoại, bảng sẽ tự cập nhật.');
  } catch (error) {
    message(error.message, true);
    if (['STALE_BASE', 'STALE_IMPORT', 'IMPORT_CANCELLED'].includes(error.code)) { resetPlan(); keepAction = false; }
    if (error.code === 'BLOCKING_ISSUES') loadComparison();
  } finally {
    setBusy(false);
    $('submit').disabled = !keepAction;
  }
  if (queued) track(queued, session, plan);
}

// ── Xem bản nháp / chờ duyệt: toàn văn cắt thành từng đoạn ──────────────────

let viewSeq = 0;

async function openView(doc) {
  const seq = ++viewSeq;
  $('view-title').textContent = doc.title;
  $('view-summary').textContent = '';
  $('view-chunks').replaceChildren();
  message('Đang tải nội dung…', false, 'view-status');
  $('view').showModal();
  try {
    const full = await corpus.getDocument(doc.id, { includeContent: true });
    if (seq !== viewSeq) return;
    $('view-summary').textContent = `${full.chunks.length} đoạn sẽ được tạo khi duyệt · ${full.content_length.toLocaleString('vi-VN')} ký tự`;
    $('view-chunks').replaceChildren(...full.chunks.map(chunkBlock));
    message('', false, 'view-status');
  } catch (error) {
    if (seq === viewSeq) message(error.message, true, 'view-status');
  }
}

// ── Revision history and metadata ──────────────────────────────────────────

async function loadHistory() {
  const doc = state.history;
  $('history-list').replaceChildren();
  try {
    const [data] = await Promise.all([corpus.listRevisions(doc.id), ensureAdminDirectory()]);
    if (doc !== state.history) return;
    await resolveActorNames(data.items.map((revision) => revision.approved_by));
    if (doc !== state.history) return;
    doc.base = data.base_version;
    $('history-list').replaceChildren(...data.items.map((revision) => {
      const tr = node('tr');
      const control = actionsCell(...(!revision.is_current && ['archived', 'published'].includes(revision.status)
        ? [button('Khôi phục', () => restore(revision))] : []));
      const validityLabel = revision.valid_from || revision.valid_to
        ? `${date(revision.valid_from)} → ${date(revision.valid_to)}${revision.validity_verified ? '' : ' (chưa xác minh)'}`
        : (revision.validity_verified ? 'Đã xác minh' : 'Chưa xác minh');
      const revisionLabel = revision.is_current ? 'Đang dùng' : revisionNames[revision.status] || revision.status;
      const revisionCell = node('td', null, 'legal-col-status');
      revisionCell.append(badge(revisionLabel, revision.is_current ? 'ok' : statusTone[revision.status]));
      tr.append(node('td', `#${revision.revision_no}`, 'legal-col-nowrap'), revisionCell,
        node('td', validityLabel, 'legal-col-body'), node('td', dateTime(revision.published_at), 'legal-col-nowrap'),
        actorCell(revision.approved_by, 'admin'), node('td', String(revision.chunk_count), 'legal-col-num'), control);
      return tr;
    }));
    if (!data.items.length) message('Chưa có phiên bản nào được ghi lại.', false, 'history-status');
  } catch (error) {
    message(error.message, true, 'history-status');
  }
}

function openHistory(doc) {
  state.history = { ...doc };
  $('history-title').textContent = `Lịch sử phiên bản · ${doc.title}`;
  message('', false, 'history-status');
  $('history').showModal();
  loadHistory();
}

async function trackRestore(docId) {
  try {
    const detail = await poll(docId);
    if (state.history && state.history.id === docId && $('history').open) {
      if (detail.ingest_status === 'done') {
        message(`Đã khôi phục xong · ${detail.chunk_count} đoạn.`, false, 'history-status');
      } else if (detail.ingest_status === 'failed') {
        message(detail.ingest_error || 'Khôi phục chưa thành công. Hãy thử lại.', true, 'history-status');
      } else {
        message('Văn bản vẫn đang khôi phục ở nền. Theo dõi tiếp trong danh sách.', false, 'history-status');
      }
      await loadHistory();
    }
  } catch (error) {
    if (state.history && state.history.id === docId && $('history').open) {
      message(error.message, true, 'history-status');
    }
  } finally {
    loadList();
  }
}

async function restore(revision) {
  const doc = state.history;
  if (!doc || !window.confirm(`Khôi phục phiên bản #${revision.revision_no} để tra cứu?`)) return;
  message('Đang khôi phục…', false, 'history-status');
  try {
    const result = await corpus.restoreRevision(doc.id, revision.id, doc.base, corpus.newIdempotencyKey());
    message(view.restoreMessage(result), false, 'history-status');
    if (result.execution === 'queued') {
      loadList();
      trackRestore(doc.id);
      return;
    }
  } catch (error) {
    message(error.message, true, 'history-status');
  }
  await loadHistory();
  loadList();
}

function fillMetadataForm(doc) {
  $('meta-title').value = doc.title;
  $('meta-short').value = doc.short_name || '';
  $('meta-type').value = doc.doc_type;
  $('meta-issuer').value = doc.issuing_body || '';
  $('meta-effective').value = doc.effective_date || '';
  $('meta-valid-to').value = doc.valid_to || '';
  $('meta-law-family').value = doc.law_family || '';
  $('meta-legal-status').value = doc.legal_status || 'unverified';
}

async function openMetadata(doc) {
  state.meta = { ...doc, base: null };
  $('meta-form').reset();
  fillMetadataForm(doc);
  message('Đang tải dữ liệu mới nhất…', false, 'meta-status');
  $('meta').showModal();
  try {
    // Load metadata fields and base_version together from one snapshot so If-Match always matches the displayed form.
    const fresh = await corpus.getDocument(doc.id, { includeBaseVersion: true });
    if (!state.meta || state.meta.id !== doc.id) return;
    state.meta = { ...fresh, base: fresh.base_version };
    fillMetadataForm(fresh);
    message('', false, 'meta-status');
  } catch (error) { message(error.message, true, 'meta-status'); }
}

async function saveMetadata(event) {
  event.preventDefault();
  const doc = state.meta;
  if (!doc || !doc.base) return message('Chưa tải xong phiên bản gốc. Hãy thử lại.', true, 'meta-status');
  const values = { title: $('meta-title').value.trim(), short_name: $('meta-short').value.trim() || null,
    doc_type: $('meta-type').value, issuing_body: $('meta-issuer').value.trim() || null,
    effective_date: $('meta-effective').value || null, valid_to: $('meta-valid-to').value || null,
    law_family: $('meta-law-family').value.trim() || null, legal_status: $('meta-legal-status').value };
  const before = { title: doc.title, short_name: doc.short_name || null, doc_type: doc.doc_type,
    issuing_body: doc.issuing_body || null, effective_date: doc.effective_date || null,
    valid_to: doc.valid_to || null, law_family: doc.law_family || null, legal_status: doc.legal_status || 'unverified' };
  const fields = Object.fromEntries(Object.entries(values).filter(([name, value]) => value !== before[name]));
  if (!Object.keys(fields).length) return message('Chưa có thay đổi nào.', false, 'meta-status');
  try {
    const result = await corpus.updateMetadata(doc.id, fields, doc.base);
    Object.assign(doc, result, { base: result.base_version || null });
    message(['Đã lưu. Không cần tạo lại embedding.', ...result.warnings].join(' '), false, 'meta-status');
    loadList();
  } catch (error) {
    message(error.message, true, 'meta-status');
  }
}

// ── GĐ3b: Relations, Schedules, Consolidations (VBHN) ─────────────────────

function docLabelById(id) {
  const found = state.allDocs.find((d) => d.id === id);
  return found ? `${found.doc_number || '—'} · ${found.title}` : id;
}

// Checkbox picker: <select multiple> cắt chữ trên Chrome/Edge nên dùng danh sách checkbox tự xuống dòng.
const relTargetIds = new Set();
function updateRelTargetCount() {
  $('rel-targets-count').textContent = `Đã chọn ${relTargetIds.size}`;
}
function renderRelTargets() {
  const q = $('rel-targets-search').value.trim().toLowerCase();
  const rows = state.allDocs
    .map((d) => ({ d, label: `${d.doc_number || 'Chưa có số hiệu'} · ${d.title}` }))
    .filter(({ label }) => !q || label.toLowerCase().includes(q))
    .map(({ d, label }) => {
      const row = node('label', null, 'legal-picker-item');
      const box = node('input');
      box.type = 'checkbox';
      box.checked = relTargetIds.has(d.id);
      box.addEventListener('change', () => {
        if (box.checked) relTargetIds.add(d.id); else relTargetIds.delete(d.id);
        updateRelTargetCount();
      });
      row.append(box, node('span', label));
      return row;
    });
  $('rel-targets-list').replaceChildren(...(rows.length ? rows : [node('div', 'Không có văn bản phù hợp.', 'legal-picker-empty')]));
  updateRelTargetCount();
}
function resetRelTargets() {
  relTargetIds.clear();
  $('rel-targets-search').value = '';
  renderRelTargets();
}

async function loadAllDocsForSelectors() {
  state.allDocs = [];
  let page = 1;
  let res;
  do {
    res = await corpus.listDocuments({ page, page_size: 100 });
    state.allDocs.push(...res.items);
    page += 1;
  } while (state.allDocs.length < res.total && res.items.length);
  const options = () => state.allDocs.map((d) => new Option(`${d.doc_number || 'Chưa có số hiệu'} · ${d.title}`, d.id));
  $('rel-source').replaceChildren(new Option('Chọn văn bản nguồn', ''), ...options());
  const liveIds = new Set(state.allDocs.map((d) => d.id));
  for (const id of relTargetIds) if (!liveIds.has(id)) relTargetIds.delete(id);
  renderRelTargets();
  $('sched-doc').replaceChildren(new Option('Chọn văn bản', ''), ...options());
  $('sched-rev').replaceChildren(new Option('Chọn văn bản trước', ''));
}

async function loadScheduleRevisions() {
  const docId = $('sched-doc').value;
  $('sched-rev').replaceChildren(new Option(docId ? 'Đang tải phiên bản…' : 'Chọn văn bản trước', ''));
  if (!docId) return;
  try {
    const data = await corpus.listRevisions(docId);
    $('sched-rev').replaceChildren(
      new Option('Chọn phiên bản', ''),
      ...data.items.map((r) => new Option(`#${r.revision_no} · ${revisionNames[r.status] || r.status}`, r.id)),
    );
  } catch (error) {
    message(error.message, true, 'relation-status');
  }
}

function relationRow(rel) {
  const tr = node('tr');
  const controls = [];
  if (rel.status === 'draft') {
    controls.push(
      button('Công bố', async () => {
        try {
          await corpus.publishRelation(rel.id);
          message('Đã công bố quan hệ và cập nhật ngày hết hiệu lực liên quan.', false, 'relation-status');
          await loadRelationsView();
        } catch (err) { message(err.message, true, 'relation-status'); }
      }),
      button('Xóa nháp', async () => {
        try {
          await corpus.deleteRelation(rel.id);
          message('Đã xóa nháp quan hệ.', false, 'relation-status');
          await loadRelationsView();
        } catch (err) { message(err.message, true, 'relation-status'); }
      }),
    );
  } else if (rel.status === 'published') {
    controls.push(button('Đính chính', async () => {
      const reason = window.prompt('Nhập lý do đính chính / thu hồi quan hệ đã công bố (tối thiểu 3 ký tự):');
      if (!reason || reason.trim().length < 3) return;
      const retract = window.confirm('Nhấn OK để thu hồi hoàn toàn quan hệ này; Cancel để giữ và ghi nhận lý do đính chính.');
      try {
        await corpus.amendRelation(rel.id, { reason: reason.trim(), retract });
        message('Đã ghi nhận đính chính quan hệ.', false, 'relation-status');
        await loadRelationsView();
      } catch (err) { message(err.message, true, 'relation-status'); }
    }));
  }
  const noteText = [rel.note, rel.amend_reason ? `Lý do đính chính: ${rel.amend_reason}` : null].filter(Boolean).join(' · ') || '—';
  const statusCell = node('td', null, 'legal-col-status');
  statusCell.append(badge(relationStatusNames[rel.status] || rel.status, statusTone[rel.status]));
  tr.append(
    node('td', docLabelById(rel.source_document_id), 'legal-col-body'),
    node('td', relationTypeNames[rel.relation_type] || rel.relation_type, 'legal-col-nowrap'),
    node('td', docLabelById(rel.target_document_id), 'legal-col-body'),
    node('td', date(rel.effective_date), 'legal-col-nowrap'),
    statusCell,
    node('td', noteText, 'legal-col-body'),
    actionsCell(...controls),
  );
  return tr;
}

function scheduleRow(sched) {
  const tr = node('tr');
  const controls = [];
  if (sched.status === 'pending' || sched.status === 'conflict') {
    controls.push(button('Hủy lịch', async () => {
      const reason = window.prompt('Lý do hủy lịch (tùy chọn):') || '';
      try {
        await corpus.cancelSchedule(sched.id, reason.trim() || undefined);
        message('Đã hủy lịch kích hoạt.', false, 'relation-status');
        await loadRelationsView();
      } catch (err) { message(err.message, true, 'relation-status'); }
    }));
  }
  const statusCell = node('td', null, 'legal-col-status');
  statusCell.append(badge(scheduleStatusNames[sched.status] || sched.status, statusTone[sched.status]));
  tr.append(
    node('td', docLabelById(sched.document_id), 'legal-col-body'),
    node('td', date(sched.activate_on), 'legal-col-nowrap'),
    statusCell,
    node('td', sched.conflict_reason || (sched.activated_at ? `Kích hoạt lúc ${dateTime(sched.activated_at)}` : '—'), 'legal-col-body'),
    actionsCell(...controls),
  );
  return tr;
}

function consolidationRow(item) {
  const tr = node('tr');
  const sourcesText = (item.source_document_ids || []).map(docLabelById).join('; ') || '—';
  tr.append(
    node('td', docLabelById(item.document_id), 'legal-col-body'),
    node('td', item.vbhn_number || '—', 'legal-col-nowrap'),
    node('td', vbhnKindNames[item.source_kind] || item.source_kind, 'legal-col-nowrap'),
    node('td', date(item.consolidated_date), 'legal-col-nowrap'),
    node('td', sourcesText, 'legal-col-body'),
  );
  return tr;
}

async function loadRelationsView() {
  message('Đang tải dữ liệu quan hệ, lịch hiệu lực và VBHN…', false, 'relation-status');
  try {
    await loadAllDocsForSelectors();
    const [rels, scheds, cons] = await Promise.all([
      corpus.listRelations(),
      corpus.listSchedules(),
      corpus.listConsolidations(),
    ]);
    $('relations-list').replaceChildren(...(rels.items || []).map(relationRow));
    $('schedules-list').replaceChildren(...(scheds.items || []).map(scheduleRow));
    $('consolidations-list').replaceChildren(...(cons.items || []).map(consolidationRow));
    message('', false, 'relation-status');
  } catch (error) {
    message(error.message, true, 'relation-status');
  }
}

function setActiveTab(tab) {
  state.tab = tab;
  state.logs = tab === 'logs';
  state.page = 1;
  const isDocs = tab === 'documents';
  const isRels = tab === 'relations';
  $('documents').setAttribute('aria-pressed', String(isDocs));
  $('logs').setAttribute('aria-pressed', String(tab === 'logs'));
  $('relations-tab').setAttribute('aria-pressed', String(isRels));
  $('filter-status').hidden = !isDocs;
  $('filter-legal-status').hidden = !isDocs;
  $('filter-type').hidden = !isDocs;
  $('filter-ingest').hidden = !isDocs;
  $('main-table-wrap').hidden = isRels;
  $('pager').hidden = isRels;
  $('list-status').hidden = isRels;
  $('relations-panel').hidden = !isRels;
  if (isRels) loadRelationsView(); else loadList();
}

// ── Hướng dẫn sử dụng (khung nổi, chỉ hiển thị nội dung có sẵn trong HTML) ─────────────────

const guideTabs = () => [...$('guide').querySelectorAll('button[data-guide-panel]')];
let guideSpotlight = 0;

function showGuideTab(name, focus = null) {
  const tabs = guideTabs();
  const current = tabs.find((tab) => tab.dataset.guidePanel === name) || tabs[0];
  for (const tab of tabs) {
    const selected = tab === current;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  }
  for (const panel of $('guide').querySelectorAll('[data-guide-content]')) {
    panel.hidden = panel.dataset.guideContent !== current.dataset.guidePanel;
  }
  const scroller = $('guide').querySelector('.legal-guide-scroll');
  scroller.scrollTop = 0;
  const anchor = focus && [...$('guide').querySelectorAll('[data-guide-anchor]')].find((el) => el.dataset.guideAnchor === focus && !el.closest('[hidden]'));
  if (anchor) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    anchor.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    anchor.classList.add('is-spotlight');
    window.clearTimeout(guideSpotlight);
    guideSpotlight = window.setTimeout(() => anchor.classList.remove('is-spotlight'), 2200);
  }
  return current;
}

function openGuide(name = 'create-edit', focus = null) {
  const dialog = $('guide');
  if (!dialog.open) dialog.showModal();
  showGuideTab(name, focus).focus({ preventScroll: true });
}

function wireGuide() {
  const dialog = $('guide');
  let pressedBackdrop = false;
  $('guide-open').addEventListener('click', () => openGuide());
  $('guide-close').addEventListener('click', () => dialog.close());
  // Nút "Xem hướng dẫn" ở các khu vực (và liên kết chéo trong khung) mở đúng mục cần xem.
  for (const trigger of document.querySelectorAll('[data-guide-tab]')) {
    trigger.addEventListener('click', () => openGuide(trigger.dataset.guideTab, trigger.dataset.guideFocus || null));
  }
  // Chỉ đóng khi bấm VÀ nhả chuột đều ở nền mờ, tránh đóng nhầm khi bôi đen chữ rồi kéo ra ngoài.
  dialog.addEventListener('pointerdown', (event) => { pressedBackdrop = event.target === dialog; });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog && pressedBackdrop) dialog.close();
    pressedBackdrop = false;
  });
  for (const tab of guideTabs()) {
    tab.addEventListener('click', () => { showGuideTab(tab.dataset.guidePanel); });
    tab.addEventListener('keydown', (event) => {
      const tabs = guideTabs();
      const at = tabs.indexOf(tab);
      const target = { ArrowRight: tabs[(at + 1) % tabs.length], ArrowLeft: tabs[(at - 1 + tabs.length) % tabs.length],
        Home: tabs[0], End: tabs[tabs.length - 1] }[event.key];
      if (!target) return;
      event.preventDefault();
      showGuideTab(target.dataset.guidePanel).focus();
    });
  }
}

if (admin) {
  wireGuide();
  for (const [value, label] of Object.entries(types)) {
    $('type').add(new Option(label, value));
    $('doc-type').add(new Option(label, value));
    $('meta-type').add(new Option(label, value));
  }
  $('documents').addEventListener('click', () => setActiveTab('documents'));
  $('logs').addEventListener('click', () => setActiveTab('logs'));
  $('relations-tab').addEventListener('click', () => setActiveTab('relations'));
  for (const id of ['status', 'legal-status', 'type', 'ingest']) $(id).addEventListener('change', () => { state.page = 1; loadList(); });
  $('sched-doc').addEventListener('change', loadScheduleRevisions);
  $('rel-targets-search').addEventListener('input', renderRelTargets);
  $('rel-targets-clear').addEventListener('click', () => { relTargetIds.clear(); renderRelTargets(); });
  $('relation-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const targets = [...relTargetIds];
    if (!$('rel-source').value || !targets.length) return message('Hãy chọn văn bản nguồn và ít nhất một văn bản đích.', true, 'relation-status');
    try {
      await corpus.createRelation({
        source_document_id: $('rel-source').value,
        target_document_ids: targets,
        relation_type: $('rel-type').value,
        effective_date: $('rel-effective').value || null,
        note: $('rel-note').value.trim() || null,
        publish: $('rel-publish').checked,
      });
      $('relation-form').reset();
      resetRelTargets();
      message('Đã tạo quan hệ văn bản.', false, 'relation-status');
      await loadRelationsView();
    } catch (error) { message(error.message, true, 'relation-status'); }
  });
  $('schedule-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!$('sched-doc').value || !$('sched-rev').value || !$('sched-date').value) {
      return message('Hãy chọn văn bản, phiên bản và ngày kích hoạt.', true, 'relation-status');
    }
    try {
      await corpus.createSchedule({
        document_id: $('sched-doc').value,
        revision_id: $('sched-rev').value,
        activate_on: $('sched-date').value,
      });
      $('schedule-form').reset();
      message('Đã đặt lịch kích hoạt hiệu lực.', false, 'relation-status');
      await loadRelationsView();
    } catch (error) { message(error.message, true, 'relation-status'); }
  });
  $('open').addEventListener('click', initDialog);
  $('close').addEventListener('click', () => $('dialog').close());
  $('history-close').addEventListener('click', () => { state.history = null; $('history').close(); });
  $('view-close').addEventListener('click', () => { viewSeq += 1; $('view').close(); });
  $('meta-close').addEventListener('click', () => { state.meta = null; $('meta').close(); });
  $('meta-form').addEventListener('submit', saveMetadata);
  $('metadata').addEventListener('submit', preview);
  $('metadata').addEventListener('input', () => { resetPlan(); elMode(); });
  $('metadata').addEventListener('change', () => { resetPlan(); elMode(); });
  $('content').addEventListener('input', resetPlan);
  $('submit').addEventListener('click', submit);
  $('upload').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (state.busy) return;
    const file = $('file').files[0];
    if (!file) return;
    if (file.size > 9 * 1024 * 1024) return message('Tệp vượt quá 9 MiB.', true);
    const session = state.session;
    setBusy(true);
    message('Đang đọc tệp…');
    try {
      const result = await corpus.upload(file);
      if (session !== state.session) return;
      renderSource(result, true);
      await loadTargets(result.matches);
      $('title').value = file.name.replace(/\.(txt|docx)$/i, '').slice(0, 500);
      $('upload').hidden = true;
      $('review').hidden = false;
      $('dialog-title').textContent = 'Kiểm tra văn bản đã tải';
      message('');
    } catch (error) { message(error.message, true); }
    finally { setBusy(false); }
  });
  loadList();
}
