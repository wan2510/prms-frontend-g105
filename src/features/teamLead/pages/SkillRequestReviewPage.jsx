import { useState, useEffect, useCallback } from 'react';
import {
  Card, Table, Tag, Button, Modal, Form, Input, DatePicker, message, Descriptions, Radio,
} from 'antd';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import {
  listSkillRequests, proposeSchedule, submitEvaluation, SKILL_REQUEST_STATUS_LABEL,
} from '../../shared/services/skillRequestService';

// FT-13: TL gửi lịch đánh giá cho Staff sau khi nhận yêu cầu cập nhật kỹ năng.
// FT-02: TL gửi kết quả đánh giá (Pass/Fail) cho HR.
// FT-18: TL xem danh sách yêu cầu của các staff thuộc team mình quản lý.
function SkillRequestReviewPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [scheduleTarget, setScheduleTarget] = useState(null);
  const [evalTarget, setEvalTarget] = useState(null);
  const [scheduleForm] = Form.useForm();
  const [evalForm] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listSkillRequests();
      setItems(res.data);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được danh sách yêu cầu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSchedule = () => {
    scheduleForm.validateFields().then(async (values) => {
      try {
        await proposeSchedule(scheduleTarget.id, {
          scheduleAt: values.scheduleAt.toISOString(),
          scheduleNote: values.scheduleNote,
        });
        message.success('Đã gửi lịch đánh giá cho nhân viên.');
        setScheduleTarget(null);
        scheduleForm.resetFields();
        load();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Không gửi được lịch.');
      }
    });
  };

  const handleEvaluation = () => {
    evalForm.validateFields().then(async (values) => {
      try {
        await submitEvaluation(evalTarget.id, values);
        message.success('Đã gửi kết quả đánh giá cho HR.');
        setEvalTarget(null);
        evalForm.resetFields();
        load();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Không gửi được kết quả.');
      }
    });
  };

  const columns = [
    { title: 'Nhân viên', dataIndex: 'staffName', key: 'staffName' },
    { title: 'Kỹ năng', dataIndex: 'skillsetName', key: 'skillsetName' },
    { title: 'Level mong muốn', dataIndex: 'requestedLevel', key: 'requestedLevel', render: (v) => v || '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (s) => <Tag color={SKILL_REQUEST_STATUS_LABEL[s]?.color}>{SKILL_REQUEST_STATUS_LABEL[s]?.text || s}</Tag>,
    },
    { title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', render: (v) => dayjs(v).format('DD/MM/YYYY') },
    {
      title: 'Thao tác', key: 'action',
      render: (_, r) => {
        if (r.status === 'PendingSchedule' || r.status === 'ScheduleDeclined') {
          return <Button size="small" type="primary" onClick={() => setScheduleTarget(r)}>Gửi lịch đánh giá</Button>;
        }
        if (r.status === 'Scheduled') {
          return <Button size="small" type="primary" onClick={() => setEvalTarget(r)}>Gửi kết quả đánh giá</Button>;
        }
        return null;
      },
    },
  ];

  return (
    <div>
      <DashboardHeader role="TEAM_LEAD" description="Duyệt yêu cầu cập nhật kỹ năng" />
      <Card title="Yêu cầu cập nhật kỹ năng của team">
        <Table rowKey="id" dataSource={items} columns={columns} loading={loading} />
      </Card>

      <Modal
        title="Gửi lịch đánh giá"
        open={!!scheduleTarget}
        onOk={handleSchedule}
        onCancel={() => { setScheduleTarget(null); scheduleForm.resetFields(); }}
        okText="Gửi lịch"
      >
        {scheduleTarget && (
          <>
            <Descriptions column={1} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Nhân viên">{scheduleTarget.staffName}</Descriptions.Item>
              <Descriptions.Item label="Kỹ năng">{scheduleTarget.skillsetName}</Descriptions.Item>
            </Descriptions>
            <Form form={scheduleForm} layout="vertical">
              <Form.Item name="scheduleAt" label="Thời gian đánh giá" rules={[{ required: true, message: 'Chọn thời gian' }]}>
                <DatePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name="scheduleNote" label="Ghi chú (hình thức/địa điểm)">
                <Input.TextArea rows={2} placeholder="Vd: Phỏng vấn online qua Meet..." />
              </Form.Item>
            </Form>
          </>
        )}
      </Modal>

      <Modal
        title="Gửi kết quả đánh giá cho HR"
        open={!!evalTarget}
        onOk={handleEvaluation}
        onCancel={() => { setEvalTarget(null); evalForm.resetFields(); }}
        okText="Gửi kết quả"
      >
        {evalTarget && (
          <>
            <Descriptions column={1} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Nhân viên">{evalTarget.staffName}</Descriptions.Item>
              <Descriptions.Item label="Kỹ năng">{evalTarget.skillsetName}</Descriptions.Item>
            </Descriptions>
            <Form form={evalForm} layout="vertical" initialValues={{ evaluationResult: 'Pass' }}>
              <Form.Item name="evaluationResult" label="Kết quả" rules={[{ required: true }]}>
                <Radio.Group>
                  <Radio value="Pass">Đạt (Pass)</Radio>
                  <Radio value="Fail">Không đạt (Fail)</Radio>
                </Radio.Group>
              </Form.Item>
              <Form.Item name="evaluationNote" label="Nhận xét">
                <Input.TextArea rows={3} />
              </Form.Item>
            </Form>
          </>
        )}
      </Modal>
    </div>
  );
}

export default SkillRequestReviewPage;
