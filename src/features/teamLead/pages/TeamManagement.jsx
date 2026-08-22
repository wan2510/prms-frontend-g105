import { useState, useEffect, useCallback } from 'react';
import {
  Table, Button, Card, Row, Col, Statistic, Tag, Space, Progress, Modal,
  Form, Select, DatePicker, Checkbox, message, Popconfirm, Typography, Tooltip
} from 'antd';
import {
  TeamOutlined, UserOutlined, WarningOutlined, ReloadOutlined,
  UsergroupAddOutlined, ProfileOutlined, DeleteOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getTeamMembers, getAssignableProjects, getMemberAssignments,
  assignMember, removeAssignment
} from '../services/tlService';
import PlannedHoursField from '../../shared/components/PlannedHoursField';
// Row status của allocation — dùng CHUNG từ enums (FE-DUP-003). Trước đây khai
// cục bộ bằng key Title-case ('Proposed'...) nhưng backend ghi CHỮ HOA, nên nhãn
// luôn rơi về giá trị thô — nay chuẩn hoá qua norm() + map dùng chung.
import { ASSIGNMENT_STATUS } from '../../../utils/enums';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const norm = (s) => (s || '').trim().toUpperCase();

export default function TeamManagement() {
  const [members, setMembers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);

  const [assignOpen, setAssignOpen] = useState(false);
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [assignForm] = Form.useForm();

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailTarget, setDetailTarget] = useState(null);
  const [detailRows, setDetailRows] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchMembers = useCallback(() => {
    setLoading(true);
    getTeamMembers()
      .then((res) => setMembers(Array.isArray(res) ? res : (res?.content ?? [])))
      .catch(() => message.error('Không tải được danh sách thành viên.'))
      .finally(() => setLoading(false));
  }, []);

  // Hoãn sang microtask thay vì gọi setState ngay trong thân effect: gọi thẳng
  // sinh render dây chuyền (React cảnh báo set-state-in-effect).
  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(() => {
      if (!isMounted) return;
      fetchMembers();
      getAssignableProjects()
        .then((res) => { if (isMounted) setProjects(Array.isArray(res) ? res : []); })
        .catch(() => {});
    });
    return () => { isMounted = false; };
  }, [fetchMembers]);

  // ── Gán dự án ──────────────────────────────────────────────────────
  const openAssign = (member) => {
    setAssignTarget(member);
    setSelectedProjectId(null);
    assignForm.resetFields();
    // Không đặt sẵn % nữa: tỉ lệ phân bổ do BE sinh ra từ số giờ kế hoạch.
    assignForm.setFieldsValue({ dateRange: [dayjs(), dayjs().add(1, 'month')] });
    setAssignOpen(true);
  };

  // Ô số giờ cần biết khoảng ngày để hỏi BE ra %effort tương ứng.
  const assignRange = Form.useWatch('dateRange', assignForm);
  const assignFrom = assignRange?.[0] ? assignRange[0].format('YYYY-MM-DD') : null;
  const assignTo = assignRange?.[1] ? assignRange[1].format('YYYY-MM-DD') : null;

  const submitAssign = async (vals) => {
    setAssignLoading(true);
    try {
      await assignMember({
        staffId: assignTarget.staffId,
        projectId: vals.projectId,
        plannedHours: vals.plannedHours,
        startDate: vals.dateRange[0].format('YYYY-MM-DD'),
        endDate: vals.dateRange[1].format('YYYY-MM-DD'),
        syncToAzure: !!vals.syncToAzure,
      });
      message.success(`Đã gán ${assignTarget.fullName} vào dự án.`);
      setAssignOpen(false);
      fetchMembers();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Gán thất bại.');
    } finally {
      setAssignLoading(false);
    }
  };

  // ── Xem & gỡ phân công ─────────────────────────────────────────────
  const openDetail = async (member) => {
    setDetailTarget(member);
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const res = await getMemberAssignments(member.staffId);
      setDetailRows(Array.isArray(res) ? res : []);
    } catch {
      message.error('Không tải được phân công.');
    } finally {
      setDetailLoading(false);
    }
  };

  const doRemove = async (assignmentId) => {
    try {
      await removeAssignment(assignmentId);
      message.success('Đã gỡ phân công.');
      const res = await getMemberAssignments(detailTarget.staffId);
      setDetailRows(Array.isArray(res) ? res : []);
      fetchMembers();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Gỡ thất bại.');
    }
  };

  const selectedProject = projects.find((p) => p.projectId === selectedProjectId);
  const overCount = members.filter((m) => m.totalAllocationPercent > 100).length;

  const columns = [
    { title: 'Họ và tên', dataIndex: 'fullName', key: 'fullName', render: (v) => <Text strong>{v}</Text> },
    { title: 'Vị trí', dataIndex: 'jobPositionName', key: 'jobPositionName', render: (v) => v || '—' },
    { title: 'Cấp bậc', dataIndex: 'jobLevelName', key: 'jobLevelName', render: (v) => v || '—' },
    {
      title: '% Phân bổ', dataIndex: 'totalAllocationPercent', key: 'alloc', width: 150, align: 'center',
      render: (v) => <Progress percent={v} size="small" status={v > 100 ? 'exception' : 'normal'} />
    },
    {
      title: 'Dự án tham gia', dataIndex: 'projectNames', key: 'projectNames',
      render: (arr) => Array.isArray(arr) && arr.length
        ? arr.map((p) => <Tag key={p} color="blue">{p}</Tag>)
        : <Text type="secondary">Chưa có</Text>
    },
    {
      title: 'Hành động', key: 'action', width: 200, fixed: 'right', align: 'center',
      render: (_, r) => (
        <Space size="small">
          <Button size="small" icon={<UsergroupAddOutlined />} onClick={() => openAssign(r)}>Gán dự án</Button>
          <Tooltip title="Xem phân công"><Button size="small" type="text" icon={<ProfileOutlined />} onClick={() => openDetail(r)} /></Tooltip>
        </Space>
      )
    }
  ];

  const detailColumns = [
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName' },
    { title: '% Phân bổ', dataIndex: 'allocationPercent', key: 'allocationPercent', width: 100, align: 'center', render: (v) => <Tag color="blue">{v}%</Tag> },
    { title: 'Bắt đầu', dataIndex: 'startDate', key: 'startDate', width: 110, align: 'center', render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    { title: 'Kết thúc', dataIndex: 'endDate', key: 'endDate', width: 110, align: 'center', render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 130, align: 'center', render: (s) => { const c = ASSIGNMENT_STATUS[norm(s)]; return <Tag color={c?.color ?? 'default'}>{c?.label ?? s}</Tag>; } },
    {
      title: '', key: 'act', width: 60, align: 'center',
      render: (_, r) => r.status !== 'Cancelled' ? (
        <Popconfirm title="Gỡ phân công này?" onConfirm={() => doRemove(r.assignmentId)} okText="Gỡ" cancelText="Hủy">
          <Button type="text" size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      ) : null
    }
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}><TeamOutlined style={{ marginRight: 8, color: '#52c41a' }} />Team của tôi</Title>
        <Text type="secondary">Theo dõi thành viên và gán vào dự án. Gán xong hệ thống tự kiểm tra quá tải (over‑allocation).</Text>
      </div>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}><Card size="small"><Statistic title="Tổng thành viên" value={members.length} prefix={<UserOutlined style={{ color: '#722ed1' }} />} /></Card></Col>
        <Col xs={24} sm={8}><Card size="small"><Statistic title="Đang quá tải" value={overCount} valueStyle={{ color: overCount > 0 ? '#ff4d4f' : undefined }} prefix={<WarningOutlined style={{ color: overCount > 0 ? '#ff4d4f' : '#52c41a' }} />} /></Card></Col>
        <Col xs={24} sm={8}><Card size="small"><Statistic title="Dự án khả dụng" value={projects.length} /></Card></Col>
      </Row>

      <Card size="small" extra={<Button icon={<ReloadOutlined />} onClick={fetchMembers} loading={loading}>Làm mới</Button>}
        title={<span><TeamOutlined style={{ marginRight: 8 }} />Danh sách thành viên</span>}>
        <Table rowKey="staffId" columns={columns} dataSource={members} loading={loading} size="small" scroll={{ x: 900 }} />
      </Card>

      {/* Modal gán dự án */}
      <Modal
        open={assignOpen}
        title={`Gán "${assignTarget?.fullName ?? ''}" vào dự án`}
        onCancel={() => setAssignOpen(false)}
        onOk={() => assignForm.submit()}
        confirmLoading={assignLoading}
      >
        <Form form={assignForm} layout="vertical" onFinish={submitAssign} style={{ marginTop: 12 }}>
          <Form.Item name="projectId" label="Dự án" rules={[{ required: true, message: 'Chọn dự án' }]}>
            <Select
              placeholder="Chọn dự án"
              onChange={setSelectedProjectId}
              options={projects.map((p) => ({ value: p.projectId, label: p.azureLinked ? `${p.projectName} · Azure` : p.projectName }))}
            />
          </Form.Item>
          {/* Ngày đứng TRƯỚC số giờ: số giờ chỉ quy đổi ra %effort được khi đã biết
              khoảng thời gian, nên hỏi ngày trước thì ô bên dưới hiện số ngay. */}
          <Form.Item name="dateRange" label="Thời gian tham gia" rules={[{ required: true, message: 'Chọn khoảng thời gian' }]}>
            <RangePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
          </Form.Item>
          <Form.Item
            name="plannedHours" label="Số giờ kế hoạch"
            tooltip="Tỉ lệ phân bổ (%) do hệ thống tính từ số giờ này chia cho số ngày công trong khoảng đã chọn — không nhập tay."
            rules={[{ required: true, message: 'Nhập số giờ kế hoạch' }]}
          >
            <PlannedHoursField from={assignFrom} to={assignTo} />
          </Form.Item>
          <Form.Item name="syncToAzure" valuePropName="checked">
            <Checkbox disabled={!selectedProject?.azureLinked}>
              Ghi nhận phân công lên Azure DevOps {selectedProject && !selectedProject.azureLinked ? '(dự án chưa liên kết Azure)' : ''}
            </Checkbox>
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal xem phân công của thành viên */}
      <Modal
        open={detailOpen}
        title={`Phân công của ${detailTarget?.fullName ?? ''}`}
        onCancel={() => setDetailOpen(false)}
        footer={null}
        width={720}
      >
        <Table rowKey="assignmentId" columns={detailColumns} dataSource={detailRows} loading={detailLoading} size="small" pagination={false} />
      </Modal>
    </div>
  );
}
