// Danh mục báo cáo theo tài liệu "10. THIẾT KẾ HỆ THỐNG REPORT & THÔNG BÁO" (PHẦN 4).
// FE dùng để: hiện tên tiếng Việt cho mã (reason_code, category_code, ...) và làm danh mục dự phòng khi
// GET /api/reports/catalog chưa có. Sửa danh mục thật ở BE (bảng report_categories / report_reasons).

const C = ['citizen', 'lawyer'];
const reason = (code, name, roles = C, priority = 'normal', extra = {}) => ({
  code, name_vi: name, allowed_roles: roles, default_priority: priority,
  requires_target: false, requires_note: false, ...extra
});

export const TICKET_CATEGORIES = [
  { code: 'ACCOUNT', name_vi: 'Tài khoản & đăng nhập', reasons: [
    reason('ACC_LOGIN_FAILED', 'Không đăng nhập được / không nhận OTP', C, 'high'),
    reason('ACC_CCCD_VERIFY', 'Xác thực CCCD sai / bị từ chối'),
    reason('ACC_LOCKED_UNFAIR', 'Tài khoản bị khóa không rõ lý do', C, 'high'),
    reason('ACC_PROFILE_WRONG', 'Thông tin hồ sơ cá nhân hiển thị sai', C, 'low')
  ] },
  { code: 'AI_ASSISTANT', name_vi: 'Trợ lý AI', reasons: [
    reason('AI_WRONG_ANSWER', 'Trả lời sai nội dung pháp lý', C, 'high'),
    reason('AI_OUTDATED_LAW', 'Trích dẫn luật đã hết hiệu lực', C, 'high'),
    reason('AI_HARMFUL', 'Nội dung không phù hợp / độc hại', C, 'high'),
    reason('AI_NO_RESPONSE', 'Không phản hồi / trả lời bị cắt')
  ] },
  { code: 'PROCEDURE', name_vi: 'Thủ tục hành chính & nộp hồ sơ', reasons: [
    reason('PRO_FORM_TEMPLATE_WRONG', 'Mẫu đơn sai quy định / sai phiên bản', C, 'high'),
    reason('PRO_MISSING_FIELD', 'Thiếu trường thông tin cần thiết'),
    reason('PRO_SUBMIT_FAILED', 'Không nộp được hồ sơ', C, 'high'),
    reason('PRO_DOSSIER_PDF_WRONG', 'File PDF / mã QR hồ sơ bị sai')
  ] },
  { code: 'CONTRACT', name_vi: 'Hợp đồng & biểu mẫu', reasons: [
    reason('CON_TEMPLATE_WRONG', 'Nội dung mẫu hợp đồng sai'),
    reason('CON_EXPORT_FAILED', 'Xuất file DOCX/PDF lỗi'),
    reason('CON_FORMAT_BROKEN', 'Định dạng / font chữ bị vỡ', C, 'low')
  ] },
  { code: 'DOCUMENT', name_vi: 'Tài liệu tải lên', reasons: [
    reason('DOC_UPLOAD_FAILED', 'Không tải lên được'),
    reason('DOC_OCR_WRONG', 'Trích xuất (OCR) sai dữ liệu')
  ] },
  { code: 'CONSULTATION', name_vi: 'Phiên tư vấn với luật sư', reasons: [
    reason('CSL_LAWYER_CONDUCT', 'Luật sư có thái độ / hành vi không đúng', ['citizen'], 'high', { requires_target: true }),
    reason('CSL_CLIENT_CONDUCT', 'Người dùng có hành vi xúc phạm / quấy rối', ['lawyer'], 'high', { requires_target: true }),
    reason('CSL_OFF_PLATFORM_PAYMENT', 'Yêu cầu giao dịch/chuyển khoản ngoài nền tảng', C, 'high', { requires_target: true }),
    reason('CSL_SPAM', 'Spam / quảng cáo', C, 'normal', { requires_target: true }),
    reason('CSL_CONNECTION', 'Lỗi kết nối, mất tin nhắn', C, 'normal', { requires_target: true })
  ] },
  { code: 'LAWYER_PROGRAM', name_vi: 'Hồ sơ luật sư', reasons: [
    reason('LAW_REVIEW_DELAY', 'Hồ sơ đăng ký chậm được duyệt', ['lawyer'], 'normal', { requires_target: true }),
    reason('LAW_PROFILE_WRONG', 'Thông tin chứng chỉ / hồ sơ hiển thị sai', ['lawyer'], 'normal', { requires_target: true }),
    reason('LAW_CASE_ASSIGNMENT', 'Lỗi nhận / phân công yêu cầu tư vấn', ['lawyer'], 'normal', { requires_target: true })
  ] },
  { code: 'LOCATION', name_vi: 'Tra cứu nơi nộp hồ sơ', reasons: [
    reason('LOC_WRONG_ADDRESS', 'Sai địa chỉ / giờ làm việc cơ quan', C, 'low')
  ] },
  { code: 'SECURITY', name_vi: 'Bảo mật & quyền riêng tư', reasons: [
    reason('SEC_DATA_LEAK', 'Thấy dữ liệu của người khác', C, 'critical'),
    reason('SEC_VULNERABILITY', 'Phát hiện lỗ hổng bảo mật', C, 'critical')
  ] },
  { code: 'SUGGESTION', name_vi: 'Góp ý & đề xuất', reasons: [
    reason('SUG_FEATURE', 'Đề xuất tính năng mới', C, 'low'),
    reason('SUG_UX', 'Góp ý giao diện / trải nghiệm', C, 'low')
  ] },
  { code: 'OTHER', name_vi: 'Khác', reasons: [
    reason('OTH_OTHER', 'Vấn đề khác', C, 'normal', { requires_note: true })
  ] }
];

export const QUICK_REASONS = [
  reason('QE_CANNOT_LOAD', 'Không tải được trang / dữ liệu'),
  reason('QE_NO_RESPONSE', 'Bấm nút không phản hồi'),
  reason('QE_WRONG_RESULT', 'Kết quả hiển thị sai'),
  reason('QE_SAVE_FAILED', 'Lưu / gửi không thành công', C, 'high'),
  reason('QE_FILE_ERROR', 'Tải lên / tải xuống file lỗi'),
  reason('QE_AI_ERROR', 'AI trả lời sai / không trả lời'),
  reason('QE_UI_BROKEN', 'Giao diện bị vỡ / hiển thị lỗi', C, 'low'),
  reason('QE_TOO_SLOW', 'Quá chậm', C, 'low'),
  reason('QE_OTHER', 'Lỗi khác', C, 'normal', { requires_note: true })
];

export const REJECT_REASONS = [
  { code: 'REJ_DUPLICATE', name_vi: 'Trùng với báo cáo đã có' },
  { code: 'REJ_NOT_REPRODUCIBLE', name_vi: 'Không tái hiện được lỗi' },
  { code: 'REJ_EXPECTED_BEHAVIOR', name_vi: 'Hệ thống hoạt động đúng thiết kế' },
  { code: 'REJ_INSUFFICIENT_INFO', name_vi: 'Thiếu thông tin, vui lòng gửi lại chi tiết hơn' },
  { code: 'REJ_OUT_OF_SCOPE', name_vi: 'Ngoài phạm vi hỗ trợ của nền tảng' },
  { code: 'REJ_ABUSE', name_vi: 'Nội dung spam / lạm dụng chức năng báo cáo' }
];

// PHẦN 4.3: FE gửi feature_code theo trang đang thao tác.
export const FEATURES = {
  AUTH_LOGIN: 'Đăng nhập', AUTH_SIGNUP: 'Đăng ký', AUTH_FORGOT_PASSWORD: 'Quên mật khẩu',
  ACCOUNT_PROFILE: 'Tài khoản', CCCD_VERIFY: 'Xác thực CCCD', AI_CHAT: 'Trợ lý AI',
  CONSULTATION_CHAT: 'Hỗ trợ trực tuyến', PROCEDURE_FORM: 'Tạo hồ sơ', PROCEDURE_SUBMIT: 'Nộp hồ sơ',
  PROCEDURE_DOSSIER: 'Hồ sơ đã nộp', LAND_FORM_MAU18: 'Mẫu 18 (đất đai)', BUSINESS_FORM: 'Mẫu hộ kinh doanh',
  FORM_LIBRARY: 'Thư viện mẫu đơn', CONTRACT_CATALOG: 'Mẫu đơn', CONTRACT_VIEWER: 'Xem mẫu đơn',
  CONTRACT_EXPORT: 'Xuất mẫu đơn', DOCUMENT_UPLOAD: 'Tải tài liệu', LOCATION_SEARCH: 'Tìm nơi nộp',
  LAWYER_REGISTRATION: 'Đăng ký luật sư', USER_DASHBOARD: 'Tổng quan hồ sơ', OTHER: 'Khác'
};

// Trang hiện tại → feature_code mặc định.
export const FEATURE_BY_PATH = {
  '/login': 'AUTH_LOGIN', '/signup': 'AUTH_SIGNUP', '/forgot-password': 'AUTH_FORGOT_PASSWORD',
  '/account': 'ACCOUNT_PROFILE', '/detail-information': 'CCCD_VERIFY', '/chatbox': 'CONSULTATION_CHAT',
  '/application-submission': 'PROCEDURE_FORM', '/dien-mau-don': 'LAND_FORM_MAU18', '/form-library': 'FORM_LIBRARY',
  '/document-storages': 'CONTRACT_CATALOG', '/document-viewer': 'CONTRACT_VIEWER', '/location-search': 'LOCATION_SEARCH',
  '/lawyer-registration': 'LAWYER_REGISTRATION', '/user-dashboard': 'USER_DASHBOARD'
};

export const STATUS_LABELS = {
  pending: 'Chờ xử lý', in_review: 'Đang xem xét', accepted: 'Đã chấp nhận',
  rejected: 'Bị từ chối', resolved: 'Đã khắc phục', cancelled: 'Đã hủy'
};
export const PRIORITY_LABELS = { low: 'Thấp', normal: 'Bình thường', high: 'Cao', critical: 'Khẩn cấp' };
export const KIND_LABELS = { ticket: 'Báo cáo', quick_error: 'Báo lỗi' };
export const AUDIENCE_LABELS = { all: 'Tất cả', citizen: 'Người dân', lawyer: 'Luật sư', admin: 'Quản trị viên' };
export const ROLE_LABELS = { citizen: 'Người dân', lawyer: 'Luật sư', admin: 'Quản trị viên' };

const ALL_REASONS = [...TICKET_CATEGORIES.flatMap((c) => c.reasons.map((r) => ({ ...r, category_code: c.code, kind: 'ticket' }))),
  ...QUICK_REASONS.map((r) => ({ ...r, category_code: null, kind: 'quick_error' }))];
export const REASON_BY_CODE = Object.fromEntries(ALL_REASONS.map((r) => [r.code, r]));
export const CATEGORY_BY_CODE = Object.fromEntries(TICKET_CATEGORIES.map((c) => [c.code, c]));
export const REJECT_BY_CODE = Object.fromEntries(REJECT_REASONS.map((r) => [r.code, r]));

export const reasonName = (code) => REASON_BY_CODE[code]?.name_vi || code || '';
export const categoryName = (code) => CATEGORY_BY_CODE[code]?.name_vi || code || '';
