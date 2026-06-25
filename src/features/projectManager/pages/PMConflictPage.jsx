import { useState, useEffect } from 'react';
import {
  Table, Tag, Button, Card, Modal, Form, Input,
  Alert, Spin, Space, message, Descriptions, Divider,
  Typography, Badge, Timeline, Radio,
} from 'antd';
import {
  WarningOutlined, EyeOutlined, CheckOutlined,
  MessageOutlined, ReloadOutlined, LockOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getConflictCases,
  getConflictCase,
  respondToProposal,
} from '../../ResourceManager/services/conflictService';

const { TextArea } = Input;
const { Title, Text, Paragraph } = Typography;

const RESOLUTION_TYPE_LABELS = {
  ADJUST_TIMELINE:      'Điều chỉnh timeline',
  REBALANCE_ALLOCATION: 'Cân bằng lại % phân bổ',
  SUBSTITUTE_STAFF:     'Thay thế nhân sự',
  INITIATE_TRAINING:    'Kế hoạch đào tạo',
};

export default function PMConflictPage() {
  const [cases,          setCases]          = useState([]);
  const [loading,        setLoading]        = useState(false);
  const [error,          setError]          = useState(null);
  const [refreshKey,     setRefreshKey]     = useState(0);
  const [detailOpen,     setDetailOpen]     = useState(false);
  const [detail,         setDetail]         = useState(null);
  const [detailLoad,     setDetailLoad]     = useState(false);
  const [respondOpen,    setRespondOpen]    = useState(false);
  const [respondLoad,    setRespondLoad]    = useState(false);
  const [activeProposal, setActiveProposal] = useState(null);
  const [respondForm]                       = Form.useForm();

  useEffect(() => {
    const loadCases = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getConflictCases({ status: 'IN_REVIEW' });
        setCases(Array.isArray(data) ? data : (data?.content ?? []));
      } catch {
        setError('Không thể tải danh sách conflict. Vui lòng thử lại.');
      } finally {
        setLoading(false);
      }
    };
    loadCases();
  }, [refreshKey]);

  const openDetail = async (record) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailLoad(true);
    try {
      const data = await getConflictCase(record.caseId ?? record.id);
      setDetail(data);
    } catch (err) {
      if (err?.response?.status === 403) {
        message.error('Bạn không có quyền xem conflict case này.');
      } else {
        message.error('Không thể tải chi tiết conflict case.');
      }
      setDetailOpen(false);
    } finally {
      setDetailLoad(false);
    }
  };

  const openRespond = (proposal) => {
    setActiveProposal(proposal);
    respondForm.resetFields();
    setRespondOpen(true);
  };

  const submitRespond = async (values) => {
    setRespondLoad(true);
    try {
      await respondToProposal(detail.caseId, activeProposal.proposalId, {
        action:         values.action,
        counterComment: values.counterComment,
      });
      const label = values.action === 'ACCEPT' ? 'chấp nhận' : 'phản hồi ngược';
      message.success(`Đã ${label} đề xuất. RM sẽ nhận thông báo.`);
      setRespondOpen(false);
      respondForm.resetFields();
      const updated = await getConflictCase(detail.caseId);
      setDetail(updated);
    } catch (err) {
      if (err?.response?.status === 409) {
        message.warning('Case này đã được leo thang lên Director. Không thể phản hồi thêm.');
        setRespondOpen(false);
        setDetailOpen(false);
      } else {
        message.error(err?.response?.data?.message || 'Lỗi khi gửi phản hồi.');
      }
    } finally {
      setRespondLoad(false);
    }
  };

  const columns = [
    {
      title: 'Case ID', dataIndex: 'caseId', key: 'caseId',
      render: (v) => <Text code>#{v}</Text>,
    },
    { title: 'Nhân viên', dataIndex: 'affectedStaffName', key: 'affectedStaffName' },
    {
      title: 'Projects liên quan', dataIndex: 'involvedProjects', key: 'involvedProjects',
      render: (arr) => (Array.isArray(arr) ? arr : []).map((p) => <Tag key={p}>{p}</Tag>),
    },
    {
      title: 'Mức độ', dataIndex: 'severity', key: 'severity',
      render: (v) => <Tag color={{ HIGH: 'red', MEDIUM: 'orange', LOW: 'green' }[v]}>{v}</Tag>,
    },
    {
      title: 'Có đề xuất chờ', key: 'pendingProposal',
      render: (_, r) => {
        const count = (r.proposals ?? []).filter((p) => p.status === 'PENDING').length;
        return count > 0
          ? <Badge count={count} style={{ backgroundColor: '#fa8c16' }} />
          : <Tag color="default">Chưa có</Tag>;
      },
    },
    {
      title: 'Trạng thái case', dataIndex: 'status', key: 'status',
      render: (v) => ({
        OPEN:      <Badge status="error"   text="Mở" />,
        IN_REVIEW: <Badge status="warning" text="RM đang xử lý" />,
        ESCALATED: <Badge color="purple"   text="Đã leo thang" />,
        RESOLVED:  <Badge status="success" text="Đã giải quyết" />,
        CLOSED:    <Badge status="default" text="Đóng" />,
      }[v] ?? <Tag>{v}</Tag>),
    },
    {
      title: '', key: 'action',
      render: (_, r) => (
        <Button type="link" icon={<EyeOutlined />} size="small" onClick={() => openDetail(r)}>
          Xem
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>
          <WarningOutlined style={{ color: '#fa8c16', marginRight: 8 }} />
          Conflict Cases liên quan đến tôi
        </Title>
        <Button
          icon={<ReloadOutlined />}
          onClick={() => setRefreshKey((prev) => prev + 1)}
          loading={loading}
        >
          Làm mới
        </Button>
      </div>

      {cases.some((c) => (c.proposals ?? []).some((p) => p.status === 'PENDING')) && (
        <Alert
          type="warning" showIcon
          message="Bạn có đề xuất giải pháp từ RM đang chờ phản hồi."
          style={{ marginBottom: 12 }}
        />
      )}

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}

      <Table
        rowKey={(r) => r.caseId ?? r.id}
        columns={columns}
        dataSource={cases}
        loading={loading}
        pagination={{ pageSize: 10 }}
        size="small"
      />

      {/* Detail Modal */}
      <Modal
        open={detailOpen}
        title={<Space><WarningOutlined style={{ color: '#fa8c16' }} />Chi tiết Conflict Case</Space>}
        onCancel={() => setDetailOpen(false)}
        footer={null}
        width={820}
      >
        {detailLoad && <Spin style={{ display: 'block', margin: '40px auto' }} />}

        {!detailLoad && detail && (
          <>
            <Descriptions size="small" bordered column={2}>
              <Descriptions.Item label="Case ID">#{detail.caseId}</Descriptions.Item>
              <Descriptions.Item label="Loại">
                <Tag color="red">
                  {detail.conflictType === 'OVER_ALLOCATION' ? 'Over-allocation' : 'Skill Gap'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Nhân viên bị ảnh hưởng">{detail.affectedStaffName}</Descriptions.Item>
              <Descriptions.Item label="% Allocation hiện tại">
                <Text style={{ color: (detail.currentAllocationPercent ?? 0) > 80 ? '#ff4d4f' : '#52c41a' }}>
                  {detail.currentAllocationPercent ?? 0}%
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Projects liên quan" span={2}>
                {(detail.involvedProjects ?? []).map((p) => <Tag key={p}>{p}</Tag>)}
              </Descriptions.Item>
            </Descriptions>

            {(detail.proposals ?? []).length > 0 && (
              <>
                <Divider />
                <Title level={5}>Đề xuất từ RM</Title>
                <Timeline
                  items={(detail.proposals ?? []).map((p) => ({
                    color: { ACCEPTED: 'green', REJECTED: 'red', SUPERSEDED: 'gray', PENDING: 'orange' }[p.status],
                    children: (
                      <Card
                        size="small"
                        style={{ marginBottom: 8, borderColor: p.status === 'PENDING' ? '#fa8c16' : undefined }}
                      >
                        <Space style={{ marginBottom: 4 }}>
                          <Tag color={{ ACCEPTED: 'success', REJECTED: 'error', SUPERSEDED: 'default', PENDING: 'warning' }[p.status]}>
                            {p.status === 'PENDING'    ? 'Chờ phản hồi'  :
                             p.status === 'ACCEPTED'   ? 'Đã chấp nhận'  :
                             p.status === 'REJECTED'   ? 'Đã từ chối'    : 'Đã thay thế'}
                          </Tag>
                          <Tag>{RESOLUTION_TYPE_LABELS[p.resolutionType] ?? p.resolutionType}</Tag>
                          <Text type="secondary" style={{ fontSize: 11 }}>
                            {p.proposedAt ? dayjs(p.proposedAt).format('DD/MM/YYYY HH:mm') : ''}
                          </Text>
                        </Space>
                        <Paragraph style={{ margin: 0 }}>{p.description}</Paragraph>
                        {p.counterComment && (
                          <Alert
                            type="warning" style={{ marginTop: 6 }}
                            message={`Phản hồi của bạn: ${p.counterComment}`}
                          />
                        )}
                        {p.status === 'PENDING' && detail.status !== 'ESCALATED' && (
                          <div style={{ marginTop: 8 }}>
                            <Button
                              type="primary" size="small" icon={<CheckOutlined />}
                              onClick={() => openRespond(p)}
                            >
                              Phản hồi
                            </Button>
                          </div>
                        )}
                        {detail.status === 'ESCALATED' && p.status === 'PENDING' && (
                          <Alert
                            type="info" showIcon size="small" style={{ marginTop: 6 }}
                            message="Case đã leo thang — phản hồi bị khóa (UC-18 AF-01)"
                            icon={<LockOutlined />}
                          />
                        )}
                      </Card>
                    ),
                  }))}
                />
              </>
            )}

            {(detail.proposals ?? []).length === 0 && detail.status === 'IN_REVIEW' && (
              <Alert
                type="info" showIcon style={{ marginTop: 12 }}
                message="RM đang xử lý conflict case. Bạn sẽ nhận thông báo khi có đề xuất mới."
              />
            )}
          </>
        )}
      </Modal>

      {/* Respond Modal (UC-18) */}
      <Modal
        open={respondOpen}
        title={<Space><MessageOutlined style={{ color: '#1677ff' }} />Phản hồi Đề xuất Giải pháp</Space>}
        onCancel={() => { setRespondOpen(false); respondForm.resetFields(); }}
        onOk={() => respondForm.submit()}
        confirmLoading={respondLoad}
        okText="Gửi phản hồi"
        width={560}
      >
        {activeProposal && (
          <Alert
            type="info" showIcon style={{ marginBottom: 16 }}
            message={
              <div>
                <Tag>{RESOLUTION_TYPE_LABELS[activeProposal.resolutionType] ?? activeProposal.resolutionType}</Tag>
                <span style={{ marginLeft: 8 }}>{activeProposal.description}</span>
              </div>
            }
          />
        )}
        <Form form={respondForm} layout="vertical" onFinish={submitRespond}>
          <Form.Item
            name="action" label="Phản hồi của bạn"
            rules={[{ required: true, message: 'Chọn phản hồi' }]}
          >
            <Radio.Group>
              <Space direction="vertical">
                <Radio value="ACCEPT">
                  <CheckOutlined style={{ color: '#52c41a' }} /> Chấp nhận đề xuất
                </Radio>
                <Radio value="COUNTER">
                  <MessageOutlined style={{ color: '#fa8c16' }} /> Phản hồi ngược (counter-propose)
                </Radio>
              </Space>
            </Radio.Group>
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(prev, cur) => prev.action !== cur.action}>
            {({ getFieldValue }) =>
              getFieldValue('action') === 'COUNTER' && (
                <Form.Item
                  name="counterComment" label="Ý kiến phản hồi"
                  rules={[{ required: true, message: 'Nhập ý kiến của bạn' }]}
                >
                  <TextArea rows={3} placeholder="Lý do không đồng ý và phương án bạn đề xuất thay thế..." />
                </Form.Item>
              )
            }
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}