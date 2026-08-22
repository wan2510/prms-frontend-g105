import { useState, useEffect, useCallback } from 'react';
import {
  Card, Table, Tag, Button, Modal, Form, Radio, Input, message, Tabs,
  Typography, Alert, List, Space,
} from 'antd';
import { CalendarOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import {
  getLeaveRequests, decideLeaveRequest, reopenLeaveRequest,
} from '../services/leaveService';
import StaffAssignedTasks from '../components/StaffAssignedTasks';
import { LEAVE_STATUS } from '../../../utils/enums';

const { Text } = Typography;
const { TextArea } = Input;

/**
 * Màn danh sách đơn nghỉ phép dùng chung cho 2 role, phân biệt bằng prop `mode`:
 *
 *   mode="TL" — Team Lead là NGƯỜI DUYỆT (đổi từ RM sang TL, 2026-07). Chỉ thấy
 *               đơn của nhân viên trong team mình (Backend lọc), duyệt/từ chối
 *               đơn PENDING.
 *   mode="RM" — Resource Manager XEM toàn trung tâm, KHÔNG duyệt. Chỉ có thể yêu
 *               cầu TL xem xét lại một đơn đã quyết định (đưa đơn về PENDING).
 *
 * Gộp làm một component vì phần list/filter/hiển thị giống hệt nhau; chỉ khác
 * cột hành động và modal đi kèm.
 */
export default function LeaveApprovalPage({ mode }) {
  const isTl = mode === 'TL';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(isTl ? 'PENDING' : 'ALL');
  const [target, setTarget] = useState(null);         // đơn đang duyệt (TL)
  const [reopenTarget, setReopenTarget] = useState(null); // đơn xin xem xét lại (RM)
  const [warningResult, setWarningResult] = useState(null);
  const [form] = Form.useForm();
  const [reopenForm] = Form.useForm();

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
    }).catch(() => { /* lỗi validate đã hiển thị ngay dưới từng ô */ });
  };

  const handleReopen = () => {
    reopenForm.validateFields().then(async (values) => {
      try {
        await reopenLeaveRequest(reopenTarget.id, values.reason);
        message.success('Đã chuyển đơn về chờ duyệt để Team Lead xem xét lại.');
        setReopenTarget(null);
        reopenForm.resetFields();
        load();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Không gửi được yêu cầu xem xét lại.');
      }
    }).catch(() => { /* lỗi validate đã hiển thị ngay dưới từng ô */ });
  };

  const columns = [
    { title: 'Nhân viên', dataIndex: 'staffName', key: 'staffName' },
    { title: 'Nhóm', dataIndex: 'teamName', key: 'teamName', render: (v) => v || '—' },
    {
      title: 'Thời gian', key: 'period',
      render: (_, r) => `${dayjs(r.startDate).format('DD/MM/YYYY')} → ${dayjs(r.endDate).format('DD/MM/YYYY')}`,
    },
    { title: 'Lý do', dataIndex: 'reason', key: 'reason', ellipsis: true },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (s) => <Tag color={LEAVE_STATUS[s]?.color}>{LEAVE_STATUS[s]?.label || s}</Tag>,
    },
    { title: 'Người duyệt', dataIndex: 'decidedByName', key: 'decidedByName', render: (v) => v || '—' },
    { title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', render: (v) => dayjs(v).format('DD/MM/YYYY') },
    {
      title: 'Thao tác', key: 'action', width: 170,
      render: (_, r) => {
        if (isTl) {
          return r.status === 'PENDING'
            ? <Button size="small" type="primary" onClick={() => setTarget(r)}>Xem xét & Duyệt</Button>
            : null;
        }
        // RM: chỉ mở lại được đơn đã quyết định.
        return ['ACCEPTED', 'REJECTED'].includes(r.status)
          ? <Button size="small" onClick={() => setReopenTarget(r)}>Yêu cầu xem xét lại</Button>
          : null;
      },
    },
  ];

  return (
    <div>
      <DashboardHeader
        role={isTl ? 'TEAM_LEAD' : 'RESOURCE_MANAGER'}
        description={isTl
          ? 'Duyệt đơn nghỉ phép của nhân viên trong team'
          : 'Theo dõi đơn nghỉ phép toàn trung tâm'}
      />

      {!isTl && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="Đơn nghỉ phép do Team Lead của nhân viên duyệt"
          description="Bạn xem được toàn bộ đơn của trung tâm. Nếu thấy một quyết định cần cân nhắc lại, dùng “Yêu cầu xem xét lại” để chuyển đơn về trạng thái chờ duyệt cho Team Lead quyết lần nữa."
        />
      )}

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

      {/* TL duyệt/từ chối */}
      <Modal
        title="Duyệt đơn nghỉ phép"
        open={!!target}
        onOk={handleDecide}
        onCancel={() => { setTarget(null); form.resetFields(); }}
        okText="Xác nhận"
        destroyOnClose
      >
        {target && (
          <Form form={form} layout="vertical" initialValues={{ decision: 'APPROVE' }}>
            <p><b>{target.staffName}</b></p>
            <p style={{ color: 'var(--prms-text-secondary)' }}>
              {dayjs(target.startDate).format('DD/MM/YYYY')} → {dayjs(target.endDate).format('DD/MM/YYYY')}
            </p>
            <p style={{ color: 'var(--prms-text-secondary)' }}>{target.reason}</p>

            {/* Đơn từng bị RM yêu cầu xem xét lại thì phải cho TL thấy lý do. */}
            {(target.decisionReason || '').startsWith('[RM yêu cầu xem xét lại]') && (
              <Alert type="warning" showIcon style={{ marginBottom: 12 }}
                message="RM đã yêu cầu xem xét lại đơn này"
                description={target.decisionReason} />
            )}

            {/* SCR-05: hiển thị task đang giao của NV để cân nhắc trước khi duyệt nghỉ. */}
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

      {/* RM yêu cầu xem xét lại */}
      <Modal
        title="Yêu cầu Team Lead xem xét lại"
        open={!!reopenTarget}
        onOk={handleReopen}
        onCancel={() => { setReopenTarget(null); reopenForm.resetFields(); }}
        okText="Chuyển về chờ duyệt"
        destroyOnClose
      >
        {reopenTarget && (
          <Form form={reopenForm} layout="vertical">
            <Space direction="vertical" size={2} style={{ marginBottom: 12 }}>
              <Text strong>{reopenTarget.staffName}</Text>
              <Text type="secondary">
                {dayjs(reopenTarget.startDate).format('DD/MM/YYYY')} → {dayjs(reopenTarget.endDate).format('DD/MM/YYYY')}
                {' · '}quyết định hiện tại: {LEAVE_STATUS[reopenTarget.status]?.label || reopenTarget.status}
              </Text>
            </Space>
            <Alert type="warning" showIcon style={{ marginBottom: 12 }}
              message="Đơn sẽ trở về trạng thái chờ duyệt và xoá dấu quyết định cũ."
              description="Team Lead phụ trách sẽ phải quyết định lại." />
            <Form.Item
              name="reason"
              label="Lý do yêu cầu xem xét lại"
              rules={[
                { required: true, whitespace: true, message: 'Nhập lý do để Team Lead hiểu vì sao đơn bị mở lại' },
                { max: 300, message: 'Tối đa 300 ký tự' },
              ]}
            >
              <TextArea rows={3} maxLength={300}
                placeholder="Ví dụ: nhân sự này đang là người duy nhất phụ trách hạng mục sắp tới hạn..." />
            </Form.Item>
          </Form>
        )}
      </Modal>

      {/* Cảnh báo trùng lịch phân công sau khi duyệt (AF-02 UC-08) */}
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
