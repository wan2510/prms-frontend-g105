# PRMS — Các luồng nghiệp vụ chính (để test trên localhost)

> Mô tả theo **giai đoạn + role**, kèm màn hình/route, thao tác và **kết quả mong đợi** ở mỗi bước.
> Mọi luồng mô tả theo **code đang chạy thật** (khi code lệch docs sẽ có ghi chú ⚠️ để bạn test đúng thứ đang có).

---

## 0. Chuẩn bị môi trường

- **Backend**: Spring Boot chạy `localhost:8080` (`spring.jpa.hibernate.ddl-auto=update` — tự tạo/ cập nhật bảng khi khởi động).
- **Frontend**: Vite chạy `localhost:5173`.
- **Sau các phiên gần đây phải restart backend** (đã thêm entity mới: `SystemConfig`, `Report`, `Milestone`, `ProjectScope`, và đổi cấu trúc `Vote`). Không cần chạy SQL tay — ddl-auto lo hết.
- **Tài khoản test** (theo seed của nhóm — nếu login không được thì tạo lại qua Luồng 1, hoặc kiểm tra bảng `user_account`). Mật khẩu mặc định: `Password@123`.

| Username | Role | Vào dashboard |
|---|---|---|
| `admin` | ADMIN | /admin/dashboard |
| `director` | DIRECTOR | /director/dashboard |
| `hr` | HR | /hr/dashboard |
| `rm` | RESOURCE_MANAGER | /rm/dashboard |
| `pm` | PROJECT_MANAGER | /pm/dashboard |
| `tl` | TEAM_LEAD | /tl/dashboard |
| `staff` | STAFF | /staff/dashboard |

**Mẹo test nhiều role cùng lúc**: mở mỗi role ở một cửa sổ ẩn danh (incognito) riêng để không đụng token trong localStorage.

---

## Luồng 1 — Onboarding nhân sự & quản lý tài khoản

**Mục tiêu**: tạo nhân viên mới → tài khoản tự sinh → Admin quản trị tài khoản đó.

* **Giai đoạn 1: HR tạo nhân viên** — HR vào `/hr/employees`, bấm **Thêm nhân viên**, nhập hồ sơ (họ tên, email, team, job position/level, skillset, loại hợp đồng, role hệ thống). Lưu.
  → Kết quả: BE tạo đồng thời `StaffMember` + `UserAccount` (sinh **mật khẩu tạm hiển thị 1 lần** — copy lại để đưa nhân viên). Dropdown Job Level chỉ hiện level còn active (đã fix SCR-16).
* **Giai đoạn 2: Nhân viên mới nhận tài khoản** — dùng username + mật khẩu tạm HR đưa để đăng nhập `/login`.
  → Kết quả: vào được dashboard theo role vừa gán.
* **Giai đoạn 3: Admin quản trị tài khoản** — Admin vào `/admin/users` thấy tài khoản mới trong danh sách (Username, Email, Role, Trạng thái, Lock, Last Login). Thử: **đổi role** (SCR-07), **khoá/mở khoá**, **reset mật khẩu** (hiện mật khẩu tạm 1 lần), **vô hiệu hoá/kích hoạt**.
  → Kết quả (kiểm tra Business Rule): Admin **không tự khoá/vô hiệu hoá chính mình**; **không gỡ được Admin ACTIVE cuối cùng**; vô hiệu hoá staff sẽ **huỷ các assignment tương lai** của họ.
* **Giai đoạn 4 (phụ, Admin)**: `/admin/dictionary` quản lý Job Level/Position/Skillset/Project Type/Report Type; `/admin/system-logs` xem nhật ký thao tác (mọi hành động ở trên đều ghi audit log).

⚠️ Lưu ý: `/admin/users` **không có nút "Thêm user"** — đúng thiết kế (tài khoản chỉ sinh từ HR tạo staff; SCR-06 chỉ Read, SCR-07 chỉ Update).

---

## Luồng 2 — Nghỉ phép (Leave Request)

**Mục tiêu**: Staff xin nghỉ → RM duyệt.

* **Giai đoạn 1: Staff tạo đơn** — Staff vào `/staff/leave-requests`, bấm tạo đơn: chọn loại nghỉ (Annual/Sick/Unpaid/…), ngày bắt đầu–kết thúc, lý do. Gửi.
  → Kết quả: đơn ở trạng thái **PENDING**. Staff có thể **hủy** khi còn PENDING.
* **Giai đoạn 2: RM nhận đơn từ Staff** — RM vào `/rm/leave-requests` thấy đơn PENDING → **Approve** hoặc **Reject** (kèm lý do).
  → Kết quả: nếu Approve mà khoảng nghỉ **trùng với assignment đã xác nhận** của staff → hệ thống hiện **cảnh báo trùng lịch** (vẫn cho duyệt, có ghi affectedAssignments).
* **Giai đoạn 3: Staff xem kết quả** — quay lại `/staff/leave-requests` thấy trạng thái **APPROVED/REJECTED** + lý do/ người duyệt.

---

## Luồng 3 — Cập nhật kỹ năng (Skill Request)

**Mục tiêu**: Staff xin cập nhật kỹ năng → TL đánh giá → HR quyết định.

* **Giai đoạn 1: Staff tạo yêu cầu** — Staff vào `/staff/skill-requests` tạo yêu cầu cập nhật kỹ năng (skillset, mức đề xuất). → trạng thái **PENDING**.
* **Giai đoạn 2: TL đánh giá** — TL vào `/tl/skill-requests`, xếp **lịch đánh giá** (evaluation schedule), staff phản hồi lịch, TL **ghi kết quả đánh giá** → chuyển **REVIEWED**.
* **Giai đoạn 3: HR quyết định** — HR vào `/hr/skill-requests` **Approve/Reject**.
  → Kết quả: nếu Approve → cập nhật skill vào hồ sơ staff.

⚠️ Lệch docs (C.4): code hiện cho HR **quyết định cả khi đơn còn PENDING** (bỏ qua bước TL REVIEWED). Khi test bạn sẽ thấy HR duyệt được ngay — đây là hành vi thật đang chạy, chưa chốt sửa.

---

## Luồng 4 — Dự án, Task, Planning (PM) + Director xem read-only

**Mục tiêu**: PM lập dự án → task → kế hoạch; Staff thấy task; Director giám sát.

* **Giai đoạn 1: PM tạo dự án** — PM vào `/pm/projects` → **Tạo dự án** (tên, trạng thái ACTIVE/COMPLETED/CANCELLED, Azure Project Id tuỳ chọn).
* **Giai đoạn 2: PM tạo & gán Task** — PM vào `/pm/tasks`, chọn dự án → **Tạo Task** (tiêu đề, mô tả, trạng thái TODO/DOING/DONE, **chọn Người được giao** — SCR-30). Sửa task đổi được người giao; để trống = bỏ gán (unassign).
  → Kết quả: cột "Người được giao" hiển thị nhân sự. Nếu đã cấu hình Azure (Luồng 9) có thể **Sync** task ↔ work item.
* **Giai đoạn 3: PM lập kế hoạch** — PM vào `/pm/planning`, chọn dự án → thêm **Milestone** (tên, target date, mô tả, trạng thái) và **Scope item** (mô tả, In/Out-of-Scope, ghi chú) — SCR-29. Không xoá milestone; muốn bỏ thì đặt trạng thái **Đã huỷ**.
* **Giai đoạn 4: Staff & Director** — Staff vào `/staff/my-tasks` thấy task được giao. Director vào `/director/projects`, `/director/tasks`, `/director/planning` **xem read-only toàn bộ** dự án của mọi PM (không có nút sửa/xoá).

⚠️ Lưu ý: `project` hiện **không có ngày bắt đầu/kết thúc**, nên rule "milestone phải nằm trong khoảng ngày dự án" **chưa được kiểm tra** (target date vẫn bắt buộc).

---

## Luồng 5 — Phân bổ nguồn lực → Xung đột → Bỏ phiếu phương án → Escalation ⭐ (luồng trung tâm)

**Mục tiêu**: RM phân bổ nhân sự, phát hiện over-allocation, tập thể đề xuất & bỏ phiếu phương án, không xong thì đẩy lên Director.

* **Giai đoạn 1: RM phân bổ nguồn lực** — RM vào `/rm/resources` (kho nhân sự) và `/rm/allocation-plan` để phân công nhân sự vào dự án theo **% allocation**.
  → Kết quả: nếu tổng % của một nhân sự **vượt ngưỡng 80%** → phát sinh **Conflict (over-allocation)**.
* **Giai đoạn 2: Conflict xuất hiện & RM phân tích** — Conflict hiện ở `/rm/conflicts` trạng thái **Open**. (Staff cũng tự báo được qua `/staff/raise-conflict`.) RM bấm **Analyse** → chuyển **InReview**.
* **Giai đoạn 3: Đề xuất & bỏ phiếu phương án (SCR-35/36)** — RM/PM/TL/Director vào `/{role}/resolve-ways` (ví dụ `/rm/resolve-ways`, `/pm/resolve-ways`, `/tl/resolve-ways`, `/director/resolve-ways`), chọn conflict:
  - **Đề xuất phương án** (Propose): chọn Resolution Type + mô tả → tạo phương án mới.
  - **Bỏ phiếu** (Vote): mỗi phương án bấm **Approve/Reject** kèm ý kiến. Có **đếm phiếu** (tally); **không bầu 2 lần** trên cùng phương án; đã bầu thì hiện "Bạn đã bầu: …".
  → Kết quả: số phiếu Approve/Reject cập nhật ngay trên từng phương án.
* **Giai đoạn 4: RM chuyển lên Director** — nếu bỏ phiếu **chưa đạt đồng thuận**, RM bấm **Chuyển lên Director** (chỉ RM, khi InReview) → tạo escalation, conflict thành **Escalated**.
* **Giai đoạn 5: Director quyết định** — Director vào `/director/escalations` xem gói escalation → **ghi quyết định ràng buộc**. RM **implement** quyết định → conflict **Resolved/Closed**.

⚠️ 2 điểm khi test:
1. **Allocation Request (SCR-47/48/49) vẫn là RM-centric** trong code (RM tự phân bổ), **chưa** đúng luồng docs "PM tạo request → TL đề xuất ứng viên". Bạn test theo RM.
2. Trong màn resolve-ways vẫn tồn tại **song song** cơ chế cũ: PM/TL "Accept/Reject" một đề xuất (ở `/pm/conflicts`, `/tl/conflicts`) — khác với cơ chế **Vote** mới có tally. Cả hai cùng chạy.

---

## Luồng 6 — Báo cáo (Report)

**Mục tiêu**: TL/PM/RM/HR nộp báo cáo → RM duyệt → Director/HR xem.

* **Giai đoạn 1: Người gửi tạo báo cáo** — TL `/tl/reports`, PM `/pm/reports`, RM `/rm/reports`, HR `/hr/report-list`: bấm **Tạo báo cáo** (Report Type + nội dung, dự án tuỳ chọn) — SCR-40 → **PENDING**. Sửa được khi còn PENDING (SCR-41, chỉ báo cáo của chính mình).
* **Giai đoạn 2: RM duyệt** — RM `/rm/reports` **Approve** (→ REVIEWED) hoặc **Reject** (kèm ghi chú).
* **Giai đoạn 3: Xem theo phạm vi** — Director `/director/reports` và HR `/hr/report-list` xem **toàn trung tâm**; TL chỉ xem báo cáo **team mình**, PM chỉ **dự án mình** (+ báo cáo của chính mình). BE tự lọc scope theo role.

---

## Luồng 7 — Timesheet

**Mục tiêu**: Staff khai báo giờ làm → TL duyệt.

* **Giai đoạn 1: Staff nhập** — Staff `/staff/timesheet` khai giờ làm theo task/tuần → **SUBMITTED**.
* **Giai đoạn 2: TL duyệt** — TL `/tl/timesheets` **Approve/Reject** timesheet của team.

---

## Luồng 8 — Tuyển dụng (Hiring Request)

**Mục tiêu**: RM đề xuất tuyển → Director duyệt → HR xử lý.

* **Giai đoạn 1: RM tạo yêu cầu** — RM `/rm/hiring-requests` tạo yêu cầu (vị trí, skill, số lượng, thời gian cần) → **PENDING**.
* **Giai đoạn 2: Director duyệt** — Director `/director/hr-requests` **Approve/Reject** (kèm lý do).
* **Giai đoạn 3: HR xử lý** — HR `/hr/hiring-requirements` theo dõi & cập nhật tiến độ tuyển (INPROGRESS → FULFILLED).

---

## Luồng 9 — Cấu hình Azure DevOps & đồng bộ Task (SCR-53)

**Mục tiêu**: Admin cấu hình tích hợp → PM đồng bộ task với Azure.

* **Giai đoạn 1: Admin cấu hình** — Admin `/admin/system-config` nhập **Organization** + **PAT**, bấm **Test Connection** (kiểm tra kết nối), rồi **Save Config**.
  → Kết quả: thẻ trạng thái "Connected"; PAT chỉ hiển thị dạng ẩn (••••+4 ký tự cuối), không lộ plaintext.
* **Giai đoạn 2: PM liên kết & đồng bộ** — PM `/pm/projects` điền **Azure Project Id** cho dự án; `/pm/tasks` **Sync** từng task ↔ work item, hoặc **Import từ Azure**. Admin có thể **Manual Sync** toàn bộ ở `/admin/system-config` và xem bảng "Synced data".

⚠️ Bảo mật (đã báo): PAT thật đang hard-code làm default trong `application.properties` (đã commit git) — production cần revoke + đưa vào biến môi trường. Tạm để lại theo yêu cầu.

---

## Luồng 10 — Dashboard theo role (kiểm tra nhanh)

Mỗi role có dashboard tổng hợp số liệu live: `/admin/dashboard`, `/director/dashboard`, `/hr/dashboard`, `/rm/dashboard`, `/pm/dashboard`, `/tl/dashboard`, `/staff/dashboard`. Đăng nhập từng role và mở dashboard để xác nhận số liệu (số nhân sự, conflict, report chờ duyệt, task…) hiển thị không lỗi.

---

## Thứ tự test đề xuất (để dữ liệu nối tiếp nhau)

1. **Luồng 1** (tạo staff → có dữ liệu người dùng) →
2. **Luồng 4** (PM tạo dự án + task + gán staff) →
3. **Luồng 5** (RM phân bổ → conflict → vote → escalate) — luồng trọng tâm →
4. **Luồng 6** (report), **Luồng 2/3/7/8** (leave/skill/timesheet/hiring) — độc lập, test bất kỳ lúc nào →
5. **Luồng 9** (Azure) nếu có tài khoản Azure DevOps thật; không có thì bỏ qua (các nút Azure tự khoá khi chưa cấu hình).

---

## Bảng tra nhanh route ↔ màn hình theo role

- **Admin**: dashboard, users, dictionary, project-terms, report-terms, **system-config**, system-logs
- **Director**: dashboard, **projects, tasks, planning**, conflicts, **resolve-ways**, escalations, hr-requests, reports
- **HR**: dashboard, employees, skill-requests, hiring-requirements, **report-list**, reports(FT-57)
- **RM**: dashboard, resources, resource-requests, allocation-plan, conflicts, **resolve-ways**, hiring-requests, leave-requests, reports
- **PM**: dashboard, projects, tasks, **planning**, conflicts, **resolve-ways**, reports
- **TL**: dashboard, team, skill-requests, timesheets, conflicts, **resolve-ways**, reports
- **Staff**: dashboard, my-tasks, schedule, skill-requests, timesheet, leave-requests, raise-conflict

> **In đậm** = màn hình mới/được bổ sung trong các phiên gần đây (SCR-16/27/28/30/35/36/39/40/41/42/53/29 + Account + HR report list).
