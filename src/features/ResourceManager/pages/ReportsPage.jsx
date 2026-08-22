import { useState, useEffect, useCallback } from 'react';
import {
  Table, Tag, Button, Modal, Form, Input, Space, Alert,
  Spin, message, Descriptions, Divider, Typography, Badge, Tabs,
  Card, Row, Col, Segmented, Empty, Select,
} from 'antd';
import {
  FileTextOutlined, CheckCircleOutlined, CloseCircleOutlined,
  EyeOutlined, ReloadOutlined, BarChartOutlined, TeamOutlined,
  ClockCircleOutlined, WarningOutlined, ScheduleOutlined,
  PlusOutlined, EditOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getReports, getReport, approveReport, rejectReport, getAnalyticsReport, getProjects } from '../services/rmService';
// SCR-40/41 — service dùng chung cho mọi role được tạo/sửa report (TL/RM/PM/HR)
import { createReport, updateReport } from '../../shared/services/reportService';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

// ── Config ─────────────────────────────────────────────────────────────
// Khớp DB chk_report_status: SENT=chờ duyệt, RECEIVED=đã duyệt, ARCHIVED=từ chối.
const STATUS_CONFIG = {
  SENT:     { color: 'warning',   label: 'Chờ duyệt',    badge: 'warning'   },
  RECEIVED: { color: 'success',   label: 'Đã duyệt',     badge: 'success'   },
  ARCHIVED: { color: 'error',     label: 'Đã từ chối',   badge: 'error'     },
};

const TYPE_CONFIG = {
  PROGRESS:         { color: 'blue',   label: 'Tiến độ'           },
  RESOURCE_REQUEST: { color: 'purple', label: 'Yêu cầu nhân sự'   },
  ISSUE:            { color: 'red',    label: 'Vấn đề / rủi ro'   },
};

// RM chỉ cần 5 báo cáo phân tích này (không có Employee List / HR Report — của HR)
const ANALYTICS_REPORTS = [
  { key: 'capacity',     title: 'Báo cáo công suất',     icon: <TeamOutlined />,        color: '#1677ff',
    desc: 'Tổng năng lực nguồn lực theo team / level.' },
  { key: 'availability', title: 'Báo cáo nhân sự sẵn sàng', icon: <ScheduleOutlined />,     color: '#52c41a',
    desc: 'Nhân sự khả dụng hiện tại và sắp tới.' },
  { key: 'utilization',  title: 'Báo cáo hiệu suất sử dụng',  icon: <BarChartOutlined />,     color: '#fa8c16',
    desc: 'Tỉ lệ sử dụng nguồn lực theo thời gian.' },
  { key: 'conflict',     title: 'Báo cáo xung đột',     icon: <WarningOutlined />,      color: '#ff4d4f',
    desc: 'Thống kê conflict case theo loại / mức độ.' },
  { key: 'allocation',   title: 'Báo cáo phân bổ',   icon: <ClockCircleOutlined />,  color: '#722ed1',
    desc: 'Lịch sử phân bổ nguồn lực theo project.' },
];

// ═════════════════════════════════════════════════════════════════════
export default function ReportsPage() {
  const [reports,    setReports]    = useState([]);
  const [total,      setTotal]      = useState(0);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState(null);
  const [activeTab,  setActiveTab]  = useState('SENT');
  const [filters,    setFilters]    = useState({ status: 'SENT', page: 1, size: 15 });
  const [viewMode,   setViewMode]   = useState('review'); // 'review' | 'analytics'

  // ── analytics report modal
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [analyticsLoad, setAnalyticsLoad] = useState(false);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [analyticsMeta, setAnalyticsMeta] = useState(null);

  // ── detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detail,     setDetail]     = useState(null);
  const [detailLoad, setDetailLoad] = useState(false);

  // ── reject modal
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectLoad, setRejectLoad] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectForm]  = Form.useForm();

  // ── SCR-40/41: create/update report modal
  const [reportFormOpen, setReportFormOpen] = useState(false);
  const [reportFormLoad, setReportFormLoad] = useState(false);
  const [editTarget,     setEditTarget]     = useState(null); // null = create
  const [projectOptions, setProjectOptions] = useState([]);
  const [reportForm] = Form.useForm();

  // Chỉ hiện nút Edit trên report của CHÍNH MÌNH (FDS SCR-39/41)
  const me = JSON.parse(localStorage.getItem('user') || '{}');
  const myStaffId = me.staffId ? Number(me.staffId) : null;

  // ── fetch list ─────────────────────────────────────────────────────
  const fetchList = useCallback(async (params = filters) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getReports(params);
      const list = Array.isArray(res) ? res : (res?.content ?? []);
      setReports(list);
      setTotal(res?.totalElements ?? list.length);
    } catch {
      setError('Không thể tải danh sách báo cáo. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { 
    let isMounted = true;
    Promise.resolve().then(() => {
      if (isMounted) fetchList();
    });
    return () => {
      isMounted = false;
    };
  }, [fetchList]);

  // ── change tab ─────────────────────────────────────────────────────
  const changeTab = (tab) => {
    setActiveTab(tab);
    const nf = { ...filters, status: tab === 'ALL' ? undefined : tab, page: 1 };
    setFilters(nf);
    fetchList(nf);
  };

  // ── open detail ────────────────────────────────────────────────────
  const openDetail = async (record) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailLoad(true);
    try {
      const data = await getReport(record.reportId ?? record.id);
      setDetail(data);
    } catch {
      message.error('Không thể tải chi tiết báo cáo.');
      setDetailOpen(false);
    } finally {
      setDetailLoad(false);
    }
  };

  // ── approve ────────────────────────────────────────────────────────
  const handleApprove = async (record) => {
    try {
      await approveReport(record.reportId ?? record.id);
      message.success('Đã duyệt báo cáo.');
      fetchList();
      if (detailOpen && detail?.reportId === (record.reportId ?? record.id)) {
        setDetailOpen(false);
      }
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi duyệt báo cáo.');
    }
  };

  // ── open reject ────────────────────────────────────────────────────
  const openReject = (record) => {
    setRejectTarget(record);
    rejectForm.resetFields();
    setRejectOpen(true);
  };

  // ── submit reject ──────────────────────────────────────────────────
  const submitReject = async (vals) => {
    setRejectLoad(true);
    try {
      await rejectReport(rejectTarget.reportId ?? rejectTarget.id, {
        reviewNote: vals.reviewNote,
      });
      message.success('Đã từ chối báo cáo và gửi phản hồi.');
      setRejectOpen(false);
      rejectForm.resetFields();
      fetchList();
      if (detailOpen) setDetailOpen(false);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi từ chối báo cáo.');
    } finally {
      setRejectLoad(false);
    }
  };

  // ── SCR-40/41: tạo / sửa report ────────────────────────────────────
  const openCreateReport = () => {
    setEditTarget(null);
    reportForm.resetFields();
    setReportFormOpen(true);
    if (!projectOptions.length) {
      // /api/projects (lookup) — RM có quyền; lỗi thì bỏ qua, project là optional
      getProjects()
        .then((res) => setProjectOptions(Array.isArray(res) ? res : (res?.content ?? [])))
        .catch(() => {});
    }
  };

  const openEditReport = (record) => {
    setEditTarget(record);
    reportForm.setFieldsValue({
      typeCode: record.type,
      projectId: record.projectId ?? undefined,
      summary: record.summary,
    });
    setReportFormOpen(true);
    if (!projectOptions.length) {
      getProjects()
        .then((res) => setProjectOptions(Array.isArray(res) ? res : (res?.content ?? [])))
        .catch(() => {});
    }
  };

  const submitReportForm = async (vals) => {
    setReportFormLoad(true);
    try {
      if (editTarget) {
        await updateReport(editTarget.reportId ?? editTarget.id, vals);
        message.success('Đã cập nhật báo cáo.');
      } else {
        await createReport(vals);
        message.success('Đã tạo báo cáo.');
      }
      setReportFormOpen(false);
      reportForm.resetFields();
      fetchList();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lưu báo cáo thất bại.');
    } finally {
      setReportFormLoad(false);
    }
  };

  // ── mở báo cáo phân tích ───────────────────────────────────────────
  const openAnalyticsReport = async (cfg) => {
    setAnalyticsMeta(cfg);
    setAnalyticsOpen(true);
    setAnalyticsLoad(true);
    setAnalyticsData(null);
    try {
      const data = await getAnalyticsReport(cfg.key);
      setAnalyticsData(data);
    } catch {
      // Backend chưa triển khai /reports/analytics/{type} — không chặn UI, chỉ báo rõ cho RM
      setAnalyticsData(null);
    } finally {
      setAnalyticsLoad(false);
    }
  };

  // ── summary count helpers ──────────────────────────────────────────
  const pendingCount = reports.filter((r) => r.status === 'SENT').length;

  // ── columns ────────────────────────────────────────────────────────
  const columns = [
    {
      title: 'Tiêu đề', dataIndex: 'title', key: 'title', width: 220,
      render: (v, r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{v ?? '(Không tiêu đề)'}</div>
          <div style={{ fontSize: 11, color: 'var(--prms-text-secondary)' }}>#{r.reportId ?? r.id}</div>
        </div>
      ),
    },
    {
      title: 'Loại', dataIndex: 'type', key: 'type', width: 160,
      render: (v) => {
        const cfg = TYPE_CONFIG[v] ?? { color: 'default', label: v };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      },
    },
    { title: 'Nhóm / Dự án', dataIndex: 'projectName', key: 'projectName', width: 160 },
    { title: 'Người gửi',      dataIndex: 'submittedBy',  key: 'submittedBy',  width: 140 },
    {
      title: 'Ngày gửi', dataIndex: 'submittedAt', key: 'submittedAt', width: 140,
      render: (v) => v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—',
      sorter: true,
    },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 130,
      render: (s) => {
        const cfg = STATUS_CONFIG[s] ?? { badge: 'default', label: s };
        return <Badge status={cfg.badge} text={cfg.label} />;
      },
    },
    {
      title: 'Hành động', key: 'action', width: 180, fixed: 'right',
      render: (_, r) => (
        <Space size="small">
          <Button type="text" icon={<EyeOutlined />} size="small" onClick={() => openDetail(r)}>
            Xem
          </Button>
          {/* SCR-41: Edit chỉ hiện trên report của chính mình, còn PENDING */}
          {r.status === 'SENT' && myStaffId != null && r.senderStaffId === myStaffId && (
            <Button type="text" icon={<EditOutlined />} size="small" onClick={() => openEditReport(r)}>
              Sửa
            </Button>
          )}
          {r.status === 'SENT' && (
            <>
              <Button
                type="text" icon={<CheckCircleOutlined />} size="small"
                style={{ color: '#52c41a' }}
                onClick={() => handleApprove(r)}
              >
                Duyệt
              </Button>
              <Button
                type="text" icon={<CloseCircleOutlined />} size="small" danger
                onClick={() => openReject(r)}
              >
                Từ chối
              </Button>
            </>
          )}
        </Space>
      ),
    },
  ];

  // ── render ─────────────────────────────────────────────────────────
  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>
          <FileTextOutlined style={{ color: '#1677ff', marginRight: 8 }} />
          Báo cáo
        </Title>
        <Space>
          <Segmented
            value={viewMode}
            onChange={setViewMode}
            options={[
              { label: 'Reports từ TL/PM', value: 'review' },
              { label: 'Báo cáo phân tích', value: 'analytics' },
            ]}
          />
          {viewMode === 'review' && (
            <>
              <Button icon={<ReloadOutlined />} onClick={() => fetchList()} loading={loading}>
                Làm mới
              </Button>
              {/* SCR-40: RM nằm trong nhóm TL/RM/PM/HR được tạo report */}
              <Button type="primary" icon={<PlusOutlined />} onClick={openCreateReport}>
                Tạo báo cáo
              </Button>
            </>
          )}
        </Space>
      </div>

      {viewMode === 'analytics' && (
        <Row gutter={[16, 16]}>
          {ANALYTICS_REPORTS.map((cfg) => (
            <Col xs={24} sm={12} lg={8} key={cfg.key}>
              <Card
                hoverable
                onClick={() => openAnalyticsReport(cfg)}
                style={{ borderTop: `3px solid ${cfg.color}` }}
              >
                <Space align="start">
                  <span style={{ fontSize: 22, color: cfg.color }}>{cfg.icon}</span>
                  <div>
                    <Text strong>{cfg.title}</Text>
                    <div style={{ fontSize: 12, color: 'var(--prms-text-secondary)' }}>{cfg.desc}</div>
                  </div>
                </Space>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      {viewMode === 'review' && (
        <>
      {/* Tabs by status */}
      <Tabs
        activeKey={activeTab}
        onChange={changeTab}
        style={{ marginBottom: 8 }}
        items={[
          {
            key: 'SENT', label: (
              <Space>Chờ duyệt
                {pendingCount > 0 && (
                  <Badge count={pendingCount} size="small" />
                )}
              </Space>
            ),
          },
          { key: 'RECEIVED', label: 'Đã duyệt' },
          { key: 'ARCHIVED', label: 'Đã từ chối' },
          { key: 'ALL',      label: 'Tất cả' },
        ]}
      />

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}

      <Table
        rowKey={(r) => r.reportId ?? r.id}
        columns={columns}
        dataSource={reports}
        loading={loading}
        scroll={{ x: 1000 }}
        pagination={{
          total,
          current:  filters.page,
          pageSize: filters.size,
          showSizeChanger: true,
          showTotal: (t) => `${t} báo cáo`,
          onChange: (page, size) => {
            const nf = { ...filters, page, size };
            setFilters(nf);
            fetchList(nf);
          },
        }}
        size="small"
        rowClassName={(r) => r.status === 'SENT' ? 'report-row-pending' : ''}
      />
        </>
      )}

      {/* Detail Modal */}
      <Modal
        open={detailOpen}
        title="Chi tiết báo cáo"
        onCancel={() => setDetailOpen(false)}
        footer={
          detail?.status === 'SENT' ? (
            <Space>
              <Button onClick={() => setDetailOpen(false)}>Đóng</Button>
              <Button danger icon={<CloseCircleOutlined />} onClick={() => { setDetailOpen(false); openReject(detail); }}>
                Từ chối
              </Button>
              <Button type="primary" icon={<CheckCircleOutlined />} onClick={() => handleApprove(detail)}>
                Duyệt báo cáo
              </Button>
            </Space>
          ) : (
            <Button onClick={() => setDetailOpen(false)}>Đóng</Button>
          )
        }
        width={720}
      >
        {detailLoad && <Spin style={{ display: 'block', margin: '40px auto' }} />}
        {!detailLoad && detail && (
          <>
            <Descriptions size="small" bordered column={2}>
              <Descriptions.Item label="Tiêu đề" span={2}>
                <Text strong>{detail.title}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Loại">
                {(() => {
                  const cfg = TYPE_CONFIG[detail.type] ?? { color: 'default', label: detail.type };
                  return <Tag color={cfg.color}>{cfg.label}</Tag>;
                })()}
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Badge
                  status={STATUS_CONFIG[detail.status]?.badge ?? 'default'}
                  text={STATUS_CONFIG[detail.status]?.label ?? detail.status}
                />
              </Descriptions.Item>
              <Descriptions.Item label="Dự án / Nhóm">{detail.projectName ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Người gửi">{detail.submittedBy ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Ngày gửi">
                {detail.submittedAt ? dayjs(detail.submittedAt).format('DD/MM/YYYY HH:mm') : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Ngày duyệt">
                {detail.reviewedAt ? dayjs(detail.reviewedAt).format('DD/MM/YYYY HH:mm') : <Tag>Chưa duyệt</Tag>}
              </Descriptions.Item>
            </Descriptions>

            <Divider>Nội dung báo cáo</Divider>
            <Paragraph style={{ background: 'var(--prms-surface-alt)', padding: 16, borderRadius: 6, whiteSpace: 'pre-wrap', minHeight: 80 }}>
              {detail.content || '(Không có nội dung)'}
            </Paragraph>

            {detail.attachments && detail.attachments.length > 0 && (
              <>
                <Divider>Tệp đính kèm</Divider>
                {detail.attachments.map((a, i) => (
                  <Tag key={i} color="geekblue" style={{ marginBottom: 4 }}>{a.fileName ?? a}</Tag>
                ))}
              </>
            )}

            {detail.reviewNote && (
              <>
                <Divider>Ghi chú duyệt</Divider>
                <Alert
                  type={detail.status === 'ARCHIVED' ? 'error' : 'success'}
                  message={detail.reviewNote}
                  showIcon
                />
              </>
            )}
          </>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal
        open={rejectOpen}
        title={<Space><CloseCircleOutlined style={{ color: '#ff4d4f' }} />Từ chối báo cáo</Space>}
        onCancel={() => { setRejectOpen(false); rejectForm.resetFields(); }}
        onOk={() => rejectForm.submit()}
        confirmLoading={rejectLoad}
        okText="Xác nhận từ chối"
        okButtonProps={{ danger: true }}
        width={500}
      >
        <Alert
          type="warning"
          message="Người gửi sẽ nhận được thông báo kèm lý do từ chối."
          showIcon style={{ marginBottom: 16 }}
        />
        <Form form={rejectForm} layout="vertical" onFinish={submitReject}>
          <Form.Item
            name="reviewNote"
            label="Lý do từ chối"
            rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập lý do từ chối' }]}
            extra="Mô tả cụ thể để TL/PM có thể chỉnh sửa và gửi lại."
          >
            <TextArea
              rows={4}
              placeholder="VD: Báo cáo thiếu số liệu utilization tuần 3, cần bổ sung trước khi duyệt..."
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* SCR-40/41 — Create / Update Report Modal */}
      <Modal
        open={reportFormOpen}
        title={editTarget ? 'Cập nhật báo cáo (SCR-41)' : 'Tạo báo cáo mới (SCR-40)'}
        onCancel={() => { setReportFormOpen(false); reportForm.resetFields(); }}
        onOk={() => reportForm.submit()}
        confirmLoading={reportFormLoad}
        okText={editTarget ? 'Lưu thay đổi' : 'Tạo báo cáo'}
        cancelText="Hủy"
        destroyOnClose
      >
        <Form form={reportForm} layout="vertical" onFinish={submitReportForm} style={{ marginTop: 12 }}>
          <Form.Item
            name="typeCode" label="Loại báo cáo"
            rules={[{ required: true, message: 'Chọn loại báo cáo' }]}
          >
            <Select
              placeholder="Chọn loại"
              options={Object.entries(TYPE_CONFIG).map(([value, cfg]) => ({ value, label: cfg.label }))}
            />
          </Form.Item>
          <Form.Item name="projectId" label="Dự án liên quan (tuỳ chọn)">
            <Select
              allowClear showSearch placeholder="Chọn dự án"
              optionFilterProp="label"
              options={projectOptions.map((p) => ({
                value: p.projectId ?? p.id,
                label: p.projectName ?? p.name,
              }))}
            />
          </Form.Item>
          <Form.Item
            name="summary" label="Nội dung báo cáo"
            rules={[{ required: true, whitespace: true, message: 'Nhập nội dung báo cáo' }]}
          >
            <TextArea rows={5} placeholder="Tóm tắt tiến độ / yêu cầu nhân sự / vấn đề cần báo cáo..." />
          </Form.Item>
          {editTarget && (
            <Alert
              type="info" showIcon
              message="Chỉ sửa được khi báo cáo còn ở trạng thái Chờ duyệt."
              style={{ marginBottom: 4 }}
            />
          )}
        </Form>
      </Modal>

      {/* Analytics Report Modal */}
      <Modal
        open={analyticsOpen}
        title={
          analyticsMeta && (
            <Space><span style={{ color: analyticsMeta.color }}>{analyticsMeta.icon}</span>{analyticsMeta.title}</Space>
          )
        }
        onCancel={() => setAnalyticsOpen(false)}
        footer={<Button onClick={() => setAnalyticsOpen(false)}>Đóng</Button>}
        width={720}
      >
        {analyticsLoad && <Spin style={{ display: 'block', margin: '40px auto' }} />}
        {!analyticsLoad && !analyticsData && (
          <Empty
            description={
              <span>
                Backend chưa triển khai endpoint <Text code>/reports/analytics/{analyticsMeta?.key}</Text>.
                <br />Màn hình đã sẵn sàng, chỉ cần API trả dữ liệu là hiển thị được ngay.
              </span>
            }
          />
        )}
        {!analyticsLoad && analyticsData && (
          <pre style={{ background: 'var(--prms-surface-alt)', padding: 16, borderRadius: 6, maxHeight: 420, overflow: 'auto' }}>
            {JSON.stringify(analyticsData, null, 2)}
          </pre>
        )}
      </Modal>
    </div>
  );
}