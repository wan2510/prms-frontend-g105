import { describe, it, expect } from 'vitest';
import {
  CONFLICT_STATUS,
  CONFLICT_TYPE,
  PROPOSAL_STATUS,
  HIRING_STATUS,
  LEAVE_STATUS,
  ASSIGNMENT_STATUS,
  RESOURCE_STATUS,
  REPORT_STATUS,
  SKILL_REQUEST_STATUS,
  TASK_STATUS,
  PROJECT_STATUS,
  TIMESHEET_STATUS,
  labelOf,
  colorOf,
  badgeOf,
  optionsOf,
} from './enums';

describe('enums — helper labelOf/colorOf/badgeOf', () => {
  it('labelOf trả về label đúng khi value tồn tại trong map', () => {
    expect(labelOf(LEAVE_STATUS, 'PENDING')).toBe('Chờ duyệt');
  });

  it('labelOf fallback về chính value khi Backend trả trạng thái mới chưa có trong map', () => {
    expect(labelOf(LEAVE_STATUS, 'SOME_NEW_STATUS')).toBe('SOME_NEW_STATUS');
  });

  it('labelOf trả về chuỗi rỗng khi value là null/undefined', () => {
    expect(labelOf(LEAVE_STATUS, null)).toBe('');
    expect(labelOf(LEAVE_STATUS, undefined)).toBe('');
  });

  it('labelOf không throw khi map là null/undefined', () => {
    expect(labelOf(null, 'PENDING')).toBe('PENDING');
    expect(labelOf(undefined, 'PENDING')).toBe('PENDING');
  });

  it('colorOf fallback về "default" khi value không có trong map', () => {
    expect(colorOf(LEAVE_STATUS, 'PENDING')).toBe('gold');
    expect(colorOf(LEAVE_STATUS, 'UNKNOWN')).toBe('default');
  });

  it('badgeOf fallback về "default" khi value không có trong map', () => {
    expect(badgeOf(LEAVE_STATUS, 'PENDING')).toBe('warning');
    expect(badgeOf(LEAVE_STATUS, 'UNKNOWN')).toBe('default');
  });
});

describe('enums — optionsOf', () => {
  it('chuyển map thành mảng { value, label } giữ đúng key gốc làm value', () => {
    const options = optionsOf(LEAVE_STATUS);
    expect(options).toEqual([
      { value: 'PENDING', label: 'Chờ duyệt' },
      { value: 'ACCEPTED', label: 'Đã duyệt' },
      { value: 'REJECTED', label: 'Từ chối' },
      { value: 'CANCELLED', label: 'Đã hủy' },
    ]);
  });

  it('optionsOf trên map rỗng trả về mảng rỗng', () => {
    expect(optionsOf({})).toEqual([]);
  });
});

describe('enums — khớp đúng bộ giá trị CHECK constraint của DB', () => {
  it('CONFLICT_STATUS có đủ 7 trạng thái khớp chk_conflict_status', () => {
    expect(Object.keys(CONFLICT_STATUS).sort()).toEqual(
      ['DETECTED', 'ANALYSING', 'RESOLVING', 'RAISING', 'DECIDED', 'UPDATED', 'CLOSED'].sort()
    );
  });

  it('CONFLICT_TYPE có đủ 5 loại xung đột', () => {
    expect(Object.keys(CONFLICT_TYPE).sort()).toEqual(
      ['OVER_ALLOCATION', 'SCHEDULE_OVERLAP', 'SKILL_MISMATCH', 'LEAVE_CONFLICT', 'OTHER'].sort()
    );
  });

  it('PROPOSAL_STATUS dùng Title-Case đúng như Backend trả về (không phải UPPER_CASE)', () => {
    expect(Object.keys(PROPOSAL_STATUS)).toEqual(['Pending', 'Accepted', 'Rejected']);
  });

  it('HIRING_STATUS không có INPROGRESS (chk_hrq_status không có trạng thái này)', () => {
    expect(Object.keys(HIRING_STATUS)).not.toContain('INPROGRESS');
    expect(Object.keys(HIRING_STATUS).sort()).toEqual(
      ['PENDING', 'APPROVED', 'REJECTED', 'FULFILLED', 'CANCELLED'].sort()
    );
  });

  it('LEAVE_STATUS khớp chk_leave_status: PENDING|ACCEPTED|REJECTED|CANCELLED', () => {
    expect(Object.keys(LEAVE_STATUS).sort()).toEqual(
      ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED'].sort()
    );
  });

  it('ASSIGNMENT_STATUS có 3 trạng thái tính theo ngày', () => {
    expect(Object.keys(ASSIGNMENT_STATUS).sort()).toEqual(['ACTIVE', 'UPCOMING', 'ENDED'].sort());
  });

  it('RESOURCE_STATUS dùng key lowercase (khác các map khác dùng UPPERCASE)', () => {
    expect(Object.keys(RESOURCE_STATUS).sort()).toEqual(
      ['available', 'allocated', 'over', 'on_leave'].sort()
    );
  });

  it('REPORT_STATUS khớp chk_report_status gồm cả DRAFT và DELETED', () => {
    expect(Object.keys(REPORT_STATUS).sort()).toEqual(
      ['DRAFT', 'SENT', 'RECEIVED', 'ARCHIVED', 'DELETED'].sort()
    );
  });

  it('SKILL_REQUEST_STATUS khớp chk_sur_status', () => {
    expect(Object.keys(SKILL_REQUEST_STATUS).sort()).toEqual(
      ['PENDING', 'TESTING', 'PASSED', 'NOT_PASSED', 'CANCELLED'].sort()
    );
  });

  it('TASK_STATUS khớp chk_task_status với đủ 7 trạng thái workflow', () => {
    expect(Object.keys(TASK_STATUS).sort()).toEqual(
      ['PENDING', 'RECEIVED', 'REQUESTING', 'CHECKED', 'SUBMITTED', 'FULFILLED', 'CANCELLED'].sort()
    );
  });

  it('PROJECT_STATUS chỉ có 3 trạng thái PM dùng, KHÔNG có COMPLETED (dùng FULFILLED)', () => {
    expect(Object.keys(PROJECT_STATUS).sort()).toEqual(['ACTIVE', 'FULFILLED', 'CANCELLED'].sort());
    expect(PROJECT_STATUS.COMPLETED).toBeUndefined();
  });

  it('TIMESHEET_STATUS có đủ 3 trạng thái duyệt timesheet', () => {
    expect(Object.keys(TIMESHEET_STATUS).sort()).toEqual(['SUBMITTED', 'APPROVED', 'REJECTED'].sort());
  });
});
