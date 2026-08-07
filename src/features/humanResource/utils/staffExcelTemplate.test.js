import { describe, it, expect, vi, beforeEach } from 'vitest';

// vi.mock(...) bị hoist lên đầu file (chạy trước mọi import/const bên dưới), nên
// biến dùng trong factory phải khai báo qua vi.hoisted() để tránh lỗi
// "Cannot access 'xlsxMock' before initialization".
const xlsxMock = vi.hoisted(() => ({
  utils: {
    book_new: vi.fn(() => ({ Sheets: {}, SheetNames: [] })),
    aoa_to_sheet: vi.fn((rows) => ({ __rows: rows })),
    book_append_sheet: vi.fn(),
    sheet_to_json: vi.fn(),
  },
  writeFile: vi.fn(),
  read: vi.fn(),
}));

vi.mock('xlsx', () => ({
  ...xlsxMock,
  utils: xlsxMock.utils,
}));

import * as XLSX from 'xlsx';
import {
  STAFF_TEMPLATE_HEADERS,
  downloadStaffTemplate,
  parseStaffExcelFile,
  validateStaffRow,
  VALID_SYSTEM_ROLES,
  VALID_SKILL_LEVELS,
  VALID_CONTRACT_TYPES,
} from './staffExcelTemplate';

describe('staffExcelTemplate — downloadStaffTemplate', () => {
  beforeEach(() => vi.clearAllMocks());

  it('tạo workbook với 2 sheet: Mau_Nhan_Vien và Huong_dan, rồi gọi writeFile', () => {
    downloadStaffTemplate();

    expect(XLSX.utils.book_new).toHaveBeenCalled();
    expect(XLSX.utils.aoa_to_sheet).toHaveBeenCalledTimes(2);
    expect(XLSX.utils.book_append_sheet).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      expect.anything(),
      'Mau_Nhan_Vien'
    );
    expect(XLSX.utils.book_append_sheet).toHaveBeenNthCalledWith(
      2,
      expect.anything(),
      expect.anything(),
      'Huong_dan'
    );
    expect(XLSX.writeFile).toHaveBeenCalledWith(expect.anything(), 'PRMS_Mau_Import_Nhan_Vien.xlsx');
  });

  it('sheet dữ liệu mẫu dùng đúng STAFF_TEMPLATE_HEADERS làm dòng đầu tiên', () => {
    downloadStaffTemplate();
    const firstCallRows = XLSX.utils.aoa_to_sheet.mock.calls[0][0];
    expect(firstCallRows[0]).toEqual(STAFF_TEMPLATE_HEADERS);
  });
});

describe('staffExcelTemplate — parseStaffExcelFile', () => {
  beforeEach(() => vi.clearAllMocks());

  it('parse các dòng dữ liệu (bỏ header), trim khoảng trắng và map đúng field theo cột', async () => {
    XLSX.read.mockReturnValue({
      SheetNames: ['Mau_Nhan_Vien'],
      Sheets: { Mau_Nhan_Vien: {} },
    });
    XLSX.utils.sheet_to_json.mockReturnValue([
      STAFF_TEMPLATE_HEADERS,
      [
        ' Nguyen Van A ',
        'a@prms.com',
        'nguyenvana',
        'DEV',
        'Team Alpha',
        'Mid',
        'Full-time',
        '01/07/2026',
        '',
        'staff',
      ],
    ]);

    const file = new File(['dummy'], 'staff.xlsx');
    const result = await parseStaffExcelFile(file);

    expect(result).toEqual([
      {
        rowIndex: 2,
        fullName: 'Nguyen Van A',
        email: 'a@prms.com',
        username: 'nguyenvana',
        jobTitle: 'DEV',
        team: 'Team Alpha',
        skillLevel: 'Mid',
        contractType: 'Full-time',
        startDate: '01/07/2026',
        endDate: '',
        systemRole: 'STAFF', // được uppercase
      },
    ]);
  });

  it('bỏ qua các dòng hoàn toàn trống', async () => {
    XLSX.read.mockReturnValue({ SheetNames: ['S'], Sheets: { S: {} } });
    XLSX.utils.sheet_to_json.mockReturnValue([
      STAFF_TEMPLATE_HEADERS,
      ['', '', '', '', '', '', '', '', '', ''],
      ['Nguyen Van B', 'b@prms.com', 'nguyenvanb', '', '', '', '', '', '', ''],
    ]);

    const result = await parseStaffExcelFile(new File(['x'], 'staff.xlsx'));
    expect(result).toHaveLength(1);
    expect(result[0].fullName).toBe('Nguyen Van B');
  });

  it('reject với thông báo lỗi thân thiện khi XLSX.read ném lỗi (file sai định dạng)', async () => {
    XLSX.read.mockImplementation(() => {
      throw new Error('corrupted');
    });

    await expect(parseStaffExcelFile(new File(['bad'], 'bad.xlsx'))).rejects.toThrow(
      'Không đọc được file. Vui lòng dùng đúng file mẫu Excel.'
    );
  });

  it('reject khi FileReader tự báo lỗi đọc file (reader.onerror)', async () => {
    const originalReadAsArrayBuffer = FileReader.prototype.readAsArrayBuffer;
    FileReader.prototype.readAsArrayBuffer = function mockReadAsArrayBuffer() {
      // Giả lập lỗi đọc file thật (khác với lỗi parse XLSX ở test trên)
      setTimeout(() => this.onerror && this.onerror(new Error('read failed')), 0);
    };

    await expect(parseStaffExcelFile(new File(['x'], 'x.xlsx'))).rejects.toThrow(
      'Không thể đọc file.'
    );

    FileReader.prototype.readAsArrayBuffer = originalReadAsArrayBuffer;
  });
});

describe('staffExcelTemplate — validateStaffRow', () => {
  const existingEmployees = [
    { email: 'exist@prms.com', username: 'existuser', fullName: 'Existing User', team: 'Team X' },
  ];

  const validRow = () => ({
    fullName: 'Nguyen Van A',
    email: 'newuser@prms.com',
    username: 'newuser',
    startDate: '01/07/2026',
    systemRole: 'STAFF',
    team: 'Team Alpha',
  });

  it('trả về status "valid" khi dòng dữ liệu hợp lệ và không trùng ai', () => {
    const result = validateStaffRow(validRow(), existingEmployees);
    expect(result).toEqual({ status: 'valid', errors: [] });
  });

  it('báo lỗi thiếu các trường bắt buộc', () => {
    const result = validateStaffRow(
      { fullName: '', email: '', username: '', startDate: '', systemRole: '', team: '' },
      []
    );
    expect(result.status).toBe('error');
    expect(result.errors).toEqual(
      expect.arrayContaining([
        'Thiếu họ và tên',
        'Thiếu email',
        'Thiếu username',
        'Thiếu ngày bắt đầu',
      ])
    );
  });

  it('báo lỗi email sai định dạng', () => {
    const result = validateStaffRow({ ...validRow(), email: 'not-an-email' }, []);
    expect(result.status).toBe('error');
    expect(result.errors).toContain('Email không hợp lệ');
  });

  it('báo lỗi vai trò hệ thống không hợp lệ', () => {
    const result = validateStaffRow({ ...validRow(), systemRole: 'SUPERADMIN' }, []);
    expect(result.status).toBe('error');
    expect(result.errors.some((e) => e.includes('Vai trò hệ thống không hợp lệ'))).toBe(true);
  });

  it('báo lỗi khi email đã tồn tại (không phân biệt hoa/thường)', () => {
    const result = validateStaffRow({ ...validRow(), email: 'EXIST@prms.com' }, existingEmployees);
    expect(result.status).toBe('error');
    expect(result.errors).toContain('Email hoặc username đã tồn tại trong hệ thống');
  });

  it('báo lỗi khi username đã tồn tại (không phân biệt hoa/thường)', () => {
    const result = validateStaffRow({ ...validRow(), username: 'ExistUser' }, existingEmployees);
    expect(result.status).toBe('error');
    expect(result.errors).toContain('Email hoặc username đã tồn tại trong hệ thống');
  });

  it('trả về status "duplicate" khi trùng họ tên + team với nhân viên đã có (nhưng email/username khác)', () => {
    const dup = [{ email: 'other@prms.com', username: 'otheruser', fullName: 'Nguyen Van A', team: 'Team Alpha' }];
    const result = validateStaffRow(validRow(), dup);
    expect(result.status).toBe('duplicate');
    expect(result.errors[0]).toMatch(/Trùng họ tên/);
  });

  it('KHÔNG coi là duplicate nếu chỉ trùng tên nhưng khác team', () => {
    const notDup = [{ email: 'other@prms.com', username: 'otheruser', fullName: 'Nguyen Van A', team: 'Team Beta' }];
    const result = validateStaffRow(validRow(), notDup);
    expect(result.status).toBe('valid');
  });

  it('lỗi trường bắt buộc được ưu tiên trả về trước khi kiểm tra duplicate', () => {
    const result = validateStaffRow({ ...validRow(), fullName: '' }, []);
    expect(result.status).toBe('error');
  });
});

describe('staffExcelTemplate — danh sách hằng số hợp lệ', () => {
  it('VALID_SYSTEM_ROLES / VALID_SKILL_LEVELS / VALID_CONTRACT_TYPES export đúng như dùng trong hướng dẫn', () => {
    expect(VALID_SYSTEM_ROLES).toEqual(['STAFF', 'TEAM_LEAD', 'PROJECT_MANAGER', 'RESOURCE_MANAGER', 'HR']);
    expect(VALID_SKILL_LEVELS).toEqual(['Junior', 'Mid', 'Senior', 'Lead']);
    expect(VALID_CONTRACT_TYPES).toEqual(['Full-time', 'Part-time', 'Internship', 'Contractor']);
  });
});
