import { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Button, Modal, Form, Select, InputNumber, Input, DatePicker, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import { getTeamOptions, getJobLevels, getJobPositions } from '../../humanResource/services/hrStaffService';
import {
  listHiringRequirements, createHiringRequirement, HIRING_STATUS_LABEL,
} from '../../shared/services/hiringRequirementService';

const { Option } = Select;

// FT-15: RM lập phiếu xin tuyển thêm nhân sự gửi Director.
// FT-17: RM xem danh sách yêu cầu tuyển dụng.
function ResourceRequirementsHiringPage() {
  const [items, setItems] = useState([]);
  const [teams, setTeams] = useState([]);
  const [positions, setPositions] = useState([]);
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, teamRes, posRes, levelRes] = await Promise.all([
        listHiringRequirements(), getTeamOptions(), getJobPositions(), getJobLevels(),
      ]);
      setItems(reqRes.data);
      setTeams(teamRes.data);
      setPositions(posRes.data);
      setLevels(levelRes.data);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được danh sách yêu cầu tuyển dụng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = () => {
    form.validateFields().then(async (values) => {
      try {
        await createHiringRequirement({
          ...values,
          targetStartDate: values.targetStartDate ? values.targetStartDate.format('YYYY-MM-DD') : null,
        });
        message.success('Đã gửi yêu cầu tuyển dụng tới Director.');
        setCreateOpen(false);
        form.resetFields();
        load();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Không gửi được yêu cầu.');
      }
    });
  };

  const columns = [
    { title: 'Team', dataIndex: 'teamName', key: 'teamName', render: (v) => v || '—' },
    { title: 'Vị trí', dataIndex: 'jobPositionName', key: 'jobPositionName', render: (v) => v || '—' },
    { title: 'Level', dataIndex: 'jobLevelName', key: 'jobLevelName', render: (v) => v || '—' },
    { title: 'SL', dataIndex: 'quantity', key: 'quantity', width: 60 },
    { title: 'Lý do', dataIndex: 'justification', key: 'justification', ellipsis: true },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (s) => <Tag color={HIRING_STATUS_LABEL[s]?.color}>{HIRING_STATUS_LABEL[s]?.text || s}</Tag>,
    },
    { title: 'Ghi chú Director', dataIndex: 'directorDecisionNote', key: 'directorDecisionNote', render: (v) => v || '—' },
    { title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', render: (v) => dayjs(v).format('DD/MM/YYYY') },
  ];

  return (
    <div>
      <DashboardHeader role="RESOURCE_MANAGER" description="Yêu cầu tuyển dụng" />
      <Card
        title="Danh sách yêu cầu tuyển dụng"
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>Lập phiếu xin tuyển</Button>}
      >
        <Table rowKey="id" dataSource={items} columns={columns} loading={loading} />
      </Card>

      <Modal
        title="Lập phiếu xin tuyển thêm nhân sự"
        open={createOpen}
        onOk={handleCreate}
        onCancel={() => { setCreateOpen(false); form.resetFields(); }}
        okText="Gửi Director"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="teamId" label="Team cần bổ sung">
            <Select placeholder="Chọn team" allowClear>
              {teams.map((t) => <Option key={t.id} value={t.id}>{t.name}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="jobPositionId" label="Vị trí cần tuyển">
            <Select placeholder="Chọn vị trí" allowClear>
              {positions.map((p) => <Option key={p.id} value={p.id}>{p.name}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="jobLevelId" label="Level mong muốn">
            <Select placeholder="Chọn level" allowClear>
              {levels.map((l) => <Option key={l.id} value={l.id}>{l.name}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="quantity" label="Số lượng" rules={[{ required: true, message: 'Nhập số lượng' }]} initialValue={1}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="targetStartDate" label="Thời điểm mong muốn có người">
            <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="justification" label="Lý do" rules={[{ required: true, message: 'Nhập lý do' }]}>
            <Input.TextArea rows={3} placeholder="Vd: Team đang quá tải, thiếu vị trí Backend Dev..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default ResourceRequirementsHiringPage;
