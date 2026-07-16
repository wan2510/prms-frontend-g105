import { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Button, Modal, Form, Radio, Input, message } from 'antd';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import {
  listHiringRequirements, decideHiringRequirement, HIRING_STATUS_LABEL,
} from '../../shared/services/hiringRequirementService';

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
      const res = await listHiringRequirements();
      setItems(res.data);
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
        message.success(values.decision === 'Approved' ? 'Đã duyệt yêu cầu tuyển dụng.' : 'Đã từ chối yêu cầu.');
        setTarget(null);
        form.resetFields();
        load();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Có lỗi xảy ra.');
      }
    });
  };

  const columns = [
    { title: 'RM đề xuất', dataIndex: 'requestedByName', key: 'requestedByName' },
    { title: 'Team', dataIndex: 'teamName', key: 'teamName', render: (v) => v || '—' },
    { title: 'Vị trí', dataIndex: 'jobPositionName', key: 'jobPositionName', render: (v) => v || '—' },
    { title: 'SL', dataIndex: 'quantity', key: 'quantity', width: 60 },
    { title: 'Lý do', dataIndex: 'justification', key: 'justification', ellipsis: true },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (s) => <Tag color={HIRING_STATUS_LABEL[s]?.color}>{HIRING_STATUS_LABEL[s]?.text || s}</Tag>,
    },
    { title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', render: (v) => dayjs(v).format('DD/MM/YYYY') },
    {
      title: 'Thao tác', key: 'action',
      render: (_, r) => r.status === 'Pending'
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
          <Form form={form} layout="vertical" initialValues={{ decision: 'Approved' }}>
            <p><b>{target.jobPositionName || 'Vị trí chưa xác định'}</b> — Team {target.teamName || '—'} — SL: {target.quantity}</p>
            <p style={{ color: '#888' }}>{target.justification}</p>
            <Form.Item name="decision" label="Quyết định" rules={[{ required: true }]}>
              <Radio.Group>
                <Radio value="Approved">Duyệt</Radio>
                <Radio value="Rejected">Từ chối</Radio>
              </Radio.Group>
            </Form.Item>
            <Form.Item name="note" label="Ghi chú">
              <Input.TextArea rows={3} />
            </Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  );
}

export default DirectorHiringRequestsPage;
