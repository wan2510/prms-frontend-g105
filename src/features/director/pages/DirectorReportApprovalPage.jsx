import { useState, useEffect, useCallback } from 'react';
import {
  Card, Table, Tag, Button, Space, Select, Modal, Input, message, Typography,
} from 'antd';
import {
  EyeOutlined, CheckOutlined, CloseOutlined, ReloadOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import ReportPreviewModal from '../../shared/components/ReportPreviewModal.jsx';
import { listReports, decideReport, REPORT_STATUS_CONFIG } from '../../shared/services/reportService';

const { Text } = Typography;

const STATUS_OPTIONS = [
  { value: 'SENT', label: 'Chờ duyệt' },
  { value: 'RECEIVED', label: 'Đã duyệt' },
  { value: 'ARCHIVED', label: 'Đã từ chối' },
  { value: 'ALL', label: 'Tất cả' },
];

/**
 * Director duyệt báo cáo (BF-09). Xem trước (PDF/mammoth) rồi Approve → RECEIVED,
 * hoặc Reject (kèm lý do) → ARCHIVED. Director là cấp duyệt cho MỌI báo cáo.
 */
export default function DirectorReportApprovalPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('SENT');
  const [previewId, setPreviewId] = useState(null);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [acting, setActing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = statusFilter && statusFilter !== 'ALL' ? { status: statusFilter } : {};
      const data = await listReports(params);
      setReports(Array.isArray(data) ? data : (data?.content ?? []));
    } catch {
      message.error('Không tải được danh sách báo cáo.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { load(); }, [load]);

  const approve = async (id) => {
    setActing(true);
    try {
      await decideReport(id, 'APPROVE');
      message.success('Đã duyệt báo cáo.');
      load();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Duyệt thất bại.');
    } finally {
      setActing(false);
    }
  };

  const confirmReject = async () => {
    if (!rejectReason.trim()) { message.warning('Nhập lý do từ chối.'); return; }
    setActing(true);
    try {
      await decideReport(rejectTarget.reportId, 'REJECT', rejectReason.trim());
      message.success('Đã từ chối báo cáo.');
      setRejectTarget(null); setRejectReason('');
      load();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Từ chối thất bại.');
    } finally {
      setActing(false);
    }
  };

  const columns = [
    { title: 'Tiêu đề', dataIndex: 'title', key: 'title', ellipsis: true,
      render: (v, r) => v || r.typeName || '—' },
    { title: 'Người gửi', dataIndex: 'senderName', key: 'senderName', width: 150, ellipsis: true,
      render: (v) => v || '—' },
    { title: 'Gửi cho', dataIndex: 'recipientRoleName', key: 'recipientRoleName', width: 140,
      align: 'center', render: (v) => v || '—' },
    { title: 'Loại', dataIndex: 'typeName', key: 'typeName', width: 190, ellipsis: true,
      render: (v) => v || '—' },
    { title: 'Kỳ', dataIndex: 'reportPeriod', key: 'reportPeriod', width: 90, align: 'center',
      render: (v) => v || '—' },
    { title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', width: 115, align: 'center',
      render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 120, align: 'center',
      render: (s) => {
        const c = REPORT_STATUS_CONFIG[s] || { color: 'default', label: s };
        return <Tag color={c.color}>{c.label}</Tag>;
      } },
    { title: 'Thao tác', key: 'action', width: 230, align: 'center', fixed: 'right',
      render: (_, r) => (
        <Space size={4} wrap>
          <Button size="small" icon={<EyeOutlined />} disabled={!r.fileAvailable}
            onClick={() => setPreviewId(r.reportId)}>Xem</Button>
          {r.status === 'SENT' && (
            <>
              <Button size="small" type="primary" icon={<CheckOutlined />} loading={acting}
                onClick={() => approve(r.reportId)}>Duyệt</Button>
              <Button size="small" danger icon={<CloseOutlined />}
                onClick={() => { setRejectTarget(r); setRejectReason(''); }}>Từ chối</Button>
            </>
          )}
        </Space>
      ) },
  ];

  return (
    <div>
      <DashboardHeader role="DIRECTOR" description="Duyệt báo cáo định kỳ do các bộ phận gửi lên" />

      <Card
        title="Báo cáo chờ duyệt"
        extra={
          <Space>
            <Select value={statusFilter} onChange={setStatusFilter} options={STATUS_OPTIONS} style={{ width: 150 }} />
            <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>Làm mới</Button>
          </Space>
        }
      >
        <Table
          rowKey="reportId" size="small" columns={columns} dataSource={reports}
          loading={loading} scroll={{ x: 1000 }}
          locale={{ emptyText: 'Không có báo cáo' }}
        />
      </Card>

      <ReportPreviewModal
        open={previewId != null}
        reportId={previewId}
        onClose={() => setPreviewId(null)}
      />

      <Modal
        open={rejectTarget != null}
        title="Từ chối báo cáo"
        okText="Xác nhận từ chối" okButtonProps={{ danger: true, loading: acting }}
        cancelText="Huỷ"
        onOk={confirmReject}
        onCancel={() => setRejectTarget(null)}
      >
        <Text>Lý do từ chối (người gửi sẽ thấy để sửa lại):</Text>
        <Input.TextArea rows={3} value={rejectReason} maxLength={500} showCount
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="Ví dụ: số liệu chưa khớp kỳ báo cáo, thiếu phần khuyến nghị…"
          style={{ marginTop: 8 }} />
      </Modal>
    </div>
  );
}
