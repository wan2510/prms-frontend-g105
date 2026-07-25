import { useState, useEffect, useCallback } from 'react';
import {
  Card, Table, Tag, Button, Modal, Form, Select, Input,
  message, Descriptions, Radio,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import { getSkillsets, getJobLevels } from '../../humanResource/services/hrStaffService';
import {
  listSkillRequests, createSkillRequest,
  listEvaluationSchedules, respondEvaluationSchedule,
  SKILL_REQUEST_STATUS_LABEL, SCHEDULE_STATUS_LABEL,
} from '../../shared/services/skillRequestService';

const { Option } = Select;

// UC-05: Staff gửi yêu cầu cập nhật kỹ năng (Backend kiểm tra trùng PENDING theo BR-01).
// UC-42: Staff chấp nhận / từ chối lịch đánh giá TL gửi.
// SCR-13: Staff xem danh sách yêu cầu của chính mình (Backend tự lọc theo role).
function MySkillRequestsPage() {
  const [items, setItems] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [skillsets, setSkillsets] = useState([]);
  const [jobLevels, setJobLevels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [respondTarget, setRespondTarget] = useState(null); // EvaluationScheduleDto
  const [form] = Form.useForm();
  const [respondForm] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, schedRes, skillRes, levelRes] = await Promise.all([
        listSkillRequests(), listEvaluationSchedules(), getSkillsets(), getJobLevels(),
      ]);
      setItems(reqRes);
      setSchedules(schedRes);
      setSkillsets((skillRes || []).filter((s) => s.active !== false));
      setJobLevels(levelRes || []);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được danh sách yêu cầu.');
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  // Lịch (mới nhất) gắn với 1 yêu cầu — chỉ để hiển thị, mọi rule ở Backend
  const scheduleOf = (requestId) =>
    schedules.find((s) => s.skillRequestId === requestId);

  const handleCreate = () => {
    form.validateFields().then(async (values) => {
      try {
        await createSkillRequest(values);
        message.success('Đã gửi yêu cầu cập nhật kỹ năng.');
        setCreateOpen(false);
        form.resetFields();
        load();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Không gửi được yêu cầu.');
      }
    });
  };

  const handleRespond = () => {
    respondForm.validateFields().then(async (values) => {
      try {
        await respondEvaluationSchedule(respondTarget.id, {
          decision: values.decision,
          reason: values.reason,
        });
        message.success(values.decision === 'ACCEPT'
          ? 'Đã xác nhận lịch đánh giá.'
          : 'Đã từ chối lịch, TL có thể gửi lịch mới.');
        setRespondTarget(null);
        respondForm.resetFields();
        load();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Có lỗi xảy ra.');
      }
    });
  };

  const columns = [
    { title: 'Kỹ năng', dataIndex: 'skillName', key: 'skillName' },
    { title: 'Level mong muốn', dataIndex: 'requestedLevelName', key: 'requestedLevelName', render: (v) => v || '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (s) => <Tag color={SKILL_REQUEST_STATUS_LABEL[s]?.color}>{SKILL_REQUEST_STATUS_LABEL[s]?.text || s}</Tag>,
    },
    {
      title: 'Lịch đánh giá', key: 'schedule',
      render: (_, r) => {
        const s = scheduleOf(r.id);
        if (!s) return <span style={{ color: '#ccc' }}>—</span>;
        return (
          <span>
            {dayjs(s.proposedTime).format('DD/MM/YYYY HH:mm')}{' '}
            <Tag color={SCHEDULE_STATUS_LABEL[s.status]?.color}>{SCHEDULE_STATUS_LABEL[s.status]?.text || s.status}</Tag>
          </span>
        );
      },
    },
    { title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', render: (v) => dayjs(v).format('DD/MM/YYYY') },
    {
      title: 'Thao tác', key: 'action',
      render: (_, r) => {
        const s = scheduleOf(r.id);
        return s && s.status === 'PENDING'
          ? <Button size="small" type="primary" onClick={() => setRespondTarget(s)}>Phản hồi lịch</Button>
          : null;
      },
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
          <Form.Item name="requestedLevelId" label="Level mong muốn" rules={[{ required: true, message: 'Chọn level mong muốn' }]}>
            <Select placeholder="Chọn level">
              {jobLevels.map((l) => <Option key={l.id} value={l.id}>{l.name}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item
            name="justification" label="Lý do"
            rules={[{ required: true, message: 'Nhập lý do' }, { max: 500, message: 'Tối đa 500 ký tự' }]}
          >
            <Input.TextArea rows={3} placeholder="Lý do / kinh nghiệm liên quan..." />
          </Form.Item>
          <Form.Item name="evidence" label="Bằng chứng (link chứng chỉ, dự án...)" rules={[{ max: 255, message: 'Tối đa 255 ký tự' }]}>
            <Input placeholder="https://..." />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Phản hồi lịch đánh giá"
        open={!!respondTarget}
        onOk={handleRespond}
        onCancel={() => { setRespondTarget(null); respondForm.resetFields(); }}
        okText="Xác nhận"
      >
        {respondTarget && (
          <>
            <Descriptions column={1} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Kỹ năng">{respondTarget.skillName || '—'}</Descriptions.Item>
              <Descriptions.Item label="Thời gian">
                {dayjs(respondTarget.proposedTime).format('DD/MM/YYYY HH:mm')}
              </Descriptions.Item>
              <Descriptions.Item label="Phạm vi đánh giá">{respondTarget.scope || '—'}</Descriptions.Item>
              <Descriptions.Item label="Team Lead">{respondTarget.teamLeadName || '—'}</Descriptions.Item>
            </Descriptions>
            <Form form={respondForm} layout="vertical" initialValues={{ decision: 'ACCEPT' }}>
              <Form.Item name="decision" label="Bạn có đồng ý với lịch này không?">
                <Radio.Group>
                  <Radio value="ACCEPT">Đồng ý</Radio>
                  <Radio value="DECLINE">Không đồng ý</Radio>
                </Radio.Group>
              </Form.Item>
              <Form.Item name="reason" label="Lý do (nếu không đồng ý)" rules={[{ max: 300, message: 'Tối đa 300 ký tự' }]}>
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
