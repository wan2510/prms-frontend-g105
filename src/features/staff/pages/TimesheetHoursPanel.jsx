import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Card, Table, Tag, Button, Form, Select, InputNumber, DatePicker, Input,
  message, Popconfirm, Typography, Row, Col, Statistic, Tooltip,
} from 'antd';
import { PlusOutlined, DeleteOutlined, ReloadOutlined, EditOutlined } from '@ant-design/icons';
import { Modal } from 'antd';
import dayjs from 'dayjs';
import {
  getMyTimesheets, getMyTimesheetProjects, createTimesheet, deleteTimesheet, resubmitTimesheet,
} from '../../shared/services/timesheetService';
import { TIMESHEET_STATUS } from '../../../utils/enums';

const { Text } = Typography;
const { TextArea } = Input;

/**
 * SCR-37 (phần "actual timesheet") — Staff ghi giờ công thực tế theo dự án/ngày.
 * Ghép với thẻ Workload (% phân bổ = "planned") tạo bức tranh planned-vs-actual.
 * BE: /api/timesheets (STAFF). TL/PM duyệt ở luồng riêng.
 */
export default function TimesheetHoursPanel() {
  const [rows, setRows] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();
  // BF-07: sửa & nộp lại bản bị từ chối
  const [editTarget, setEditTarget] = useState(null);
  const [editForm] = Form.useForm();
  const [resubmitting, setResubmitting] = useState(false);

  const fetchAll = useCallback(() => {
    setLoading(true);
    Promise.all([
      getMyTimesheets().then((r) => Array.isArray(r) ? r : (r?.content ?? [])).catch(() => []),
      getMyTimesheetProjects().then((r) => Array.isArray(r) ? r : (r?.content ?? [])).catch(() => []),
    ])
      .then(([ts, prj]) => { setRows(ts); setProjects(prj); })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const totals = useMemo(() => {
    const sum = (st) => rows
      .filter((r) => !st || r.status === st)
      .reduce((s, r) => s + Number(r.loggedHours || 0), 0);
    return { all: sum(), approved: sum('APPROVED'), pending: sum('SUBMITTED') };
  }, [rows]);

  const submit = async (vals) => {
    setSubmitting(true);
    try {
      await createTimesheet({
        projectId: vals.projectId,
        workDate: vals.workDate.format('YYYY-MM-DD'),
        loggedHours: vals.loggedHours,
        note: vals.note ?? null,
      });
      message.success('Đã ghi giờ công — chờ TL/PM duyệt.');
      form.resetFields();
      fetchAll();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Ghi giờ thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const doDelete = async (id) => {
    try {
      await deleteTimesheet(id);
      message.success('Đã xoá bản ghi.');
      fetchAll();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Xoá thất bại.');
    }
  };

  // BF-07 (step 14): mở form sửa & nộp lại bản bị từ chối.
  const openResubmit = (record) => {
    setEditTarget(record);
    editForm.setFieldsValue({
      loggedHours: record.loggedHours != null ? Number(record.loggedHours) : undefined,
      note: record.note ?? '',
    });
  };

  const submitResubmit = () => {
    editForm.validateFields().then(async (vals) => {
      setResubmitting(true);
      try {
        await resubmitTimesheet(editTarget.timesheetId, {
          projectId: editTarget.projectId,
          workDate: dayjs(editTarget.workDate).format('YYYY-MM-DD'),
          loggedHours: vals.loggedHours,
          note: vals.note ?? null,
        });
        message.success('Đã nộp lại timesheet — chờ TL/PM duyệt.');
        setEditTarget(null);
        fetchAll();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Nộp lại thất bại.');
      } finally {
        setResubmitting(false);
      }
    }).catch(() => { /* lỗi validate hiển thị dưới ô */ });
  };

  const columns = [
    { title: 'Ngày', dataIndex: 'workDate', key: 'workDate', width: 110,
      render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', render: (v) => v || '—' },
    { title: 'Giờ', dataIndex: 'loggedHours', key: 'loggedHours', width: 80,
      render: (v) => <Text strong>{v}h</Text> },
    { title: 'Ghi chú', dataIndex: 'note', key: 'note', ellipsis: true, render: (v) => v || '—' },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 130,
      render: (s, r) => {
        const c = TIMESHEET_STATUS[s] ?? { color: 'default', label: s };
        return s === 'REJECTED' && r.rejectReason
          ? <Tooltip title={`Lý do: ${r.rejectReason}`}><Tag color={c.color}>{c.label}</Tag></Tooltip>
          : <Tag color={c.color}>{c.label}</Tag>;
      } },
    { title: 'Người duyệt', dataIndex: 'reviewedByName', key: 'reviewedByName', width: 130, render: (v) => v || '—' },
    { title: '', key: 'action', width: 130,
      render: (_, r) => {
        if (r.status === 'SUBMITTED') {
          return (
            <Popconfirm title="Xoá bản ghi này?" okText="Xoá" cancelText="Hủy" onConfirm={() => doDelete(r.timesheetId)}>
              <Button type="text" size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          );
        }
        // BF-07: bản bị từ chối -> cho sửa & nộp lại.
        if (r.status === 'REJECTED') {
          return (
            <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openResubmit(r)}>
              Sửa & nộp lại
            </Button>
          );
        }
        return null;
      } },
  ];

  return (
    <div>
      <Row gutter={12} style={{ marginBottom: 12 }}>
        <Col xs={8}><Card size="small"><Statistic title="Tổng giờ đã ghi" value={totals.all} suffix="h" /></Card></Col>
        <Col xs={8}><Card size="small"><Statistic title="Đã duyệt" value={totals.approved} suffix="h" valueStyle={{ color: '#52c41a' }} /></Card></Col>
        <Col xs={8}><Card size="small"><Statistic title="Chờ duyệt" value={totals.pending} suffix="h" valueStyle={{ color: '#faad14' }} /></Card></Col>
      </Row>

      <Card size="small" title="Ghi giờ công" style={{ marginBottom: 12 }}
        extra={<Button icon={<ReloadOutlined />} size="small" onClick={fetchAll} loading={loading}>Làm mới</Button>}>
        <Form form={form} layout="inline" onFinish={submit}>
          <Form.Item name="projectId" rules={[{ required: true, message: 'Chọn dự án' }]}>
            <Select placeholder="Dự án (đã được phân công)" style={{ width: 220 }} showSearch optionFilterProp="label"
              options={projects.map((p) => ({ value: p.projectId ?? p.id, label: p.projectName ?? p.name }))} />
          </Form.Item>
          <Form.Item name="workDate" rules={[{ required: true, message: 'Chọn ngày' }]}>
            {/* Không log giờ cho ngày chưa tới. */}
            <DatePicker
              format="DD/MM/YYYY" placeholder="Ngày"
              disabledDate={(d) => d && d.isAfter(dayjs(), 'day')}
            />
          </Form.Item>
          <Form.Item name="loggedHours" rules={[{ required: true, message: 'Nhập giờ' }]}>
            <InputNumber min={0.5} max={24} step={0.5} addonAfter="h" placeholder="Giờ" />
          </Form.Item>
          <Form.Item name="note" rules={[{ max: 500, message: 'Ghi chú tối đa 500 ký tự' }]}
            style={{ flex: 1, minWidth: 180 }}>
            <TextArea rows={1} placeholder="Ghi chú (tuỳ chọn)" autoSize={{ minRows: 1, maxRows: 2 }} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" icon={<PlusOutlined />} loading={submitting}>Ghi giờ</Button>
          </Form.Item>
        </Form>
        <Text type="secondary" style={{ fontSize: 12 }}>
          Chỉ ghi được cho dự án bạn đã được phân công; mỗi dự án 1 bản ghi/ngày. Bản đã duyệt không sửa được; bản bị từ chối có thể sửa & nộp lại.
        </Text>
      </Card>

      <Table rowKey="timesheetId" columns={columns} dataSource={rows} loading={loading} size="small"
        pagination={{ pageSize: 10 }} scroll={{ x: 800 }} />

      {/* BF-07 (step 14): sửa & nộp lại bản bị từ chối */}
      <Modal
        title="Sửa & nộp lại timesheet"
        open={!!editTarget}
        onOk={submitResubmit}
        confirmLoading={resubmitting}
        onCancel={() => setEditTarget(null)}
        okText="Nộp lại" cancelText="Hủy"
        destroyOnClose
      >
        {editTarget && (
          <>
            <p style={{ marginTop: 0 }}>
              <b>{editTarget.projectName}</b> — {editTarget.workDate ? dayjs(editTarget.workDate).format('DD/MM/YYYY') : '—'}
            </p>
            {editTarget.rejectReason && (
              <p style={{ color: '#cf1322', marginTop: 0 }}>Lý do bị từ chối: {editTarget.rejectReason}</p>
            )}
            <Form form={editForm} layout="vertical">
              <Form.Item name="loggedHours" label="Số giờ" rules={[{ required: true, message: 'Nhập số giờ' }]}>
                <InputNumber min={0.5} max={24} step={0.5} addonAfter="h" style={{ width: 160 }} />
              </Form.Item>
              <Form.Item name="note" label="Ghi chú" rules={[{ max: 500, message: 'Tối đa 500 ký tự' }]}>
                <TextArea rows={2} placeholder="Điều chỉnh theo góp ý của người duyệt..." />
              </Form.Item>
            </Form>
          </>
        )}
      </Modal>
    </div>
  );
}
