# PRMS Frontend — HR Thin-Client Refactor Report

Frontend indexed 100% (84 files: 8 feature modules, 12 services, 40 pages/components, routes, store, utils). All duplicated HR business logic removed; the backend is now the single implementation of every HR rule. One file deleted, 14 modified. Plus 7 backend files (4 new, 3 modified) where the FE consumed endpoints that did not exist.

> `package.json` was not in the zip — run `npm remove xlsx` after applying: no file imports `xlsx` anymore.

---

## File
`src/features/humanResource/utils/staffExcelTemplate.js` — **DELETED**
## Reason
Entire file was duplicated backend responsibility (UC-14): client-side XLSX template generation, Excel parsing, per-row validation, duplicate detection, dictionary value lists.
## Removed duplicate logic
`downloadStaffTemplate()`, `parseStaffExcelFile()`, `validateStaffRow()`, VALID_* rule constants.
## Backend API used
Replaced by `GET /hr/staff/import/template`, `POST /hr/staff/import?dryRun=…`.
## Summary
No import business rule remains in React. Display-only constants (role/contract labels) moved to `src/utils/constants.js`.

## File
`src/features/humanResource/components/ImportExcelModal.jsx` — rewritten
## Reason
Implemented the documented import workflow as a thin client (UC-14 steps 1–7).
## Removed duplicate logic
Client parsing/validation/duplicate flagging; "valid rows only" client filtering.
## Backend API used
`GET /hr/staff/import/template` (blob) → `POST /hr/staff/import?dryRun=true` (multipart preview: totals + per-row errors from `StaffImportResultDto`) → `POST /hr/staff/import?dryRun=false` (confirm).
## Summary
3-step UI (upload → backend check → result) rendering exactly what the backend returns; progress/loading/success/failure states kept in antd.

## File
`src/features/humanResource/services/hrStaffService.js` — extended
## Reason
Single service layer over the implemented HR endpoints; reuses the existing `axiosClient` (JWT, 401 handling, unwrap).
## Backend API used
staff CRUD + `/hr/staff/search`, `/hr/staff/{id}`, `/hr/dashboard`, import (template/dryRun/confirm), `/hr/staff/export` (blob), `/hr/reports` + `/hr/reports/export` (blob), dictionaries.
## Summary
Added multipart upload + blob download helpers (`saveBlob`); contract-type label mapping kept (display-only).

## File
`src/features/humanResource/pages/HREmployeesPage.jsx`
## Reason
UC-01 contract alignment + removal of client import/export logic.
## Removed duplicate logic
`handleImportRows()` (sequential createStaff loop with client-side dictionary matching/role defaulting) and `handleExport()` (client XLSX generation of the staff table).
## Backend API used
`POST /hr/staff` (now returns one-time `temporaryPassword` — shown once in a success modal), `GET /hr/staff/export?from&to&format=xlsx` via date-range modal (UC-13), import modal wired to backend.
## Summary
Form now sends required `employeeCode`, `phone`, and marks job position/level/skills/contract required (mirrors backend BR-01/BR-02); new "Mã NV" column; export = backend-generated new-staff-accounts file.

## File
`src/features/humanResource/pages/HRDashboard.jsx`
## Reason
UC-39: dashboard figures must be computed live by the backend, not aggregated in React.
## Removed duplicate logic
Client-side status counting, 30-day new-hire/resignation window calculations.
## Backend API used
`GET /hr/dashboard` (`HrDashboardDto`); staff list retained only for the two headcount-by-team/position presentation tables.
## Summary
Added UC-39 skill-request & recruitment widgets (open requests, awaiting HR decision, hiring awaiting HR); removed stale "endpoint chưa có" note.

## File
`src/features/humanResource/pages/HRReportsPage.jsx`
## Reason
Page called a non-existent `GET /hr/reports` and generated the Excel client-side; also had a double-unwrap bug (`res.data` on an already-unwrapped response).
## Removed duplicate logic
Client XLSX workbook assembly of the HR report.
## Backend API used
`GET /hr/reports?from&to` (new backend endpoint), `GET /hr/reports/export` (backend-generated xlsx blob).
## Summary
Same UI; data and file both come from the backend.

## File
`src/features/shared/services/skillRequestService.js` — rewritten
## Reason
Service targeted imagined endpoints (`/schedule`, `/confirm-schedule`, `/evaluation`, `/apply`) and PascalCase statuses that don't exist on the backend.
## Backend API used
`/skill-requests` (list/detail/create/`{id}/decision`) and `/evaluation-schedules` (list/create/`{id}/respond`/`{id}/withdraw`/`{id}/result`).
## Summary
Status labels now match backend vocab (PENDING/SCHEDULED/REVIEWED/COMPLETED/REJECTED + schedule statuses + TL recommendation labels).

## File
`src/features/staff/pages/MySkillRequestsPage.jsx` — rewritten (UC-05/42)
## Backend API used
create: `{skillsetId, requestedLevelId?, justification, evidence?}`; schedules from `/evaluation-schedules`; respond `{decision: ACCEPT|DECLINE, reason}`.
## Summary
Requested level is now a JobLevel dropdown (backend expects an id); justification required (max 500); schedule response wired to the schedule entity, not the request.

## File
`src/features/teamLead/pages/SkillRequestReviewPage.jsx` — rewritten (UC-15/17)
## Backend API used
`POST /evaluation-schedules` (staffId, skillRequestId, proposedTime, scope), `PATCH …/withdraw`, `POST …/{id}/result` (`assessedLevelId`, `recommendation` UPGRADE/NO_CHANGE/NEEDS_TRAINING, `comments`).
## Summary
Actions follow the backend state machine: PENDING request → send schedule; PENDING schedule → withdraw; ACCEPTED schedule → record result (Pass/Fail replaced by documented level + recommendation).

## File
`src/features/humanResource/pages/HRSkillRequestsPage.jsx` — rewritten (UC-16)
## Removed duplicate logic
Client-side "Pass ⇒ apply / Fail ⇒ close" business decision.
## Backend API used
`PATCH /skill-requests/{id}/decision` `{decision: APPROVE|REJECT, newLevelId?, hrComment?}`.
## Summary
HR sees TL recommendation/assessed level/comment and decides; backend applies the profile change; fixed `res.data` double-unwrap.

## File
`src/features/shared/services/hiringRequirementService.js`
## Reason
Status keys were PascalCase (backend returns uppercase); hr-status payload had an unsupported `note`; RM cancel pointed at a non-existent endpoint.
## Backend API used
`/hiring-requirements` (+`?status=`), `…/decision`, `…/hr-status` `{status: INPROGRESS|FULFILLED|CANCELLED}`, cancel → existing `POST /resource-requests/{id}/recall` (same hiring_request entity).
## Summary
One label map matching backend statuses, shared by RM/HR/Director pages.

## File
`src/features/humanResource/pages/HRHiringRequirementsPage.jsx`
## Summary
Fixed `res.data` double-unwrap; status checks/options now uppercase; removed columns not in `HiringRequestDto` (teamName, hrStatusNote) and added Level + required-skills columns; removed unsupported `note` field.

## File
`src/features/ResourceManager/pages/HiringRequestsPage.jsx`
## Reason
UC-49 alignment: payload/field mismatches and broken response unwrapping.
## Removed duplicate logic
Local axios cancel call to a non-existent endpoint.
## Backend API used
`POST /hiring-requirements` (`jobPositionId` required, `jobLevelId` optional, `headcount`, `justification`, `skills:[{skillName}]` from the Skillset dictionary multi-select, `neededBy`) with UC-49 AF-02 handling: on 409, a confirm dialog resends with `confirmDuplicate=true`; cancel via `/resource-requests/{id}/recall`.
## Summary
Team field removed (hiring_request has no team column); skills free-text replaced by dictionary multi-select; history modal fields aligned to the DTO (`reason`, `decisionReason`, `decidedAt`).

## File
`src/services/adminService.js`
## Reason
Duplicate axios client (own instance, own JWT interceptor, no 401 handling) and 3 of 5 dictionary URLs pointed at the wrong paths.
## Removed duplicate logic
The second axios instance + per-call `.then(r => r.data)` unwrapping.
## Backend API used
`/dictionaries/job-levels|job-positions|skillsets`, `/admin/project-types|report-types`, admin dashboard/audit endpoints — all via the shared `axiosClient`.
## Summary
Consumer contract unchanged (service still returns plain data).

## File
`src/utils/constants.js`
## Summary
Gained `VALID_SYSTEM_ROLES` / `VALID_CONTRACT_TYPES` as display-only dropdown constants (moved from the deleted excel util).

---

## Backend files added/updated in this phase (single-source-of-truth support)

| File | Why |
|---|---|
| `util/SpreadsheetWriter.java` (new) | Shared CSV/XLSX writers; StaffImportExportService refactored onto it (its private copies removed) |
| `model/dto/hr/HrStaffingReportDto.java` (new) | FT-57 report shape the FE page renders |
| `service/HrReportService.java` (new) | Computes staffing changes/recruitment/training live; xlsx export with audit entry |
| `controller/HrReportController.java` (new) | `GET /api/hr/reports`, `GET /api/hr/reports/export` (HR only) |
| `service/StaffImportExportService.java` (modified) | Uses SpreadsheetWriter |
| `dto/requirement/CreateResourceRequirementRequest.java` (modified) | + optional `jobLevelId` (hiring_request.job_level_id existed but was never settable) |
| `service/ResourceRequirementService.java` (modified) | Persists the optional job level |

## Verification
- esbuild parse check passed on all 14 modified FE files (0 errors).
- Grep confirms zero remaining references to `xlsx`, deleted utilities, or the removed imagined endpoints.
- Full `npm run build` + backend `gradlew compileJava` must run on your machine (no registry access for Maven here; FE deps not shipped in the zip).
