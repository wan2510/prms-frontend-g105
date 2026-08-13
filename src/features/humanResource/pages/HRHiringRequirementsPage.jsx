import { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Button, Modal, Form, Select, message } from 'antd';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import {
  listHiringRequirements, updateHiringRequirementHrStatus, HIRING_STATUS_LABEL,
} from '../../shared/services/hiringRequirementService';

const { Option } = Select;

// SCR-26: "status update only to [HR] on APPROVED rows" — HR theo dõi tiến độ tuyển dụng
// sau khi Director đã duyệt: APPROVED -> FULFILLED. Huỷ yêu cầu là hành động riêng của
// RM (recall, chỉ khi PENDING) — HR không được phép huỷ yêu cầu đã duyệt qua API này.
// Bỏ trạng thái trung gian "Đang tuyển" (INPROGRESS) vì không nằm trong CHECK
// constraint chk_hrq_status của bảng hiring_request — chọn nó sẽ lỗi SQL Server 547.
// FT-17: HR xem toàn bộ danh sách yêu cầu tuyển dụng.
function HRHiringRequirementsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [target, setTarget] = useState(null);
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listHiringRequirements();
      setItems(res);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được danh sách yêu cầu tuyển dụng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleUpdate = () => {
    form.validateFields().then(async (values) => {
      try {
        await updateHiringRequirementHrStatus(target.id, values);
        message.success('Đã cập nhật tiến độ tuyển dụng.');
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
    {
      title: 'Kỹ năng yêu cầu', dataIndex: 'requiredSkillNames', key: 'requiredSkillNames',
      render: (v) => v?.length ? v.map((s) => <Tag key={s}>{s}</Tag>) : '—',
    },
    { title: 'Số lượng', dataIndex: 'quantity', key: 'quantity', width: 60 },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (s) => <Tag color={HIRING_STATUS_LABEL[s]?.color}>{HIRING_STATUS_LABEL[s]?.text || s}</Tag>,
    },
    { title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', render: (v) => dayjs(v).format('DD/MM/YYYY') },
    {
      title: 'Thao tác', key: 'action',
      render: (_, r) => r.status === 'APPROVED'
        ? <Button size="small" type="primary" onClick={() => setTarget(r)}>Cập nhật tiến độ</Button>
        : null,
    },
  ];

  return (
    <div>
      <DashboardHeader role="HR" description="Yêu cầu tuyển dụng (đã Director duyệt)" />
      <Card title="Danh sách yêu cầu tuyển dụng">
        <Table rowKey="id" dataSource={items} columns={columns} loading={loading} />
      </Card>

      <Modal
        title="Cập nhật tiến độ tuyển dụng"
        open={!!target}
        onOk={handleUpdate}
        onCancel={() => { setTarget(null); form.resetFields(); }}
        okText="Cập nhật"
      >
        {target && (
          <Form form={form} layout="vertical">
            <p><b>{target.jobPositionName || 'Vị trí chưa xác định'}</b> — SL: {target.quantity}</p>
            <Form.Item name="status" label="Trạng thái mới" rules={[{ required: true, message: 'Chọn trạng thái' }]}>
              <Select placeholder="Chọn trạng thái">
                <Option value="FULFILLED">Đã tuyển đủ</Option>
              </Select>
            </Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  );
}

export default HRHiringRequirementsPage;
