import * as XLSX from 'xlsx';

// Thứ tự cột PHẢI khớp giữa template tải về và phần parse bên dưới.
// Map theo vị trí cột (index) thay vì theo tên cột tiếng Việt để không bị vỡ
// khi người dùng vô tình sửa nhẹ tiêu đề cột trong lúc điền liệu.
export const STAFF_TEMPLATE_HEADERS = [
  'Họ và tên',
  'Email',
  'Username',
  'Vị trí công việc',
  'Team',
  'Skill Level',
  'Loại hợp đồng',
  'Ngày bắt đầu (DD/MM/YYYY)',
  'Ngày kết thúc (DD/MM/YYYY)',
  'Vai trò hệ thống',   
];

const SAMPLE_ROWS = [
  ['Nguyen Van A', 'nguyenvana@prms.com', 'nguyenvana', 'DEV', 'Team Alpha', 'Mid', 'Full-time', '01/07/2026', '', 'STAFF'],
  ['Tran Thi B', 'tranthib@prms.com', 'tranthib', 'BA', 'Team Beta', 'Senior', 'Full-time', '15/07/2026', '', 'TEAM_LEAD'],
];

const VALID_SYSTEM_ROLES = ['STAFF', 'TEAM_LEAD', 'PROJECT_MANAGER', 'RESOURCE_MANAGER', 'HR'];
const VALID_SKILL_LEVELS = ['Junior', 'Mid', 'Senior', 'Lead'];
const VALID_CONTRACT_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contractor'];

/**
 * Sinh và tải về file Excel mẫu để HR điền thông tin nhân viên mới.
 * Sheet 2 "Huong_dan" liệt kê các giá trị hợp lệ cho HR điền đúng định dạng.
 */
export function downloadStaffTemplate() {
  const wb = XLSX.utils.book_new();

  const dataSheet = XLSX.utils.aoa_to_sheet([STAFF_TEMPLATE_HEADERS, ...SAMPLE_ROWS]);
  dataSheet['!cols'] = STAFF_TEMPLATE_HEADERS.map(() => ({ wch: 24 }));
  XLSX.utils.book_append_sheet(wb, dataSheet, 'Mau_Nhan_Vien');

  const guideRows = [
    ['Cột', 'Giá trị hợp lệ / Ghi chú'],
    ['Họ và tên', 'Bắt buộc'],
    ['Email', 'Bắt buộc, đúng định dạng email, không trùng với tài khoản đã có'],
    ['Username', 'Bắt buộc, không trùng với tài khoản đã có'],
    ['Vị trí công việc', 'Ví dụ: DEV, BA, TESTER, DESIGNER, DEVOPS...'],
    ['Skill Level', VALID_SKILL_LEVELS.join(' / ')],
    ['Loại hợp đồng', VALID_CONTRACT_TYPES.join(' / ')],
    ['Ngày bắt đầu', 'Bắt buộc, định dạng DD/MM/YYYY'],
    ['Ngày kết thúc', 'Để trống nếu nhân viên vẫn đang hoạt động'],
    ['Vai trò hệ thống', VALID_SYSTEM_ROLES.join(' / ')],
  ];
  const guideSheet = XLSX.utils.aoa_to_sheet(guideRows);
  guideSheet['!cols'] = [{ wch: 22 }, { wch: 60 }];
  XLSX.utils.book_append_sheet(wb, guideSheet, 'Huong_dan');

  XLSX.writeFile(wb, 'PRMS_Mau_Import_Nhan_Vien.xlsx');
}

/**
 * Đọc file Excel HR upload lên, trả về mảng object thô (chưa validate).
 * Dùng header:1 (mảng 2 chiều) rồi map theo index để không phụ thuộc
 * vào việc người dùng có gõ đúng 100% tiêu đề cột hay không.
 */
export function parseStaffExcelFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });

        const dataRows = rows
          .slice(1) // bỏ dòng header
          .filter((r) => r.some((cell) => String(cell).trim() !== ''));

        const mapped = dataRows.map((r, idx) => ({
          rowIndex: idx + 2, // số dòng thật trong file Excel (đã tính header)
          fullName: String(r[0] ?? '').trim(),
          email: String(r[1] ?? '').trim(),
          username: String(r[2] ?? '').trim(),
          jobTitle: String(r[3] ?? '').trim(),
          team: String(r[4] ?? '').trim(),
          skillLevel: String(r[5] ?? '').trim(),
          contractType: String(r[6] ?? '').trim(),
          startDate: String(r[7] ?? '').trim(),
          endDate: String(r[8] ?? '').trim(),
          systemRole: String(r[9] ?? '').trim().toUpperCase(),
        }));

        resolve(mapped);
      } catch {
        reject(new Error('Không đọc được file. Vui lòng dùng đúng file mẫu Excel.'));
      }
    };
    reader.onerror = () => reject(new Error('Không thể đọc file.'));
    reader.readAsArrayBuffer(file);
  });
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validate 1 dòng đã parse. Trả về { status, errors }.
 * status: 'valid' | 'duplicate' | 'error'
 * Trùng lặp được xác định theo Họ và tên + Team, theo đúng FT-09
 * ("Duplicate records matched by name + team are flagged for manual review").
 */
export function validateStaffRow(row, existingEmployees) {
  const errors = [];

  if (!row.fullName) errors.push('Thiếu họ và tên');
  if (!row.email) errors.push('Thiếu email');
  else if (!EMAIL_REGEX.test(row.email)) errors.push('Email không hợp lệ');
  if (!row.username) errors.push('Thiếu username');
  if (!row.startDate) errors.push('Thiếu ngày bắt đầu');
  if (row.systemRole && !VALID_SYSTEM_ROLES.includes(row.systemRole)) {
    errors.push(`Vai trò hệ thống không hợp lệ (${VALID_SYSTEM_ROLES.join('/')})`);
  }

  const existingEmailOrUsername = existingEmployees.some(
    (e) =>
      e.email.toLowerCase() === row.email.toLowerCase() ||
      e.username.toLowerCase() === row.username.toLowerCase()
  );
  if (existingEmailOrUsername) errors.push('Email hoặc username đã tồn tại trong hệ thống');

  if (errors.length > 0) return { status: 'error', errors };

  const isDuplicateNameTeam = existingEmployees.some(
    (e) =>
      e.fullName.toLowerCase() === row.fullName.toLowerCase() &&
      e.team.toLowerCase() === row.team.toLowerCase()
  );
  if (isDuplicateNameTeam) {
    return { status: 'duplicate', errors: ['Trùng họ tên + team với nhân viên đã có — cần soát lại thủ công'] };
  }

  return { status: 'valid', errors: [] };
}

export { VALID_SYSTEM_ROLES, VALID_SKILL_LEVELS, VALID_CONTRACT_TYPES };
