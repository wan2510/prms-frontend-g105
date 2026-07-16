import { useState, useEffect, useCallback } from 'react';
import {
  Card, Table, Tag, Button, Modal, Form, Select, Input, DatePicker,
  Space, message, Descriptions, Radio,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import { getSkillsets } from '../../humanResource/services/hrStaffService';
import {
  listSkillRequests, createSkillRequest, confirmSchedule, SKILL_REQUEST_STATUS_LABEL,
} from '../../shared/services/skillRequestService';

const { Option } = Select;

// FT-03: Staff gửi yêu cầu cập nhật kỹ năng mới cho TL.
// FT-19: Staff xác nhận đồng ý/không đồng ý lịch đánh giá TL gửi.
// FT-18: Staff xem danh sách yêu cầu của chính mình.
function MySkillRequestsPage() {
  const [items, setItems] = useState([]);
  const [skillsets, setSkillsets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [form] = Form.useForm();
  const [confirmForm] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, skillRes] = await Promise.all([listSkillRequests(), getSkillsets()]);
      setItems(reqRes.data);
      setSkillsets(skillRes.data.filter((s) => s.active !== false));
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được danh sách yêu cầu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = () => {
    form.validateFields().then(async (values) => {
      try {
        await createSkillRequest(values);
        message.success('Đã gửi yêu cầu cập nhật kỹ năng tới Team Lead.');
        setCreateOpen(false);
        form.resetFields();
        load();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Không gửi được yêu cầu.');
      }
    });
  };

  const handleConfirm = () => {
    confirmForm.validateFields().then(async (values) => {
      try {
        await confirmSchedule(confirmTarget.id, values);
        message.success(values.agree ? 'Đã xác nhận lịch đánh giá.' : 'Đã từ chối lịch, chờ TL gửi lịch mới.');
        setConfirmTarget(null);
        confirmForm.resetFields();
        load();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Có lỗi xảy ra.');
      }
    });
  };

  const columns = [
    { title: 'Kỹ năng', dataIndex: 'skillsetName', key: 'skillsetName' },
    { title: 'Level mong muốn', dataIndex: 'requestedLevel', key: 'requestedLevel', render: (v) => v || '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (s) => <Tag color={SKILL_REQUEST_STATUS_LABEL[s]?.color}>{SKILL_REQUEST_STATUS_LABEL[s]?.text || s}</Tag>,
    },
    {
      title: 'Lịch đánh giá', key: 'schedule',
      render: (_, r) => r.scheduleAt ? (
        <span>{dayjs(r.scheduleAt).format('DD/MM/YYYY HH:mm')}{r.scheduleNote ? ` — ${r.scheduleNote}` : ''}</span>
      ) : <span style={{ color: '#ccc' }}>—</span>,
    },
    { title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', render: (v) => dayjs(v).format('DD/MM/YYYY') },
    {
      title: 'Thao tác', key: 'action',
      render: (_, r) => r.status === 'ScheduleProposed'
        ? <Button size="small" type="primary" onClick={() => setConfirmTarget(r)}>Phản hồi lịch</Button>
        : null,
    },
  ];

  return (
    <div>
      <DashboardHeader role="STAFF" description="Yêu cầu cập nhật kỹ năng" />
      <Card
        title="Yêu cầu cập nhật kỹ năng của tôi"
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>Gửi yêu cầu mới</Button>}
      >
        <Table rowKey="id" dataSource={items} columns={columns} loading={loading} />
      </Card>

      <Modal
        title="Gửi yêu cầu cập nhật kỹ năng"
        open={createOpen}
        onOk={handleCreate}
        onCancel={() => { setCreateOpen(false); form.resetFields(); }}
        okText="Gửi yêu cầu"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="skillsetId" label="Kỹ năng" rules={[{ required: true, message: 'Chọn kỹ năng' }]}>
            <Select placeholder="Chọn kỹ năng" showSearch optionFilterProp="children">
              {skillsets.map((s) => <Option key={s.id} value={s.id}>{s.name}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="requestedLevel" label="Level mong muốn">
            <Input placeholder="Vd: Junior / Mid / Senior" />
          </Form.Item>
          <Form.Item name="staffNote" label="Ghi chú">
            <Input.TextArea rows={3} placeholder="Lý do / kinh nghiệm liên quan..." />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Phản hồi lịch đánh giá"
        open={!!confirmTarget}
        onOk={handleConfirm}
        onCancel={() => { setConfirmTarget(null); confirmForm.resetFields(); }}
        okText="Xác nhận"
      >
        {confirmTarget && (
          <>
            <Descriptions column={1} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Kỹ năng">{confirmTarget.skillsetName}</Descriptions.Item>
              <Descriptions.Item label="Thời gian">
                {dayjs(confirmTarget.scheduleAt).format('DD/MM/YYYY HH:mm')}
              </Descriptions.Item>
              <Descriptions.Item label="Ghi chú TL">{confirmTarget.scheduleNote || '—'}</Descriptions.Item>
            </Descriptions>
            <Form form={confirmForm} layout="vertical" initialValues={{ agree: true }}>
              <Form.Item name="agree" label="Bạn có đồng ý với lịch này không?">
                <Radio.Group>
                  <Radio value>Đồng ý</Radio>
                  <Radio value={false}>Không đồng ý</Radio>
                </Radio.Group>
              </Form.Item>
              <Form.Item name="note" label="Ghi chú (nếu không đồng ý)">
                <Input.TextArea rows={2} />
              </Form.Item>
            </Form>
          </>
        )}
      </Modal>
    </div>
  );
}

export default MySkillRequestsPage;
