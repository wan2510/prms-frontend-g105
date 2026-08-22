// =====================================================================
// PRMS — Bảng enum tập trung (Backend là NGUỒN CHUẨN).
// Mọi giá trị key ở đây PHẢI trùng đúng chuỗi Backend trả về / chấp nhận.
// FE chỉ ánh xạ key -> nhãn/màu hiển thị, KHÔNG tự đặt giá trị mới.
//
// Nguồn (backend service):
//   ConflictService      : DETECTED | ANALYSING | RESOLVING | RAISING | DECIDED | UPDATED | CLOSED
//                          conflictType: OVER_ALLOCATION | SCHEDULE_OVERLAP |
//                          SKILL_MISMATCH | LEAVE_CONFLICT | OTHER
//                          ProposalDto.responseStatus: Pending|Accepted|Rejected (resolution_proposal — không có CHECK)
//   ResourceRequirement/ResourceRequestService (hiring_request):
//                          PENDING | APPROVED | REJECTED | CANCELLED |
//                          INPROGRESS | FULFILLED
//   LeaveRequestService  : PENDING | ACCEPTED | REJECTED | CANCELLED
//   AllocationService    : AllocationDto.status (tính theo ngày):
//                          ACTIVE | UPCOMING | ENDED
//   ResourceInventoryService: available | allocated | over | on_leave
//   ReportService        : SENT | RECEIVED | ARCHIVED (DB chk_report_status: DRAFT|SENT|RECEIVED|ARCHIVED|DELETED)
//   SkillRequestService  : PENDING | SCHEDULED | REVIEWED | COMPLETED | REJECTED
//   EvaluationSchedule   : PENDING | ACCEPTED | DECLINED | CANCELLED | COMPLETED
// =====================================================================

// ── Conflict case status (khớp DB chk_conflict_status) ──────────────
// DETECTED|ANALYSING|RESOLVING|RAISING|DECIDED|UPDATED|CLOSED
export const CONFLICT_STATUS = {
  DETECTED:  { label: 'Mới phát hiện',  badge: 'warning',    color: 'gold',    step: 0 },
  ANALYSING: { label: 'Đang phân tích', badge: 'processing', color: 'blue',    step: 1 },
  RESOLVING: { label: 'Đang xử lý',     badge: 'processing', color: 'cyan',    step: 2 },
  RAISING:   { label: 'Đã escalate',    badge: 'error',      color: 'red',     step: 2 },
  DECIDED:   { label: 'Đã quyết định',  badge: 'success',    color: 'green',   step: 3 },
  UPDATED:   { label: 'Đã cập nhật',    badge: 'processing', color: 'blue',    step: 2 },
  CLOSED:    { label: 'Đã đóng',        badge: 'default',    color: 'default', step: 3 },
};

// khớp DB chk_conflict_type
export const CONFLICT_TYPE = {
  OVER_ALLOCATION:  { label: 'Over-allocation', color: 'red' },
  SCHEDULE_OVERLAP: { label: 'Trùng lịch',      color: 'orange' },
  SKILL_MISMATCH:   { label: 'Lệch kỹ năng',    color: 'purple' },
  LEAVE_CONFLICT:   { label: 'Xung đột nghỉ phép', color: 'gold' },
  OTHER:            { label: 'Khác',            color: 'default' },
};

// ProposalDto.responseStatus (Title-case như Backend)
export const PROPOSAL_STATUS = {
  Pending:  { label: 'Đang chờ phản hồi', color: 'gold',  badge: 'processing' },
  Accepted: { label: 'Được chấp nhận',    color: 'green', badge: 'success' },
  Rejected: { label: 'Bị từ chối',        color: 'red',   badge: 'error' },
};

// Loại phương án (ProposalDto.optionType) — FE gửi & BE lưu nguyên chuỗi này.
export const RESOLUTION_TYPE = {
  ADJUST_TIMELINE:      { label: 'Điều chỉnh timeline' },
  REBALANCE_ALLOCATION: { label: 'Cân bằng lại % phân bổ' },
  SUBSTITUTE_STAFF:     { label: 'Thay thế nhân sự' },
  INITIATE_TRAINING:    { label: 'Kế hoạch đào tạo' },
};

// ── Hiring / Resource request status (hiring_request) ───────────────
// chk_hrq_status KHÔNG có INPROGRESS → luồng: APPROVED → FULFILLED trực tiếp.
export const HIRING_STATUS = {
  PENDING:    { label: 'Chờ Director duyệt', color: 'gold',       badge: 'warning' },
  APPROVED:   { label: 'Đã duyệt',           color: 'blue',       badge: 'processing' },
  REJECTED:   { label: 'Từ chối',            color: 'red',        badge: 'error' },
  FULFILLED:  { label: 'Đã tuyển đủ',        color: 'green',      badge: 'success' },
  CANCELLED:  { label: 'Đã hủy',             color: 'default',    badge: 'default' },
};

// ── Leave request status (khớp DB chk_leave_status: PENDING|ACCEPTED|REJECTED|CANCELLED) ──
export const LEAVE_STATUS = {
  PENDING:   { label: 'Chờ duyệt',  color: 'gold',    badge: 'warning' },
  ACCEPTED:  { label: 'Đã duyệt',   color: 'green',   badge: 'success' },
  REJECTED:  { label: 'Từ chối',    color: 'red',     badge: 'error' },
  CANCELLED: { label: 'Đã hủy',     color: 'default', badge: 'default' },
};

// ── Assignment: HAI khái niệm KHÁC NHAU, không được dùng lẫn ────────
// (1) PERSISTED ROW STATUS — trạng thái nghiệp vụ của dòng allocation trong DB
//     (chk_alloc_status, backend ghi CHỮ HOA). Đây là status thật để so/ghi.
export const ASSIGNMENT_STATUS = {
  PROPOSED:  { label: 'Chờ xác nhận',   color: 'default',    badge: 'default' },
  CONFIRMED: { label: 'Đã xác nhận',    color: 'processing', badge: 'processing' },
  ACTIVE:    { label: 'Đang thực hiện', color: 'success',    badge: 'processing' },
  COMPLETED: { label: 'Hoàn thành',     color: 'purple',     badge: 'success' },
  CANCELLED: { label: 'Đã hủy',         color: 'error',      badge: 'error' },
};

// (2) DERIVED TIMELINE STATUS — trạng thái SUY RA từ khoảng ngày vs hôm nay
//     (AllocationDto.status của AllocationService), CHỈ để hiển thị, KHÔNG ghi DB.
export const ASSIGNMENT_TIMELINE_STATUS = {
  ACTIVE:   { label: 'Đang chạy',   color: 'processing', badge: 'processing' },
  UPCOMING: { label: 'Sắp tới',     color: 'warning',    badge: 'warning' },
  ENDED:    { label: 'Đã kết thúc', color: 'default',    badge: 'default' },
};

// ── Resource inventory status (ResourceInventoryDto.status) ─────────
// badge dùng TOKEN antd (success/processing/error/warning), không hardcode hex,
// để đồng bộ với toàn bộ semantic design system.
export const RESOURCE_STATUS = {
  available: { label: 'Khả dụng',       color: 'success',    badge: 'success' },
  allocated: { label: 'Đang phân bổ',   color: 'processing', badge: 'processing' },
  over:      { label: 'Over-allocated', color: 'error',      badge: 'error' },
  on_leave:  { label: 'Nghỉ phép',      color: 'warning',    badge: 'warning' },
};

// ── Allocation Request status (chk_ar_status — khớp SRS §Data/AllocationRequest:
//    PENDING→SUBMITTED→REVIEWED→ALLOCATED→FULFILLED·CONFLICTED·CANCELLED).
//    Đặt tại đây làm SOURCE OF TRUTH; allocationRequestService.js re-export lại
//    để không phá vỡ các import cũ. `badge` = antd Badge status.
export const ALLOCATION_REQUEST_STATUS = {
  PENDING:    { badge: 'default',    color: 'default',    label: 'Chờ RM duyệt' },
  SUBMITTED:  { badge: 'processing', color: 'processing', label: 'Đang mở cho TL' },
  REVIEWED:   { badge: 'warning',    color: 'warning',    label: 'Chờ RM quyết định' },
  ALLOCATED:  { badge: 'success',    color: 'success',    label: 'Đã phân bổ' },
  CONFLICTED: { badge: 'error',      color: 'error',      label: 'Xung đột' },
  CANCELLED:  { badge: 'default',    color: 'default',    label: 'Đã huỷ' },
  FULFILLED:  { badge: 'success',    color: 'success',    label: 'Hoàn tất' },
};
/** Alias tương thích: tên cũ AR_STATUS vẫn dùng được. */
export const AR_STATUS = ALLOCATION_REQUEST_STATUS;

// ── Report status (khớp DB chk_report_status: DRAFT|SENT|RECEIVED|ARCHIVED|DELETED) ──
// Ánh xạ nghiệp vụ: SENT = chờ RM duyệt, RECEIVED = đã duyệt, ARCHIVED = bị từ chối/lưu trữ.
export const REPORT_STATUS = {
  DRAFT:    { label: 'Nháp',       color: 'default', badge: 'default' },
  SENT:     { label: 'Chờ duyệt',  color: 'warning', badge: 'warning' },
  RECEIVED: { label: 'Đã duyệt',   color: 'success', badge: 'success' },
  ARCHIVED: { label: 'Đã từ chối', color: 'error',   badge: 'error' },
  DELETED:  { label: 'Đã xoá',     color: 'default', badge: 'default' },
};

// ── Skill update request status ─────────────────────────────────────
// Khớp DB chk_sur_status: PENDING | TESTING | PASSED | NOT_PASSED | CANCELLED.
// TESTING gộp cả "đã lên lịch" và "đã có kết quả chờ HR" (DB không phân biệt) —
// FE dựa vào assessedAt/assessedByName để biết đã có kết quả hay chưa.
export const SKILL_REQUEST_STATUS = {
  PENDING:    { label: 'Chờ lên lịch đánh giá',        color: 'default',    badge: 'default' },
  TESTING:    { label: 'Đang đánh giá',                color: 'processing', badge: 'processing' },
  PASSED:     { label: 'Đạt — đã cập nhật hồ sơ',      color: 'success',    badge: 'success' },
  NOT_PASSED: { label: 'Không đạt',                    color: 'error',      badge: 'error' },
  CANCELLED:  { label: 'Đã huỷ',                       color: 'default',    badge: 'default' },
};

// ── Evaluation schedule status ──────────────────────────────────────
export const EVALUATION_SCHEDULE_STATUS = {
  PENDING:   { label: 'Chờ Staff phản hồi', color: 'processing', badge: 'processing' },
  ACCEPTED:  { label: 'Staff đã đồng ý',    color: 'blue',       badge: 'processing' },
  DECLINED:  { label: 'Staff từ chối',      color: 'warning',    badge: 'warning' },
  CANCELLED: { label: 'TL đã thu hồi',      color: 'default',    badge: 'default' },
  COMPLETED: { label: 'Đã có kết quả đánh giá', color: 'success', badge: 'success' },
};

// ── Helpers ─────────────────────────────────────────────────────────
/** Lấy nhãn hiển thị; fallback về chính giá trị nếu Backend thêm trạng thái mới. */
export const labelOf = (map, value) => map?.[value]?.label ?? value ?? '';
/** Lấy màu (AntD color) an toàn. */
export const colorOf = (map, value) => map?.[value]?.color ?? 'default';
/** Lấy badge status an toàn. */
export const badgeOf = (map, value) => map?.[value]?.badge ?? 'default';
/** Options cho Select/Tabs: [{ value, label }]. */
export const optionsOf = (map) =>
  Object.entries(map).map(([value, cfg]) => ({ value, label: cfg.label }));

// ── Task status (PRMS Task — BF-03/FT-23) ───────────────────────────
// Đồng bộ ĐÚNG bộ giá trị của DB CHECK `chk_task_status`:
//   PENDING | RECEIVED | REQUESTING | CHECKED | SUBMITTED | FULFILLED | CANCELLED
// Vòng đời gắn với workflow timesheet: PENDING (PM giao, chờ staff nhận)
//   → RECEIVED (staff đã nhận việc) → SUBMITTED (staff nộp task, chờ PM duyệt)
//   → FULFILLED (PM duyệt = hoàn thành). REQUESTING = PM trả lại kèm lý do,
//   staff sửa rồi nộp lại. CHECKED cho bước rà soát,
//   CANCELLED khi huỷ.
export const TASK_STATUS = {
  PENDING:    { label: 'Chờ nhận',        color: 'default',    badge: 'default' },
  RECEIVED:   { label: 'Đã nhận',         color: 'processing', badge: 'processing' },
  REQUESTING: { label: 'Yêu cầu bổ sung', color: 'orange',     badge: 'warning' },
  CHECKED:    { label: 'Đã kiểm tra',     color: 'cyan',       badge: 'processing' },
  SUBMITTED:  { label: 'Chờ duyệt',       color: 'gold',       badge: 'warning' },
  FULFILLED:  { label: 'Hoàn thành',      color: 'success',    badge: 'success' },
  CANCELLED:  { label: 'Đã huỷ',          color: 'default',    badge: 'default' },
};

// ── Trạng thái đồng bộ Azure DevOps ─────────────────────────────────
export const AZURE_SYNC_STATUS = {
  NOT_SYNCED: { label: 'Chưa đồng bộ', color: 'default' },
  SYNCED:     { label: 'Đã đồng bộ',   color: 'green' },
  FAILED:     { label: 'Đồng bộ lỗi',  color: 'red' },
};

// ── Project status (ProjectService — FT-21) ─────────────────────────
// Khớp DB chk_project_status (CREATED|PENDING|ACTIVE|DELAYED|CANCELLED|FULFILLED|REACTIVATED).
// "Hoàn thành" = FULFILLED (DB không có COMPLETED). PM chỉ dùng 3 trạng thái này.
export const PROJECT_STATUS = {
  ACTIVE:    { label: 'Đang hoạt động', color: 'processing', badge: 'processing' },
  FULFILLED: { label: 'Hoàn thành',     color: 'success',    badge: 'success' },
  CANCELLED: { label: 'Đã hủy',         color: 'default',    badge: 'default' },
};

// ── Timesheet status (BF-07 / TimesheetService) ─────────────────────
export const TIMESHEET_STATUS = {
  SUBMITTED: { label: 'Chờ duyệt', color: 'gold',  badge: 'warning' },
  APPROVED:  { label: 'Đã duyệt',  color: 'green', badge: 'success' },
  REJECTED:  { label: 'Từ chối',   color: 'red',   badge: 'error' },
};
