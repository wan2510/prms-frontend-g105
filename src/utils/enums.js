// =====================================================================
// PRMS — Bảng enum tập trung (Backend là NGUỒN CHUẨN).
// Mọi giá trị key ở đây PHẢI trùng đúng chuỗi Backend trả về / chấp nhận.
// FE chỉ ánh xạ key -> nhãn/màu hiển thị, KHÔNG tự đặt giá trị mới.
//
// Nguồn (backend service):
//   ConflictService      : Open | InReview | Resolved | Escalated | Closed
//                          conflictType: OverAllocation | ScheduleOverlap |
//                          SkillMismatch | LeaveConflict | Other
//                          ProposalDto.responseStatus: Pending|Accepted|Rejected
//   ResourceRequirement/ResourceRequestService (hiring_request):
//                          PENDING | APPROVED | REJECTED | CANCELLED |
//                          INPROGRESS | FULFILLED
//   LeaveRequestService  : PENDING | APPROVED | REJECTED | CANCELLED
//   AllocationService    : AllocationDto.status (tính theo ngày):
//                          ACTIVE | UPCOMING | ENDED
//   ResourceInventoryService: available | allocated | over | on_leave
//   ReportService        : PENDING | REVIEWED | REJECTED
//   SkillRequestService  : PENDING | SCHEDULED | REVIEWED | COMPLETED | REJECTED
//   EvaluationSchedule   : PENDING | ACCEPTED | DECLINED | CANCELLED | COMPLETED
// =====================================================================

// ── Conflict case status ────────────────────────────────────────────
export const CONFLICT_STATUS = {
  Open:      { label: 'Mở',             badge: 'warning',    color: 'gold',  step: 0 },
  InReview:  { label: 'Đang phân tích', badge: 'processing', color: 'blue',  step: 1 },
  Resolved:  { label: 'Đã giải quyết',  badge: 'success',    color: 'green', step: 3 },
  Escalated: { label: 'Đã escalate',    badge: 'error',      color: 'red',   step: 3 },
  Closed:    { label: 'Đã đóng',        badge: 'default',    color: 'default', step: 3 },
};

export const CONFLICT_TYPE = {
  OverAllocation:  { label: 'Over-allocation', color: 'red' },
  ScheduleOverlap: { label: 'Trùng lịch',      color: 'orange' },
  SkillMismatch:   { label: 'Lệch kỹ năng',    color: 'purple' },
  LeaveConflict:   { label: 'Xung đột nghỉ phép', color: 'gold' },
  Other:           { label: 'Khác',            color: 'default' },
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
export const HIRING_STATUS = {
  PENDING:    { label: 'Chờ Director duyệt', color: 'gold',       badge: 'warning' },
  APPROVED:   { label: 'Đã duyệt',           color: 'blue',       badge: 'processing' },
  REJECTED:   { label: 'Từ chối',            color: 'red',        badge: 'error' },
  INPROGRESS: { label: 'Đang tuyển',         color: 'processing', badge: 'processing' },
  FULFILLED:  { label: 'Đã tuyển đủ',        color: 'green',      badge: 'success' },
  CANCELLED:  { label: 'Đã hủy',             color: 'default',    badge: 'default' },
};

// ── Leave request status ────────────────────────────────────────────
export const LEAVE_STATUS = {
  PENDING:   { label: 'Chờ duyệt',  color: 'gold',    badge: 'warning' },
  APPROVED:  { label: 'Đã duyệt',   color: 'green',   badge: 'success' },
  REJECTED:  { label: 'Từ chối',    color: 'red',     badge: 'error' },
  CANCELLED: { label: 'Đã hủy',     color: 'default', badge: 'default' },
};

// ── Assignment (AllocationDto.status — tính theo ngày) ──────────────
export const ASSIGNMENT_STATUS = {
  ACTIVE:   { label: 'Đang chạy',   color: 'processing', badge: 'processing' },
  UPCOMING: { label: 'Sắp tới',     color: 'warning',    badge: 'warning' },
  ENDED:    { label: 'Đã kết thúc', color: 'default',    badge: 'default' },
};

// ── Resource inventory status (ResourceInventoryDto.status) ─────────
export const RESOURCE_STATUS = {
  available: { label: 'Khả dụng',       color: 'success',    badge: '#52c41a' },
  allocated: { label: 'Đang phân bổ',   color: 'processing', badge: '#1677ff' },
  over:      { label: 'Over-allocated', color: 'error',      badge: '#ff4d4f' },
  on_leave:  { label: 'Nghỉ phép',      color: 'warning',    badge: '#faad14' },
};

// ── Report status (ReportService) ───────────────────────────────────
export const REPORT_STATUS = {
  PENDING:  { label: 'Chờ duyệt',   color: 'warning', badge: 'warning' },
  REVIEWED: { label: 'Đã duyệt',    color: 'success', badge: 'success' },
  REJECTED: { label: 'Đã từ chối',  color: 'error',   badge: 'error' },
};

// ── Skill update request status ─────────────────────────────────────
export const SKILL_REQUEST_STATUS = {
  PENDING:   { label: 'Chờ TL lên lịch đánh giá', color: 'default',    badge: 'default' },
  SCHEDULED: { label: 'Đã lên lịch — chờ đánh giá', color: 'processing', badge: 'processing' },
  REVIEWED:  { label: 'Chờ HR duyệt kết quả',     color: 'gold',       badge: 'warning' },
  COMPLETED: { label: 'Hoàn tất — đã cập nhật hồ sơ', color: 'success', badge: 'success' },
  REJECTED:  { label: 'Từ chối',                  color: 'error',      badge: 'error' },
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
export const TASK_STATUS = {
  TODO:  { label: 'To Do',  color: 'default',    badge: 'default' },
  DOING: { label: 'Doing',  color: 'processing', badge: 'processing' },
  DONE:  { label: 'Done',   color: 'success',    badge: 'success' },
};

// ── Trạng thái đồng bộ Azure DevOps ─────────────────────────────────
export const AZURE_SYNC_STATUS = {
  NOT_SYNCED: { label: 'Chưa đồng bộ', color: 'default' },
  SYNCED:     { label: 'Đã đồng bộ',   color: 'green' },
  FAILED:     { label: 'Đồng bộ lỗi',  color: 'red' },
};

// ── Project status (ProjectService — FT-21) ─────────────────────────
export const PROJECT_STATUS = {
  ACTIVE:    { label: 'Đang hoạt động', color: 'processing', badge: 'processing' },
  COMPLETED: { label: 'Hoàn thành',     color: 'success',    badge: 'success' },
  CANCELLED: { label: 'Đã hủy',         color: 'default',    badge: 'default' },
};

// ── Timesheet status (BF-07 / TimesheetService) ─────────────────────
export const TIMESHEET_STATUS = {
  SUBMITTED: { label: 'Chờ duyệt', color: 'gold',  badge: 'warning' },
  APPROVED:  { label: 'Đã duyệt',  color: 'green', badge: 'success' },
  REJECTED:  { label: 'Từ chối',   color: 'red',   badge: 'error' },
};
