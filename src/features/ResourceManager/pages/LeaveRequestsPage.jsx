import { useState, useEffect, useCallback } from 'react';
import {
  Card, Table, Tag, Button, Modal, Form, Radio, Input, message, Tabs, Typography, Alert, List,
} from 'antd';
import { CalendarOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import { getLeaveRequests, decideLeaveRequest } from '../../shared/services/leaveService';
import StaffAssignedTasks from '../../shared/components/StaffAssignedTasks';
import { LEAVE_STATUS } from '../../../utils/enums';

const { Text } = Typography;
const { TextArea } = Input;

// RM xem toàn bộ danh sách đơn nghỉ phép (Backend tự lọc theo role,
// RM thấy tất cả thay vì chỉ đơn của mình như Staff).
// RM duyệt/từ chối đơn PENDING. 
// Nếu đơn trùng lịch với assignment đã xác nhận, Backend vẫn cho duyệt nhưng trả về warning +
// affectedAssignments để RM biết mà xử lý tiếp (không tự động chặn).
export default function LeaveRequestsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('PENDING');
  const [target, setTarget] = useState(null);
  const [warningResult, setWarningResult] = useState(null);
  const [form] = Form.useForm();

  const load = useCallback(() => {
    setLoading(true);
    getLeaveRequests(activeTab === 'ALL' ? undefined : { status: activeTab })
      .then((res) => setItems(Array.isArray(res) ? res : (res?.content ?? [])))
      .catch((err) => message.error(err?.response?.data?.message || 'Không tải được danh sách đơn nghỉ phép.'))
      .finally(() => setLoading(false));
  }, [activeTab]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const handleDecide = () => {
    form.validateFields().then(async (values) => {
      try {
        const res = await decideLeaveRequest(target.id, values);
        if (res?.warning) {
          setWarningResult(res);
        } else {
          message.success(values.decision === 'APPROVE' ? 'Đã duyệt đơn nghỉ phép.' : 'Đã từ chối đơn.');
        }
        setTarget(null);
        form.resetFields();
        load();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Có lỗi xảy ra.');
      }
    });
  };

  const columns = [
    { title: 'Nhân viên', dataIndex: 'staffName', key: 'staffName' },
    { title: 'Team', dataIndex: 'teamName', key: 'teamName', render: (v) => v || '—' },
    {
      title: 'Thời gian', key: 'period',
      render: (_, r) => `${dayjs(r.startDate).format('DD/MM/YYYY')} → ${dayjs(r.endDate).format('DD/MM/YYYY')}`,
    },
    { title: 'Lý do', dataIndex: 'reason', key: 'reason', ellipsis: true },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (s) => <Tag color={LEAVE_STATUS[s]?.color}>{LEAVE_STATUS[s]?.label || s}</Tag>,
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
      <DashboardHeader role="RESOURCE_MANAGER" description="Duyệt đơn nghỉ phép của nhân viên" />
      <Card
        title={<><CalendarOutlined style={{ marginRight: 8 }} />Danh sách đơn nghỉ phép</>}
        extra={
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            items={[
              { key: 'PENDING', label: 'Chờ duyệt' },
              { key: 'ACCEPTED', label: 'Đã duyệt' },
              { key: 'REJECTED', label: 'Từ chối' },
              { key: 'CANCELLED', label: 'Đã huỷ' },
              { key: 'ALL', label: 'Tất cả' },
            ]}
          />
        }
      >
        <Table rowKey="id" dataSource={items} columns={columns} loading={loading} size="small" />
      </Card>

      <Modal
        title="Duyệt đơn nghỉ phép"
        open={!!target}
        onOk={handleDecide}
        onCancel={() => { setTarget(null); form.resetFields(); }}
        okText="Xác nhận"
      >
        {target && (
          <Form form={form} layout="vertical" initialValues={{ decision: 'APPROVE' }}>
            <p><b>{target.staffName}</b></p>
            <p style={{ color: '#888' }}>
              {dayjs(target.startDate).format('DD/MM/YYYY')} → {dayjs(target.endDate).format('DD/MM/YYYY')}
            </p>
            <p style={{ color: '#888' }}>{target.reason}</p>
            {/* SCR-05: hiển thị task đang giao của NV để RM cân nhắc trước khi duyệt nghỉ. */}
            <div style={{ marginBottom: 12 }}>
              <Text strong style={{ fontSize: 13 }}>Task đang được giao của nhân viên:</Text>
              <div style={{ marginTop: 6, maxHeight: 180, overflowY: 'auto' }}>
                <StaffAssignedTasks staffId={target.staffId} />
              </div>
            </div>
            <Form.Item name="decision" label="Quyết định" rules={[{ required: true }]}>
              <Radio.Group>
                <Radio value="APPROVE">Duyệt</Radio>
                <Radio value="REJECT">Từ chối</Radio>
              </Radio.Group>
            </Form.Item>
            <Form.Item
              name="reason"
              label="Ghi chú / Lý do từ chối"
              dependencies={['decision']}
              rules={[({ getFieldValue }) => ({
                required: getFieldValue('decision') === 'REJECT',
                message: 'Vui lòng nhập lý do từ chối',
              })]}
            >
              <TextArea rows={3} maxLength={300} placeholder="Bắt buộc nếu từ chối..." />
            </Form.Item>
          </Form>
        )}
      </Modal>

      <Modal
        title="Đơn đã duyệt — trùng lịch phân công"
        open={!!warningResult}
        onOk={() => setWarningResult(null)}
        onCancel={() => setWarningResult(null)}
        cancelButtonProps={{ style: { display: 'none' } }}
        okText="Đã hiểu"
      >
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12 }}
          message="Đơn nghỉ phép đã được duyệt, nhưng trùng thời gian với (các) assignment đã xác nhận sau. Vui lòng kiểm tra lại kế hoạch phân bổ."
        />
        <List
          size="small"
          dataSource={warningResult?.affectedAssignments || []}
          renderItem={(a) => (
            <List.Item>
              <Text strong>{a.projectName}</Text>
              <Text type="secondary" style={{ marginLeft: 8 }}>
                {dayjs(a.startDate).format('DD/MM/YYYY')} → {dayjs(a.endDate).format('DD/MM/YYYY')} · {a.allocationPercent}%
              </Text>
            </List.Item>
          )}
        />
      </Modal>
    </div>
  );
}