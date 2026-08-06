import { useState, useEffect, useCallback } from 'react';
import {
  Card, Table, Tag, Button, Modal, Form, Input, Select, DatePicker, message, Descriptions, Radio,
} from 'antd';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import { getJobLevels } from '../../humanResource/services/hrStaffService';
import {
  listSkillRequests, listEvaluationSchedules, createEvaluationSchedule,
  withdrawEvaluationSchedule, recordEvaluationResult,
  SKILL_REQUEST_STATUS_LABEL, SCHEDULE_STATUS_LABEL,
} from '../../shared/services/skillRequestService';

const { Option } = Select;

// UC-15: TL gửi lịch đánh giá (Backend kiểm tra: đúng team, ngày tương lai, 1 lịch PENDING/nhân viên).
// UC-17: TL ghi kết quả đánh giá trên lịch đã được Staff chấp nhận -> gửi HR (UC-16).
// SCR-13: TL chỉ thấy yêu cầu của team mình (Backend tự lọc theo role).
function SkillRequestReviewPage() {
  const [items, setItems] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [jobLevels, setJobLevels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [scheduleTarget, setScheduleTarget] = useState(null); // SkillRequestDto
  const [evalTarget, setEvalTarget] = useState(null);         // EvaluationScheduleDto
  const [scheduleForm] = Form.useForm();
  const [evalForm] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, schedRes, levelRes] = await Promise.all([
        listSkillRequests(), listEvaluationSchedules(), getJobLevels(),
      ]);
      setItems(reqRes);
      setSchedules(schedRes);
      setJobLevels(levelRes || []);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được danh sách yêu cầu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(load).catch(() => {});
  }, [load]);

  const scheduleOf = (requestId) => schedules.find((s) => s.skillRequestId === requestId);

  const handleSchedule = () => {
    scheduleForm.validateFields().then(async (values) => {
      try {
        await createEvaluationSchedule({
          staffId: scheduleTarget.staffId,
          skillRequestId: scheduleTarget.id,
          proposedTime: values.proposedTime.toISOString(),
          scope: values.scope,
        });
        message.success('Đã gửi lịch đánh giá cho nhân viên.');
        setScheduleTarget(null);
        scheduleForm.resetFields();
        load();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Không gửi được lịch.');
      }
    }).catch(() => { /* lỗi validate đã hiển thị ngay dưới từng ô */ });
  };

  const handleWithdraw = async (schedule) => {
    try {
      await withdrawEvaluationSchedule(schedule.id);
      message.success('Đã thu hồi lịch đánh giá.');
      load();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không thu hồi được lịch.');
    }
  };

  const handleEvaluation = () => {
    evalForm.validateFields().then(async (values) => {
      try {
        await recordEvaluationResult(evalTarget.id, values);
        message.success('Đã gửi kết quả đánh giá cho HR.');
        setEvalTarget(null);
        evalForm.resetFields();
        load();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Không gửi được kết quả.');
      }
    }).catch(() => { /* lỗi validate đã hiển thị ngay dưới từng ô */ });
  };

  const columns = [
    { title: 'Nhân viên', dataIndex: 'staffName', key: 'staffName' },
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
      title: 'Thao tác', key: 'action', width: 190,
      render: (_, r) => {
        const s = scheduleOf(r.id);
        // PENDING (chưa có lịch) hoặc lịch trước bị DECLINED/CANCELLED -> gửi lịch (mới)
        if (r.status === 'PENDING') {
          return <Button size="small" type="primary" onClick={() => setScheduleTarget(r)}>Gửi lịch đánh giá</Button>;
        }
        // TESTING = đã lên lịch (DB chk_sur_status không có SCHEDULED); gate nút theo status của lịch.
        if (r.status === 'TESTING' && s) {
          if (s.status === 'PENDING') {
            return <Button size="small" onClick={() => handleWithdraw(s)}>Thu hồi lịch</Button>;
          }
          if (s.status === 'ACCEPTED') {
            return <Button size="small" type="primary" onClick={() => setEvalTarget(s)}>Gửi kết quả đánh giá</Button>;
          }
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
              <Descriptions.Item label="Kỹ năng">{scheduleTarget.skillName}</Descriptions.Item>
            </Descriptions>
            <Form form={scheduleForm} layout="vertical">
              <Form.Item name="proposedTime" label="Thời gian đánh giá" rules={[{ required: true, message: 'Chọn thời gian' }]}>
                <DatePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item
                name="scope" label="Phạm vi / hình thức đánh giá"
                rules={[{ required: true, whitespace: true, message: 'Nhập phạm vi đánh giá' }, { max: 500, message: 'Tối đa 500 ký tự' }]}
              >
                <Input.TextArea rows={2} placeholder="Vd: Phỏng vấn online qua Meet, tập trung Spring Boot..." />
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
              <Descriptions.Item label="Kỹ năng">{evalTarget.skillName || '—'}</Descriptions.Item>
            </Descriptions>
            <Form form={evalForm} layout="vertical" initialValues={{ recommendation: 'UPGRADE' }}>
              <Form.Item name="assessedLevelId" label="Level đánh giá đạt được" rules={[{ required: true, message: 'Chọn level' }]}>
                <Select placeholder="Chọn level">
                  {jobLevels.map((l) => <Option key={l.id} value={l.id}>{l.name}</Option>)}
                </Select>
              </Form.Item>
              <Form.Item name="recommendation" label="Khuyến nghị" rules={[{ required: true, message: 'Chọn khuyến nghị' }]}>
                <Radio.Group>
                  <Radio value="UPGRADE">Đề xuất nâng cấp</Radio>
                  <Radio value="NO_CHANGE">Giữ nguyên</Radio>
                  <Radio value="NEEDS_TRAINING">Cần đào tạo thêm</Radio>
                </Radio.Group>
              </Form.Item>
              <Form.Item
                name="comments" label="Nhận xét"
                rules={[{ required: true, whitespace: true, message: 'Nhập nhận xét' }, { max: 500, message: 'Tối đa 500 ký tự' }]}
              >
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
