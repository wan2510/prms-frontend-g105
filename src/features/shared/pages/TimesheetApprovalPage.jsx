import { useState, useEffect, useCallback } from 'react';
import {
  Card, Table, Tag, Button, Space, Tabs, Tooltip, Modal, Form, Input,
  Typography, message, Popconfirm,
} from 'antd';
import {
  ClockCircleOutlined, ReloadOutlined, CheckOutlined, CloseOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getReviewTimesheets, decideTimesheet } from '../services/timesheetService';
import { TIMESHEET_STATUS } from '../../../utils/enums';

const { Title, Text } = Typography;
const { TextArea } = Input;

/**
 * BF-07 (step 9-15) — Màn TL/PM DUYỆT timesheet giờ công của Staff.
 * TL thấy timesheet theo team, PM theo dự án mình quản lý (backend tự lọc theo
 * scope trong /api/timesheets/review). Approve → APPROVED (effort thực được ghi
 * nhận); Reject bắt buộc nhập lý do → REJECTED, Staff sửa & nộp lại.
 *
 * Dùng chung cho PM (/pm/timesheet-approval) và TL (/tl/timesheet-approval).
 */
export default function TimesheetApprovalPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('SUBMITTED');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [form] = Form.useForm();

  const load = useCallback(() => {
    setLoading(true);
    getReviewTimesheets(activeTab === 'ALL' ? undefined : activeTab)
      .then((r) => setRows(Array.isArray(r) ? r : (r?.content ?? [])))
      .catch((err) => message.error(err?.response?.data?.message || 'Không tải được danh sách timesheet.'))
      .finally(() => setLoading(false));
  }, [activeTab]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const doApprove = async (r) => {
    setBusyId(r.timesheetId);
    try {
      await decideTimesheet(r.timesheetId, { decision: 'APPROVE' });
      message.success('Đã duyệt timesheet.');
      load();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Duyệt thất bại.');
    } finally {
      setBusyId(null);
    }
  };

  const submitReject = () => {
    form.validateFields().then(async (vals) => {
      setBusyId(rejectTarget.timesheetId);
      try {
        await decideTimesheet(rejectTarget.timesheetId, { decision: 'REJECT', rejectReason: vals.rejectReason });
        message.success('Đã từ chối timesheet.');
        setRejectTarget(null);
        form.resetFields();
        load();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Từ chối thất bại.');
      } finally {
        setBusyId(null);
      }
    }).catch(() => { /* lỗi validate hiển thị dưới ô */ });
  };

  const columns = [
    { title: 'Nhân viên', dataIndex: 'staffName', key: 'staffName', render: (v) => <Text strong>{v || '—'}</Text> },
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', render: (v) => v || '—' },
    {
      title: 'Ngày công', dataIndex: 'workDate', key: 'workDate', width: 120,
      render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—',
    },
    {
      title: 'Giờ', dataIndex: 'loggedHours', key: 'loggedHours', width: 80,
      render: (v) => <Text strong>{v}h</Text>,
    },
    { title: 'Ghi chú', dataIndex: 'note', key: 'note', ellipsis: true, render: (v) => v || '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 120,
      render: (s, r) => {
        const c = TIMESHEET_STATUS[s] ?? { color: 'default', label: s };
        return s === 'REJECTED' && r.rejectReason
          ? <Tooltip title={`Lý do: ${r.rejectReason}`}><Tag color={c.color}>{c.label}</Tag></Tooltip>
          : <Tag color={c.color}>{c.label}</Tag>;
      },
    },
    { title: 'Người duyệt', dataIndex: 'reviewedByName', key: 'reviewedByName', width: 130, render: (v) => v || '—' },
    {
      title: 'Thao tác', key: 'action', width: 170, fixed: 'right',
      render: (_, r) => r.status === 'SUBMITTED' ? (
        <Space size="small">
          <Popconfirm title="Duyệt timesheet này?" okText="Duyệt" cancelText="Hủy" onConfirm={() => doApprove(r)}>
            <Button type="primary" size="small" icon={<CheckOutlined />} loading={busyId === r.timesheetId}>Duyệt</Button>
          </Popconfirm>
          <Button danger size="small" icon={<CloseOutlined />} onClick={() => { setRejectTarget(r); form.resetFields(); }}>
            Từ chối
          </Button>
        </Space>
      ) : <Text type="secondary" style={{ fontSize: 12 }}>—</Text>,
    },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}>
            <ClockCircleOutlined style={{ color: '#185FA5', marginRight: 8 }} />
            Duyệt chấm công (Timesheet)
          </Title>
          <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>Làm mới</Button>
        </div>
      </Card>

      <Tabs activeKey={activeTab} onChange={setActiveTab} items={[
        { key: 'SUBMITTED', label: 'Chờ duyệt' },
        { key: 'APPROVED', label: 'Đã duyệt' },
        { key: 'REJECTED', label: 'Từ chối' },
        { key: 'ALL', label: 'Tất cả' },
      ]} />

      <Table
        rowKey="timesheetId" columns={columns} dataSource={rows} loading={loading}
        size="small" scroll={{ x: 1000 }} pagination={{ pageSize: 15 }}
      />

      <Modal
        title="Từ chối timesheet"
        open={!!rejectTarget}
        onOk={submitReject}
        confirmLoading={busyId === rejectTarget?.timesheetId}
        onCancel={() => { setRejectTarget(null); form.resetFields(); }}
        okText="Từ chối" okButtonProps={{ danger: true }} cancelText="Hủy"
        destroyOnClose
      >
        {rejectTarget && (
          <>
            <p style={{ marginTop: 0 }}>
              <b>{rejectTarget.staffName}</b> — {rejectTarget.projectName} — {dayjs(rejectTarget.workDate).format('DD/MM/YYYY')} — {rejectTarget.loggedHours}h
            </p>
            <Form form={form} layout="vertical">
              <Form.Item
                name="rejectReason"
                label="Lý do từ chối"
                rules={[{ required: true, whitespace: true, message: 'Nhập lý do để nhân viên sửa và nộp lại' }, { max: 300, message: 'Tối đa 300 ký tự' }]}
              >
                <TextArea rows={3} maxLength={300} placeholder="VD: ngày công không đúng, số giờ vượt thực tế..." />
              </Form.Item>
            </Form>
          </>
        )}
      </Modal>
    </div>
  );
}
