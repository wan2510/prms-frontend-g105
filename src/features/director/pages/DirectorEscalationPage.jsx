import { useState, useEffect, useCallback } from 'react';
import {
  Table, Tag, Button, Card, Modal, Form, Input, Radio, Select,
  Alert, Spin, Space, message, Descriptions, Divider,
  Typography, Badge, Steps
} from 'antd';
import { RESOLUTION_TYPE } from '../../../utils/enums';
import {
  EyeOutlined, LockOutlined, ReloadOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getEscalationCases,
  getEscalationCase,
  recordDirectorDecision,
} from '../services/directorService';

const { TextArea } = Input;
const { Title, Text, Paragraph } = Typography;

// Mã hồ sơ/xung đột từ backend là ID SỐ (Long), không phải chuỗi UUID — nên KHÔNG
// gọi .substring() thẳng lên nó (số không có .substring → crash cả trang). Chuẩn hoá
// về chuỗi rồi mới cắt/định dạng, để hiển thị đúng dù ID là số hay chuỗi.
const fmtId = (v) => {
  if (v == null) return '—';
  const s = String(v);
  return s.length > 8 ? s.substring(0, 8).toUpperCase() : s.toUpperCase();
};

const CASE_STATUS_CONFIG = {
  PENDING: { color: 'orange',  label: 'Chờ Director xử lý', step: 1 },
  DECIDED: { color: 'blue',    label: 'Director đã phán quyết',  step: 2 },
  CLOSED:  { color: 'default', label: 'Đã thực thi & đóng',    step: 3 },
};

export default function DirectorEscalationPage() {
  const [cases,       setCases]      = useState([]);
  const [loading,     setLoading]    = useState(false);
  const [error,       setError]      = useState(null);
  const [refreshKey,  setRefreshKey] = useState(0);
  const [detailOpen,  setDetailOpen] = useState(false);
  const [detail,      setDetail]     = useState(null);
  const [detailLoad,  setDetailLoad] = useState(false);
  const [decideOpen,  setDecideOpen] = useState(false);
  const [decideLoad,  setDecideLoad] = useState(false);
  const [decideForm]                 = Form.useForm();

  const fetchList = useCallback(async () => {
    try {
      const data = await getEscalationCases();
      setCases(data);
    } catch {
      setError('Không thể tải danh sách hồ sơ khiếu nại leo thang.');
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
      const data = await getEscalationCase(record.escalationId ?? record.id);
      setDetail(data);
    } catch {
      message.error('Không thể tải thông tin chi tiết gói hồ sơ.');
      setDetailOpen(false);
    } finally {
      setDetailLoad(false);
    }
  };

  const submitDecision = async (vals) => {
    setDecideLoad(true);
    try {
      // BF-06: bỏ phiếu đồng ý phương án khuyến nghị của RM, hoặc ra phán quyết mới.
      const approveRecommended = vals.mode === 'APPROVE';
      await recordDirectorDecision(detail.escalationId ?? detail.id, {
        approveRecommended,
        decisionText: approveRecommended ? undefined : vals.decisionText,
        // Loại phương án Director quyết — để hệ thống ghi Final Decision có kiểu và
        // khoá đúng hành động xử lý (giống Case A). Bắt buộc chọn.
        resolutionType: vals.resolutionType,
      });
      message.success('Đã ghi nhận quyết định ràng buộc vĩnh viễn.');
      setDecideOpen(false);
      setDetailOpen(false);
      setRefreshKey(p => p + 1);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Ghi nhận quyết định thất bại.');
    } finally {
      setDecideLoad(false);
    }
  };

  const columns = [
    { title: 'Mã vụ việc', dataIndex: 'escalationId', key: 'escalationId', render: (v) => <Text code>#ESC-{fmtId(v)}</Text> },
    { title: 'Conflict ID liên kết', dataIndex: 'conflictCaseId', key: 'conflictCaseId', render: (v) => <Text code>#{fmtId(v)}</Text> },
    { title: 'Nhân sự liên quan', dataIndex: 'affectedStaffName', key: 'affectedStaffName' },
    { title: 'Ngày tiếp nhận', dataIndex: 'createdAt', render: (v) => v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (v) => {
        const map = { PENDING: ['orange', 'Chờ xử lý'], DECIDED: ['blue', 'Đã quyết định'], CLOSED: ['default', 'Đã đóng'] };
        return <Badge color={map[v]?.[0] || 'default'} text={map[v]?.[1] || v} />;
      }
    },
    { title: 'Hành động', key: 'action', render: (_, r) => <Button type="link" icon={<EyeOutlined />} onClick={() => openDetail(r)}>Xem hồ sơ</Button> },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}>Hồ sơ Leo thang & Khiếu nại Nguồn lực (Quyền Director)</Title>
          <Button icon={<ReloadOutlined />} onClick={() => setRefreshKey(p => p + 1)} loading={loading}>Làm mới</Button>
        </div>
      </Card>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}

      <Table rowKey="escalationId" columns={columns} dataSource={cases} loading={loading} size="small" />

      <Modal open={detailOpen} title={`Hồ sơ Leo Thang Xung Đột #ESC-${fmtId(detail?.escalationId)}`} onCancel={() => setDetailOpen(false)} footer={null} width={750}>
        {detailLoad ? <Spin style={{ display: 'block', margin: '40px auto' }} /> : detail && (
          <>
            <Steps size="small" current={CASE_STATUS_CONFIG[detail.status]?.step ?? 1} style={{ marginTop: 12, marginBottom: 20 }} items={[{ title: 'RM nộp hồ sơ' }, { title: 'Director quyết định' }, { title: 'Thực thi & Đóng' }]} />
            <Descriptions size="small" bordered column={2}>
              <Descriptions.Item label="Nhân viên tranh chấp">{detail.affectedStaffName}</Descriptions.Item>
              <Descriptions.Item label="Trạng thái"><Tag color={CASE_STATUS_CONFIG[detail.status]?.color}>{CASE_STATUS_CONFIG[detail.status]?.label}</Tag></Descriptions.Item>
            </Descriptions>
            <Divider orientation="left">Báo cáo phân tích kỹ thuật từ RM</Divider>
            <Paragraph style={{ background: '#fafafa', padding: 12, borderRadius: 4 }}>{detail.finalAnalysis}</Paragraph>
            <Divider orientation="left">Giải pháp RM khuyến nghị</Divider>
            <Alert type="success" message={detail.recommendedOption} />

            {detail.directorDecision ? (
              <>
                <Divider />
                <Alert type="info" icon={<LockOutlined />} showIcon message={
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <Text strong>Quyết định ràng buộc tối cao (Không thể chỉnh sửa)</Text>
                    <Text type="secondary">{detail.directorDecision}</Text>
                  </Space>
                } />
              </>
            ) : (
              detail.status === 'PENDING' && (
                <><Divider /><Button type="primary" block icon={<CheckCircleOutlined />} onClick={() => { decideForm.resetFields(); setDecideOpen(true); }} style={{ background: '#722ed1', borderColor: '#722ed1' }}>Ban hành phán quyết ràng buộc</Button></>
              )
            )}
          </>
        )}
      </Modal>

      <Modal open={decideOpen} title="Ghi nhận Quyết định Phán Quyết Ràng Buộc" onCancel={() => setDecideOpen(false)} onOk={() => decideForm.submit()} confirmLoading={decideLoad} okText="Xác nhận & Khóa vĩnh viễn" okButtonProps={{ danger: true }}>
        <Alert type="error" message="Chú ý Quy tắc: Quyết định sau khi lưu sẽ được khóa cứng vĩnh viễn để thực thi." showIcon style={{ marginBottom: 14 }} />
        <Form form={decideForm} layout="vertical" onFinish={submitDecision} initialValues={{ mode: 'APPROVE' }}>
          {/* BF-06 (step 7.1 vs 7.2): bỏ phiếu đồng ý phương án khuyến nghị, hoặc ra phán quyết mới. */}
          <Form.Item name="mode" label="Hình thức phán quyết" rules={[{ required: true }]}>
            <Radio.Group>
              <Space direction="vertical">
                <Radio value="APPROVE">Đồng ý phương án khuyến nghị của RM{detail?.recommendedOption ? `: ${detail.recommendedOption}` : ''}</Radio>
                <Radio value="NEW">Ra phán quyết mới</Radio>
              </Space>
            </Radio.Group>
          </Form.Item>
          {/* Loại phương án Director quyết — hội tụ về cùng Final Decision model với luồng thường. */}
          <Form.Item
            name="resolutionType" label="Loại phương án quyết định (Final Decision)"
            tooltip="Xác định hành động RM được phép thực thi sau khi nhận quyết định (Sửa phân bổ / Thay người / Đào tạo)."
            rules={[{ required: true, message: 'Chọn loại phương án cho quyết định' }]}
          >
            <Select
              placeholder="Chọn loại phương án"
              options={Object.entries(RESOLUTION_TYPE).map(([v, o]) => ({ value: v, label: o.label }))}
            />
          </Form.Item>
          <Form.Item
            noStyle
            shouldUpdate={(prev, cur) => prev.mode !== cur.mode}
          >
            {({ getFieldValue }) => getFieldValue('mode') === 'NEW' && (
              <Form.Item name="decisionText" label="Nội dung chỉ thị điều phối chi tiết" rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập quyết định điều phối' }]}>
                <TextArea rows={4} placeholder="Ghi rõ phương án phân bổ được chọn, điều dãn tiến độ dự án nào, chỉ thị cho PM/TL thực hiện..." />
              </Form.Item>
            )}
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}