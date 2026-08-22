import { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Button, Modal, Form, Radio, Input, message } from 'antd';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import {
  getHiringRequirements as listHiringRequirements,
  approveOrRejectHiringRequirement as decideHiringRequirement,
  HIRING_STATUS_LABEL,
} from '../services/directorService';

// FT-16 — SCR-26: Director duyệt/từ chối các yêu cầu tuyển dụng đang Pending.
// FT-17: Director xem toàn bộ danh sách.
function DirectorHiringRequestsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [target, setTarget] = useState(null);
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listHiringRequirements();
      setItems(data);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được danh sách yêu cầu tuyển dụng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDecide = () => {
    form.validateFields().then(async (values) => {
      try {
        await decideHiringRequirement(target.id, values);
        message.success(values.decision === 'APPROVED' ? 'Đã duyệt yêu cầu tuyển dụng.' : 'Đã từ chối yêu cầu.');
        setTarget(null);
        form.resetFields();
        load();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Có lỗi xảy ra.');
      }
    }).catch(() => { /* lỗi validate đã hiển thị ngay dưới từng ô */ });
  };

  const columns = [
    { title: 'RM đề xuất', dataIndex: 'requestedByName', key: 'requestedByName' },
    { title: 'Vị trí', dataIndex: 'jobPositionName', key: 'jobPositionName', render: (v) => v || '—' },
    { title: 'Cấp bậc', dataIndex: 'jobLevelName', key: 'jobLevelName', render: (v) => v || '—' },
    { title: 'Số lượng', dataIndex: 'quantity', key: 'quantity', width: 60 },
    { title: 'Lý do', dataIndex: 'reason', key: 'reason', ellipsis: true },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (s) => <Tag color={HIRING_STATUS_LABEL[s]?.color}>{HIRING_STATUS_LABEL[s]?.text || s}</Tag>,
    },
    { title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', render: (v) => dayjs(v).format('DD/MM/YYYY') },
    {
      title: 'Thao tác', key: 'action',
      render: (_, r) => r.status === 'PENDING'
        ? <Button size="small" type="primary" onClick={() => setTarget(r)}>Xem xét & Duyệt</Button>
        : null,
    },
  ];

  return (
    <div>
      <DashboardHeader role="DIRECTOR" description="Yêu cầu tuyển dụng từ RM" />
      <Card title="Danh sách yêu cầu tuyển dụng">
        <Table rowKey="id" dataSource={items} columns={columns} loading={loading} />
      </Card>

      <Modal
        title="Duyệt yêu cầu tuyển dụng"
        open={!!target}
        onOk={handleDecide}
        onCancel={() => { setTarget(null); form.resetFields(); }}
        okText="Xác nhận"
      >
        {target && (
          <Form form={form} layout="vertical" initialValues={{ decision: 'APPROVED' }}>
            <p><b>{target.jobPositionName || 'Vị trí chưa xác định'}</b> — SL: {target.quantity}</p>
            <p style={{ color: 'var(--prms-text-secondary)' }}>{target.reason}</p>
            <Form.Item name="decision" label="Quyết định" rules={[{ required: true }]}>
              <Radio.Group>
                <Radio value="APPROVED">Duyệt</Radio>
                <Radio value="REJECTED">Từ chối</Radio>
              </Radio.Group>
            </Form.Item>
            <Form.Item name="reason" label="Ghi chú">
              <Input.TextArea rows={3} />
            </Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  );
}

export default DirectorHiringRequestsPage;
