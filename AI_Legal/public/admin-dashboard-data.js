// Điền dữ liệu thật cho dashboard admin: số đếm và danh sách hồ sơ của mọi người dùng.
// Backend chỉ trả dữ liệu này cho token có role admin.
import {
  STATUS_LABELS,
  escapeHtml,
  fetchAllApplications,
  fetchApplicationSummary,
  formatDate,
  formatUpperFullName,
  protectPage
} from '/auth-api.js';
import { fetchPendingLawyerApplications, fetchUsersPage, fetchUserSummary } from '/admin-api.js';

const PAGE_SIZE = 10;
const LAWYER_APPLICATIONS_PAGE_SIZE = 5;
const state = { page: 1 };
const $ = (selector) => document.querySelector(selector);
const setTextIfPresent = (selector, text) => {
  const element = $(selector);
  if (element) element.textContent = text;
};

function renderColumnChart(selector, values) {
  const chart = $(selector);
  if (!chart) return;
  const items = [...chart.querySelectorAll('[data-chart-item]')];
  const maximum = values
    ? Math.max(1, ...items.map((item) => Number(values[item.dataset.chartItem]) || 0))
    : 1;

  items.forEach((item) => {
    const value = values ? Number(values[item.dataset.chartItem]) || 0 : null;
    item.querySelector('[data-chart-value]').textContent = value === null ? '—' : value.toLocaleString('vi-VN');
    const progress = item.querySelector('[data-chart-progress]');
    progress.setAttribute('aria-valuemax', String(maximum));
    progress.setAttribute('aria-valuenow', String(value ?? 0));
    const bar = item.querySelector('[data-chart-bar]');
    bar.style.height = value === null ? '0%' : `${(value / maximum) * 100}%`;
  });
}

function renderPieChart(selector, values, description) {
  const chart = $(selector);
  if (!chart) return;
  const pie = chart.querySelector('[data-pie-chart]');
  const items = [...chart.querySelectorAll('[data-chart-item]')];
  const entries = items.map((item) => ({
    item,
    label: item.querySelector('.admin-pie-chart__label').textContent,
    value: values ? Number(values[item.dataset.chartItem]) || 0 : null
  }));
  const total = entries.reduce((sum, entry) => sum + (entry.value || 0), 0);
  let angle = 0;
  const segments = [];

  entries.forEach(({ item, label, value }) => {
    item.querySelector('[data-chart-value]').textContent = value === null ? '—' : value.toLocaleString('vi-VN');
    if (value > 0 && total > 0) {
      const end = angle + (value / total) * 360;
      const color = getComputedStyle(item).getPropertyValue('--pie-color').trim();
      segments.push(`${color} ${angle}deg ${end}deg`);
      angle = end;
    }
  });

  pie.style.background = segments.length ? `conic-gradient(${segments.join(',')})` : '#ecdbd4';
  pie.setAttribute('aria-label', values
    ? `${description}: ${entries.map(({ label, value }) => `${label} ${value}`).join(', ')}`
    : `${description}: không có dữ liệu`);
  const totalElement = chart.querySelector('[data-pie-total]');
  if (totalElement) totalElement.textContent = values ? total.toLocaleString('vi-VN') : '—';
}

const STATUS_STYLES = {
  draft: 'admin-status--draft',
  submitted: 'admin-status--submitted',
  processing: 'admin-status--processing',
  completed: 'admin-status--completed',
  cancelled: 'admin-status--cancelled'
};

async function renderSummary() {
  try {
    const summary = await fetchApplicationSummary();
    const total = summary.total || 0;
    const values = {
      total,
      land: summary.by_domain.land,
      business: summary.by_domain.business,
      in_progress: summary.by_status.submitted + summary.by_status.processing
    };
    renderPieChart('#admin-volume-chart', {
      land: summary.by_domain.land,
      business: summary.by_domain.business
    }, 'Phân bổ hồ sơ');
    document.querySelectorAll('[data-admin-stat]').forEach((element) => {
      element.textContent = values[element.dataset.adminStat].toLocaleString('vi-VN');
    });
    setTextIfPresent('#db-status', 'Trực tuyến');
  } catch {
    document.querySelectorAll('[data-admin-stat]').forEach((element) => { element.textContent = '—'; });
    renderPieChart('#admin-volume-chart', null, 'Phân bổ hồ sơ');
    setTextIfPresent('#db-status', 'mất kết nối');
  }
}

async function renderUserMetrics() {
  const counts = { citizenVerified: 0, lawyers: 0, pending: 0 };
  try {
    const summary = await fetchUserSummary({ includeProfiles: true }).catch(() => null);
    if (summary && typeof summary.citizen_with_profile === 'number' && summary.by_role) {
      counts.lawyers = Number(summary.by_role.lawyer) || 0;
      counts.citizenVerified = Number(summary.citizen_with_profile) || 0;
      counts.pending = Math.max(0, (Number(summary.by_role.citizen) || 0) - counts.citizenVerified);
      renderPieChart('#admin-users-chart', counts, 'Phân bổ người dùng theo vai trò và hồ sơ CCCD');
      return;
    }

    const pageSize = 100;
    let page = 1;
    let totalPages = 1;
    do {
      const result = await fetchUsersPage({ page, pageSize });
      (result?.items || []).forEach((user) => {
        if (user.role !== 'citizen' && user.role !== 'lawyer') return;
        if (user.role === 'lawyer') counts.lawyers += 1;
        else if (user.has_citizen_profile) counts.citizenVerified += 1;
        else counts.pending += 1;
      });
      totalPages = Number(result?.pagination?.total_pages) || 1;
      page += 1;
    } while (page <= totalPages);

    renderPieChart('#admin-users-chart', counts, 'Phân bổ người dùng theo vai trò và hồ sơ CCCD');
  } catch {
    renderPieChart('#admin-users-chart', null, 'Phân bổ người dùng theo vai trò và hồ sơ CCCD');
  }
}

// Trang 1 của lần tải đầu dùng chung giữa biểu đồ tuần và bảng để không gọi API hai lần.
let firstPageRequest;
let initialTableLoad = true;
const firstApplicationsPage = () => (firstPageRequest ??= fetchAllApplications({ page: 1, pageSize: PAGE_SIZE }));

const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

async function renderWeeklySubmissions() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - 6 + index);
    return date;
  });
  const counts = Object.fromEntries(days.map((_, index) => [`day-${index}`, 0]));
  const chart = $('#admin-weekly-chart');
  const dayKeys = new Map(days.map((day, index) => [dateKey(day), `day-${index}`]));

  days.forEach((day, index) => {
    const item = chart.querySelector(`[data-chart-item="day-${index}"]`);
    const dateLabel = item.querySelector('[data-chart-label]');
    dateLabel.textContent = `${day.getDate()}/${day.getMonth() + 1}`;
    dateLabel.title = day.toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' });
    item.querySelector('[data-chart-progress]').setAttribute('aria-label', `Hồ sơ được tạo ngày ${day.toLocaleDateString('vi-VN')}`);
  });

  try {
    let page = 1;
    let totalPages = 1;
    let oldestDate = null;
    do {
      const result = page === 1
        ? await firstApplicationsPage()
        : await fetchAllApplications({ page, pageSize: PAGE_SIZE });
      const items = result?.items || [];
      totalPages = Number(result?.pagination?.total_pages) || 1;

      items.forEach((item) => {
        const createdAt = new Date(item.created_at);
        if (Number.isNaN(createdAt.getTime())) return;
        if (!oldestDate || createdAt < oldestDate) oldestDate = createdAt;
        const key = dayKeys.get(dateKey(createdAt));
        if (key) counts[key] += 1;
      });

      page += 1;
    } while (page <= totalPages && (!oldestDate || dateKey(oldestDate) >= dateKey(days[0])));

    renderColumnChart('#admin-weekly-chart', counts);
  } catch {
    renderColumnChart('#admin-weekly-chart', null);
  }
}

async function renderTable() {
  const body = $('#admin-applications-body');
  try {
    const useShared = initialTableLoad && state.page === 1;
    initialTableLoad = false;
    const { items, pagination } = await (useShared
      ? firstApplicationsPage()
      : fetchAllApplications({ page: state.page, pageSize: PAGE_SIZE }));
    body.innerHTML = items.length
      ? items.map((item) => `
        <tr>
          <td><div class="admin-table__code">${escapeHtml(`${item.procedure_code}-${item.id.slice(0, 8).toUpperCase()}`)}</div><span class="admin-table__secondary">${formatDate(item.created_at)}</span></td>
          <td><div class="admin-table__primary">${escapeHtml(item.applicant_name || '—')}</div><span class="admin-table__secondary">${item.applicant_id_number ? `CCCD: ${escapeHtml(item.applicant_id_number)}` : ''}</span></td>
          <td><div class="admin-table__primary">${escapeHtml(item.procedure_name || item.procedure_code)}</div><span class="admin-table__secondary">${escapeHtml(item.address || '')}</span></td>
          <td><span class="admin-status ${STATUS_STYLES[item.status] || ''}">${escapeHtml(STATUS_LABELS[item.status] || item.status)}</span></td>
        </tr>`).join('')
      : '<tr><td class="admin-table__message" colspan="4">Chưa có hồ sơ nào trong hệ thống.</td></tr>';

    const from = pagination.total ? (pagination.page - 1) * pagination.page_size + 1 : 0;
    const to = Math.min(pagination.page * pagination.page_size, pagination.total);
    $('#admin-applications-range').textContent = `Hiển thị ${from} - ${to} trên ${pagination.total.toLocaleString('vi-VN')} hồ sơ`;
    $('#admin-applications-page').textContent = `${pagination.page} / ${Math.max(pagination.total_pages, 1)}`;
    $('#admin-applications-prev').disabled = pagination.page <= 1;
    $('#admin-applications-next').disabled = pagination.page >= pagination.total_pages;
  } catch {
    body.innerHTML = '<tr><td class="admin-table__message" colspan="4" role="alert">Không tải được hồ sơ, thử lại sau. <button type="button" id="admin-table-retry" class="admin-table__retry">Thử lại</button></td></tr>';
    $('#admin-table-retry').addEventListener('click', renderTable);
  }
}

async function renderPendingLawyerApplications() {
  const body = $('#admin-lawyer-applications-body');
  const count = $('#admin-lawyer-applications-count');
  try {
    const data = await fetchPendingLawyerApplications({ page: 1, pageSize: LAWYER_APPLICATIONS_PAGE_SIZE, order: 'desc' });
    const items = data?.items || [];
    count.textContent = Number(data?.pagination?.total ?? items.length).toLocaleString('vi-VN');
    body.innerHTML = items.length
      ? items.map((item) => `
        <tr>
          <td><div class="admin-table__primary">${escapeHtml(formatUpperFullName(item.full_name) || 'Chưa có tên')}</div><span class="admin-table__secondary">Số thẻ: ${escapeHtml(item.bar_card_number || '—')}</span></td>
          <td><div class="admin-table__primary">${escapeHtml(item.law_firm || 'Hành nghề cá nhân')}</div></td>
          <td>${(item.specializations || []).map((specialization) => escapeHtml(specialization.name)).join(', ') || '—'}</td>
          <td>${formatDate(item.created_at)}</td>
          <td><span class="admin-status admin-status--submitted">Chờ xác thực</span></td>
        </tr>`).join('')
      : '<tr><td class="admin-table__message" colspan="5">Hiện không có hồ sơ đăng ký luật sư chờ xác thực.</td></tr>';
  } catch {
    count.textContent = '—';
    body.innerHTML = '<tr><td class="admin-table__message" colspan="5" role="alert">Không tải được hồ sơ luật sư. <button type="button" id="admin-lawyer-applications-retry" class="admin-table__retry">Thử lại</button></td></tr>';
  }
}

$('#admin-lawyer-applications-body').addEventListener('click', (event) => {
  if (event.target.closest('#admin-lawyer-applications-retry')) renderPendingLawyerApplications();
});

$('#admin-applications-prev').addEventListener('click', () => { state.page -= 1; renderTable(); });
$('#admin-applications-next').addEventListener('click', () => { state.page += 1; renderTable(); });

const admin = await protectPage(['admin']);
if (admin) {
  renderSummary();
  renderUserMetrics();
  renderWeeklySubmissions();
  renderTable();
  renderPendingLawyerApplications();
}
