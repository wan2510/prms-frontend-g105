import { useState, useEffect, useCallback } from 'react';
import {
  Table, Tag, Button, Card, Modal, Form, Input,
  Alert, Spin, message, Descriptions, Divider,
  Typography, Badge, Timeline, Radio,
} from 'antd';
import {
  WarningOutlined, EyeOutlined, MessageOutlined, ReloadOutlined
} from '@ant-design/icons';
import 'dayjs';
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

const STATUS_MAP = {
  OPEN:      { status: 'warning', text: 'Mở' },
  IN_REVIEW: { status: 'processing', text: 'Đang phân tích' },
  PROPOSED:  { status: 'processing', text: 'Đã đề xuất' },
  RESOLVED:  { status: 'success', text: 'Đã giải quyết' },
  ESCALATED: { status: 'error', text: 'Đang khiếu nại' },
  CLOSED:    { status: 'default', text: 'Đã đóng' },
};

export default function PMConflictPage({ actorLabel = 'Project Manager' }) {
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

  const fetchList = useCallback(async () => {
    try {
      const data = await getConflictCases();
      setCases(Array.isArray(data) ? data : (data?.content ?? []));
    } catch {
      setError('Không thể tải danh sách xung đột nguồn lực.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(() => {
      if (isMounted) {
        setLoading(true);
        setError(null);
        fetchList();
      }
    });
    return () => { isMounted = false; };
  }, [refreshKey, fetchList]);

  const openDetail = async (record) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailLoad(true);
    try {
      const data = await getConflictCase(record.caseId ?? record.id);
      setDetail(data);
      const pending = (data.proposals ?? []).find(p => p.status === 'Pending' || p.status === 'PENDING');
      setActiveProposal(pending || null);
    } catch {
      message.error('Không thể tải thông tin chi tiết xung đột.');
      setDetailOpen(false);
    } finally {
      setDetailLoad(false);
    }
  };

  const submitRespond = async (vals) => {
    setRespondLoad(true);
    try {
      await respondToProposal(detail.caseId ?? detail.id, activeProposal.proposalId, {
        action: vals.action,
        counterComment: vals.action === 'COUNTER' ? vals.counterComment : 'Đồng ý phương án',
      });
      message.success('Đã gửi phản hồi thành công.');
      setRespondOpen(false);
      setDetailOpen(false);
      setRefreshKey(p => p + 1);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Gửi phản hồi thất bại.');
    } finally {
      setRespondLoad(false);
    }
  };

  const columns = [
    { title: 'Case ID', dataIndex: 'caseId', key: 'caseId', render: (v) => <Text code>#{v?.substring(0, 8).toUpperCase()}</Text> },
    { title: 'Nhân viên bị ảnh hưởng', dataIndex: 'affectedStaffName', key: 'affectedStaffName' },
    { title: 'Loại xung đột', dataIndex: 'conflictType', key: 'conflictType', render: (v) => <Tag color="red">{v}</Tag> },
    { title: 'Mức độ', dataIndex: 'severity', key: 'severity', render: (v) => <Tag color={v === 'HIGH' ? 'volcano' : 'orange'}>{v}</Tag> },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (s) => {
        const cfg = STATUS_MAP[s] || { status: 'default', text: s };
        return <Badge status={cfg.status} text={cfg.text} />;
      }
    },
    { title: 'Hành động', key: 'action', render: (_, r) => <Button type="link" icon={<EyeOutlined />} onClick={() => openDetail(r)}>Xem chi tiết</Button> },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}>
            <WarningOutlined style={{ color: '#faad14', marginRight: 8 }} />
            Danh sách Xung đột Nguồn lực — Quyền {actorLabel}
          </Title>
          <Button icon={<ReloadOutlined />} onClick={() => setRefreshKey(p => p + 1)} loading={loading}>Làm mới</Button>
        </div>
      </Card>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}

      <Table rowKey={(r) => r.caseId ?? r.id} columns={columns} dataSource={cases} loading={loading} size="small" />

      <Modal open={detailOpen} title={`Chi tiết Xung đột vụ việc #${detail?.caseId?.substring(0, 8).toUpperCase()}`} onCancel={() => setDetailOpen(false)} footer={null} width={700}>
        {detailLoad ? <Spin style={{ display: 'block', margin: '40px auto' }} /> : detail && (
          <>
            <Descriptions size="small" bordered column={2} style={{ marginTop: 12 }}>
              <Descriptions.Item label="Nhân viên bị over">{detail.affectedStaffName}</Descriptions.Item>
              <Descriptions.Item label="Mức độ nghiêm trọng"><Tag color="red">{detail.severity}</Tag></Descriptions.Item>
              <Descriptions.Item label="Dự án liên quan" span={2}>{detail.involvedProjects?.map(p => <Tag key={p} color="blue">{p}</Tag>)}</Descriptions.Item>
              <Descriptions.Item label="Mô tả xung đột" span={2}><Paragraph style={{ margin: 0 }}>{detail.description}</Paragraph></Descriptions.Item>
            </Descriptions>

            <Divider style={{ margin: '16px 0' }}>Đề xuất điều phối từ Resource Manager</Divider>
            {activeProposal ? (
              <Alert
                type="warning"
                message={<Text strong>Phương án đề xuất: {RESOLUTION_TYPE_LABELS[activeProposal.resolutionType] || activeProposal.resolutionType}</Text>}
                description={
                  <div style={{ marginTop: 6 }}>
                    <Paragraph type="secondary">{activeProposal.description}</Paragraph>
                    <Button type="primary" size="small" icon={<MessageOutlined />} onClick={() => { respondForm.resetFields(); setRespondOpen(true); }}>Phản hồi đề xuất này</Button>
                  </div>
                }
              />
            ) : (
              <Alert type="info" message="Hiện không có đề xuất nào đang chờ bạn phê duyệt." showIcon />
            )}

            {detail.proposals && detail.proposals.length > 0 && (
              <>
                <div style={{ fontWeight: 600, marginTop: 16, marginBottom: 8 }}>Lịch sử thương lượng phương án:</div>
                <Timeline size="small" items={detail.proposals.map((p, i) => ({
                  key: i,
                  color: p.status === 'Accepted' || p.status === 'ACCEPTED' ? 'green' : p.status === 'Rejected' || p.status === 'REJECTED' ? 'red' : 'blue',
                  children: (
                    <div>
                      <Text strong>{RESOLUTION_TYPE_LABELS[p.resolutionType] || p.resolutionType}</Text> - <Tag>{p.status}</Tag>
                      <div>{p.description}</div>
                    </div>
                  )
                }))} />
              </>
            )}
          </>
        )}
      </Modal>

      <Modal open={respondOpen} title="Gửi phản hồi phương án điều phối" onCancel={() => setRespondOpen(false)} onOk={() => respondForm.submit()} confirmLoading={respondLoad}>
        <Form form={respondForm} layout="vertical" onFinish={submitRespond} style={{ marginTop: 12 }}>
          <Form.Item name="action" label="Quyết định của bạn" rules={[{ required: true, message: 'Vui lòng chọn hành động' }]}>
            <Radio.Group>
              <Radio value="ACCEPT"><Text type="success" strong>Chấp nhận phương án</Text></Radio>
              <Radio value="COUNTER"><Text type="warning" strong>Từ chối & Ý kiến phản hồi ngược</Text></Radio>
            </Radio.Group>
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(prev, cur) => prev.action !== cur.action}>
            {({ getFieldValue }) => getFieldValue('action') === 'COUNTER' && (
              <Form.Item name="counterComment" label="Ý kiến đối ứng / Lý do từ chối" rules={[{ required: true, message: 'Nhập ý kiến đối ứng cụ thể' }]}>
                <TextArea rows={3} placeholder="Ghi rõ lý do không thể giảm % hoặc giải pháp thay thế dự kiến..." />
              </Form.Item>
            )}
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}