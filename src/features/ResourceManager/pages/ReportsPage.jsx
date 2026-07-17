import { useState, useEffect, useCallback } from 'react';
import {
  Table, Tag, Button, Modal, Form, Input, Space, Alert,
  Spin, message, Descriptions, Divider, Typography, Badge, Tabs,
  Card, Row, Col, Segmented, Empty,
} from 'antd';
import {
  FileTextOutlined, CheckCircleOutlined, CloseCircleOutlined,
  EyeOutlined, ReloadOutlined, BarChartOutlined, TeamOutlined,
  ClockCircleOutlined, WarningOutlined, ScheduleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getReports, getReport, approveReport, rejectReport, getAnalyticsReport } from '../services/rmService';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

// ── Config ─────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  PENDING:  { color: 'warning',   label: 'Chờ duyệt',    badge: 'warning'   },
  REVIEWED: { color: 'success',   label: 'Đã duyệt',     badge: 'success'   },
  REJECTED: { color: 'error',     label: 'Đã từ chối',   badge: 'error'     },
};

const TYPE_CONFIG = {
  PROGRESS:         { color: 'blue',   label: 'Tiến độ'           },
  RESOURCE_REQUEST: { color: 'purple', label: 'Yêu cầu nhân sự'   },
  ISSUE:            { color: 'red',    label: 'Vấn đề / rủi ro'   },
};

// RM chỉ cần 5 báo cáo phân tích này (không có Employee List / HR Report — của HR)
const ANALYTICS_REPORTS = [
  { key: 'capacity',     title: 'Capacity Report',     icon: <TeamOutlined />,        color: '#1677ff',
    desc: 'Tổng năng lực nguồn lực theo team / level.' },
  { key: 'availability', title: 'Availability Report', icon: <ScheduleOutlined />,     color: '#52c41a',
    desc: 'Nhân sự khả dụng hiện tại và sắp tới.' },
  { key: 'utilization',  title: 'Utilization Report',  icon: <BarChartOutlined />,     color: '#fa8c16',
    desc: 'Tỉ lệ sử dụng nguồn lực theo thời gian.' },
  { key: 'conflict',     title: 'Conflict Report',     icon: <WarningOutlined />,      color: '#ff4d4f',
    desc: 'Thống kê conflict case theo loại / mức độ.' },
  { key: 'allocation',   title: 'Allocation Report',   icon: <ClockCircleOutlined />,  color: '#722ed1',
    desc: 'Lịch sử phân bổ nguồn lực theo project.' },
];

// ═════════════════════════════════════════════════════════════════════
export default function ReportsPage() {
  const [reports,    setReports]    = useState([]);
  const [total,      setTotal]      = useState(0);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState(null);
  const [activeTab,  setActiveTab]  = useState('PENDING');
  const [filters,    setFilters]    = useState({ status: 'PENDING', page: 1, size: 15 });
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
  const pendingCount = reports.filter((r) => r.status === 'PENDING').length;

  // ── columns ────────────────────────────────────────────────────────
  const columns = [
    {
      title: 'Tiêu đề', dataIndex: 'title', key: 'title', width: 220,
      render: (v, r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{v ?? '(Không tiêu đề)'}</div>
          <div style={{ fontSize: 11, color: '#888' }}>#{r.reportId ?? r.id}</div>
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
    { title: 'Team / Project', dataIndex: 'projectName', key: 'projectName', width: 160 },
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
          {r.status === 'PENDING' && (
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
          Reports
        </Title>
        <Space>
          <Segmented
            value={viewMode}
            onChange={setViewMode}
            options={[
              { label: 'Reports từ TL/PM', value: 'review' },
              { label: 'Analytics Reports', value: 'analytics' },
            ]}
          />
          {viewMode === 'review' && (
            <Button icon={<ReloadOutlined />} onClick={() => fetchList()} loading={loading}>
              Làm mới
            </Button>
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
                    <div style={{ fontSize: 12, color: '#888' }}>{cfg.desc}</div>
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
            key: 'PENDING', label: (
              <Space>Chờ duyệt
                {pendingCount > 0 && (
                  <Badge count={pendingCount} size="small" />
                )}
              </Space>
            ),
          },
          { key: 'REVIEWED', label: 'Đã duyệt' },
          { key: 'REJECTED', label: 'Đã từ chối' },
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
        rowClassName={(r) => r.status === 'PENDING' ? 'report-row-pending' : ''}
      />
        </>
      )}

      {/* Detail Modal */}
      <Modal
        open={detailOpen}
        title="Chi tiết báo cáo"
        onCancel={() => setDetailOpen(false)}
        footer={
          detail?.status === 'PENDING' ? (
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
              <Descriptions.Item label="Project / Team">{detail.projectName ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Người gửi">{detail.submittedBy ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Ngày gửi">
                {detail.submittedAt ? dayjs(detail.submittedAt).format('DD/MM/YYYY HH:mm') : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Ngày duyệt">
                {detail.reviewedAt ? dayjs(detail.reviewedAt).format('DD/MM/YYYY HH:mm') : <Tag>Chưa duyệt</Tag>}
              </Descriptions.Item>
            </Descriptions>

            <Divider>Nội dung báo cáo</Divider>
            <Paragraph style={{ background: '#fafafa', padding: 16, borderRadius: 6, whiteSpace: 'pre-wrap', minHeight: 80 }}>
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
                  type={detail.status === 'REJECTED' ? 'error' : 'success'}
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
            rules={[{ required: true, message: 'Vui lòng nhập lý do từ chối' }]}
            extra="Mô tả cụ thể để TL/PM có thể chỉnh sửa và gửi lại."
          >
            <TextArea
              rows={4}
              placeholder="VD: Báo cáo thiếu số liệu utilization tuần 3, cần bổ sung trước khi duyệt..."
            />
          </Form.Item>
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
          <pre style={{ background: '#fafafa', padding: 16, borderRadius: 6, maxHeight: 420, overflow: 'auto' }}>
            {JSON.stringify(analyticsData, null, 2)}
          </pre>
        )}
      </Modal>
    </div>
  );
}