import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card, Select, Button, Table, Tag, Space, Modal, Form, Input, DatePicker,
  Row, Col, Alert, message, Typography, Tooltip, Drawer, List,
} from 'antd';
import {
  PlusOutlined, ReloadOutlined, EditOutlined, FlagOutlined, ProfileOutlined,
  UsergroupAddOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import {
  listMilestones, createMilestone, updateMilestone,
  listScopeItems, createScopeItem, updateScopeItem,
  MILESTONE_STATUS_CONFIG, MILESTONE_SELECTABLE_STATUSES,
} from '../services/planningService';
import { getTasks } from '../../projectManager/services/pmService';
import { TASK_STATUS } from '../../../utils/enums';

const { Text } = Typography;
const { TextArea } = Input;
const API_DATE = 'YYYY-MM-DD';

// Vòng đời milestone rút gọn còn 3 trạng thái (Chuẩn bị / Đang triển khai / Hoàn
// thành). Chỉ những trạng thái này mới được chọn khi tạo/sửa.
const MILESTONE_STATUS_OPTIONS = MILESTONE_SELECTABLE_STATUSES
  .map((value) => ({ value, label: MILESTONE_STATUS_CONFIG[value]?.label ?? value }));

// SCR-29 (UC-21 Milestone, UC-22 Scope) — Planning List: 2 bảng trên 1 màn.
// Dùng chung cho PM (CRUD dự án mình) và Director (read-only mọi dự án).
// props:
//   role          — 'PROJECT_MANAGER' | 'DIRECTOR' (màu header)
//   description   — mô tả dưới header
//   readOnly      — Director: true (ẩn nút Thêm/Sửa)
//   fetchProjects — async () => list dự án cho ô chọn (PM: của mình; Director: tất cả)
export default function ProjectPlanningPage({ role, description, readOnly = false, fetchProjects }) {
  const navigate = useNavigate();
  // Chỉ PM (không phải Director read-only) mới lập được yêu cầu nguồn lực.
  const canAllocate = !readOnly && role === 'PROJECT_MANAGER';

  const [projects, setProjects]   = useState([]);
  const [projectId, setProjectId] = useState(null);
  const [milestones, setMilestones] = useState([]);
  const [scopeItems, setScopeItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [taskDrawer, setTaskDrawer] = useState(false);
  const [drawerMs, setDrawerMs] = useState(null);
  const [drawerTasks, setDrawerTasks] = useState([]);
  const [drawerLoading, setDrawerLoading] = useState(false);

  // milestone modal
  const [msOpen, setMsOpen] = useState(false);
  const [msLoading, setMsLoading] = useState(false);
  const [msEdit, setMsEdit] = useState(null);
  const [msForm] = Form.useForm();

  // scope modal
  const [scOpen, setScOpen] = useState(false);
  const [scLoading, setScLoading] = useState(false);
  const [scEdit, setScEdit] = useState(null);
  const [scForm] = Form.useForm();

  // ── tải danh sách dự án ────────────────────────────────────────────
  useEffect(() => {
    let mounted = true;
    fetchProjects()
      .then((res) => {
        if (!mounted) return;
        const list = Array.isArray(res) ? res : (res?.content ?? []);
        setProjects(list);
        if (list.length && projectId == null) setProjectId(list[0].projectId ?? list[0].id);
      })
      .catch(() => {});
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── tải planning theo dự án ────────────────────────────────────────
  const fetchPlanning = useCallback(() => {
    if (projectId == null) return;
    setLoading(true);
    Promise.allSettled([listMilestones(projectId), listScopeItems(projectId)])
      .then(([ms, sc]) => {
        setMilestones(ms.status === 'fulfilled' && Array.isArray(ms.value) ? ms.value : []);
        setScopeItems(sc.status === 'fulfilled' && Array.isArray(sc.value) ? sc.value : []);
      })
      .finally(() => setLoading(false));
  }, [projectId]);

  useEffect(() => { fetchPlanning(); }, [fetchPlanning]);

  // ── milestone create/update ────────────────────────────────────────
  const openMsCreate = () => {
    setMsEdit(null);
    msForm.resetFields();
    setMsOpen(true);
  };
  const openMsEdit = (record) => {
    setMsEdit(record);
    msForm.setFieldsValue({
      name: record.name,
      dateRange: (record.startDate && record.endDate)
        ? [dayjs(record.startDate, API_DATE), dayjs(record.endDate, API_DATE)]
        : null,
      description: record.description,
      status: record.status,
    });
    setMsOpen(true);
  };
  const submitMs = async (vals) => {
    setMsLoading(true);
    try {
      const payload = {
        name: vals.name,
        startDate: vals.dateRange && vals.dateRange[0] ? vals.dateRange[0].format(API_DATE) : null,
        endDate: vals.dateRange && vals.dateRange[1] ? vals.dateRange[1].format(API_DATE) : null,
        description: vals.description,
      };
      if (msEdit) {
        await updateMilestone(msEdit.milestoneId, { ...payload, status: vals.status });
        message.success('Đã cập nhật milestone.');
      } else {
        await createMilestone({ projectId, ...payload });
        message.success('Đã tạo milestone.');
      }
      setMsOpen(false);
      fetchPlanning();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lưu milestone thất bại.');
    } finally {
      setMsLoading(false);
    }
  };

  // ── scope create/update ────────────────────────────────────────────
  const openScCreate = () => {
    setScEdit(null);
    scForm.resetFields();
    scForm.setFieldsValue({ inScope: true });
    setScOpen(true);
  };
  const openScEdit = (record) => {
    setScEdit(record);
    scForm.setFieldsValue({
      description: record.description,
      inScope: record.inScope,
      notes: record.notes,
    });
    setScOpen(true);
  };
  const submitSc = async (vals) => {
    setScLoading(true);
    try {
      if (scEdit) {
        await updateScopeItem(scEdit.scopeId, vals);
        message.success('Đã cập nhật scope item.');
      } else {
        await createScopeItem({ projectId, ...vals });
        message.success('Đã tạo scope item.');
      }
      setScOpen(false);
      fetchPlanning();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lưu scope item thất bại.');
    } finally {
      setScLoading(false);
    }
  };

  // ── columns ────────────────────────────────────────────────────────
  const openMilestoneTasks = (record) => {
    setDrawerMs(record);
    setTaskDrawer(true);
    setDrawerLoading(true);
    getTasks(projectId, record.milestoneId)
      .then((res) => setDrawerTasks(Array.isArray(res) ? res : (res?.content ?? [])))
      .catch(() => setDrawerTasks([]))
      .finally(() => setDrawerLoading(false));
  };

  const milestoneColumns = [
    { title: 'Cột mốc', dataIndex: 'name', key: 'name', width: 200, ellipsis: true, render: (v) => <Text strong>{v}</Text> },
    {
      title: 'Thời gian', key: 'period', width: 210,
      render: (_, r) => (r.startDate && r.endDate
        ? `${dayjs(r.startDate, API_DATE).format('DD/MM/YYYY')} → ${dayjs(r.endDate, API_DATE).format('DD/MM/YYYY')}`
        : '—'),
    },
    { title: 'Mô tả', dataIndex: 'description', key: 'description', ellipsis: true, render: (v) => v || '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 120,
      render: (s) => {
        const cfg = MILESTONE_STATUS_CONFIG[s] ?? { color: 'default', label: s };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      },
    },
    {
      title: '', key: 'viewTasks', width: 92,
      render: (_, r) => (
        <Button type="link" size="small" icon={<ProfileOutlined />} onClick={() => openMilestoneTasks(r)}>Công việc</Button>
      ),
    },
    // PM: lập nhanh yêu cầu nguồn lực cho dự án này ngay từ milestone. Form nhận
    // sẵn projectId qua router state (trang planning luôn gắn với 1 dự án).
    ...(canAllocate ? [{
      title: '', key: 'allocReq', width: 168,
      render: () => (
        <Tooltip title="Lập yêu cầu nguồn lực cho dự án này">
          <Button
            type="link" size="small" icon={<UsergroupAddOutlined />}
            onClick={() => navigate('/pm/allocation-requests/new', { state: { projectId } })}
          >
            Yêu cầu nguồn lực
          </Button>
        </Tooltip>
      ),
    }] : []),
    ...(readOnly ? [] : [{
      title: '', key: 'action', width: 60,
      render: (_, r) => (
        <Tooltip title="Sửa milestone">
          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openMsEdit(r)} />
        </Tooltip>
      ),
    }]),
  ];

  const scopeColumns = [
    { title: 'Mô tả', dataIndex: 'description', key: 'description', render: (v) => <Text strong>{v}</Text> },
    {
      title: 'Trong / ngoài phạm vi', dataIndex: 'inScope', key: 'inScope', width: 150,
      render: (v) => v
        ? <Tag color="green">Trong phạm vi</Tag>
        : <Tag color="volcano">Ngoài phạm vi</Tag>,
    },
    { title: 'Ghi chú', dataIndex: 'notes', key: 'notes', render: (v) => v || '—' },
    ...(readOnly ? [] : [{
      title: '', key: 'action', width: 60,
      render: (_, r) => (
        <Tooltip title="Sửa scope item">
          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openScEdit(r)} />
        </Tooltip>
      ),
    }]),
  ];

  // Dự án đang chọn — dùng để giới hạn ngày milestone không vượt lịch dự án.
  const selectedProject = projects.find((p) => (p.projectId ?? p.id) === projectId) || null;
  const projStart = selectedProject?.startDate ? dayjs(selectedProject.startDate, API_DATE) : null;
  const projEnd = selectedProject?.endDate ? dayjs(selectedProject.endDate, API_DATE) : null;

  // UC-21: không cho chọn ngày quá khứ, và milestone phải nằm trong lịch dự án —
  // chặn ngay trên lịch chọn ngày (BE cũng kiểm tra lại khi lưu).
  const msDisabledDate = (current) => {
    if (!current) return false;
    if (current.isBefore(dayjs().startOf('day'), 'day')) return true;
    if (projStart && current.isBefore(projStart, 'day')) return true;
    if (projEnd && current.isAfter(projEnd, 'day')) return true;
    return false;
  };
  const projRangeHint = (projStart || projEnd)
    ? `Milestone phải nằm trong lịch dự án: ${projStart ? projStart.format('DD/MM/YYYY') : '—'} → ${projEnd ? projEnd.format('DD/MM/YYYY') : '—'}, và không được ở quá khứ.`
    : 'Không được chọn ngày trong quá khứ.';

  return (
    <div>
      <DashboardHeader role={role} description={description} />

      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Text type="secondary">Dự án:</Text>
          <Select
            style={{ width: 280 }} placeholder="Chọn dự án"
            value={projectId} onChange={setProjectId}
            options={projects.map((p) => ({ value: p.projectId ?? p.id, label: p.projectName ?? p.name }))}
          />
          <Button icon={<ReloadOutlined />} onClick={fetchPlanning} loading={loading}>Làm mới</Button>
        </Space>
      </Card>

      {readOnly && (
        <Alert
          type="info" showIcon style={{ marginBottom: 12 }}
          message="Chế độ chỉ xem — Director theo dõi planning của mọi dự án, không chỉnh sửa."
        />
      )}

      {/* Milestone và Scope xếp DỌC, mỗi bảng chiếm trọn chiều ngang để các cột
          (Cột mốc · Thời gian · Mô tả · Trạng thái · thao tác) nằm gọn trên một
          hàng, không bị bó hẹp gây xuống dòng như layout 2 cột cũ. */}
      <Row gutter={[16, 16]}>
        {/* Milestones (UC-21) */}
        <Col xs={24}>
          <Card
            size="small"
            title={<Space><FlagOutlined />Cột mốc</Space>}
            extra={!readOnly && (
              <Button type="primary" size="small" icon={<PlusOutlined />} onClick={openMsCreate} disabled={projectId == null}>
                Thêm milestone
              </Button>
            )}
          >
            <Table
              rowKey="milestoneId" columns={milestoneColumns} dataSource={milestones}
              size="small" loading={loading} pagination={{ pageSize: 8 }}
              scroll={{ x: 900 }}
              locale={{ emptyText: 'Chưa có milestone nào' }}
            />
          </Card>
        </Col>

        {/* Scope (UC-22) */}
        <Col xs={24}>
          <Card
            size="small"
            title={<Space><ProfileOutlined />Phạm vi</Space>}
            extra={!readOnly && (
              <Button type="primary" size="small" icon={<PlusOutlined />} onClick={openScCreate} disabled={projectId == null}>
                Thêm scope
              </Button>
            )}
          >
            <Table
              rowKey="scopeId" columns={scopeColumns} dataSource={scopeItems}
              size="small" loading={loading} pagination={{ pageSize: 8 }}
              scroll={{ x: 720 }}
              locale={{ emptyText: 'Chưa có scope item nào' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Milestone modal (UC-21) */}
      <Modal
        open={msOpen}
        title={msEdit ? 'Cập nhật milestone' : 'Thêm milestone'}
        onCancel={() => setMsOpen(false)}
        onOk={() => msForm.submit()}
        confirmLoading={msLoading}
        okText={msEdit ? 'Lưu thay đổi' : 'Tạo milestone'}
        cancelText="Hủy"
        destroyOnClose
      >
        <Form form={msForm} layout="vertical" onFinish={submitMs} style={{ marginTop: 12 }}>
          <Form.Item name="name" label="Tên milestone" rules={[{ required: true, whitespace: true, message: 'Nhập tên milestone' }, { max: 150 }]}>
            <Input placeholder="VD: UAT Sign-off" />
          </Form.Item>
          <Form.Item
            name="dateRange" label="Thời gian (Từ - Đến)"
            extra={projRangeHint}
            rules={[{ required: true, message: 'Chọn khoảng thời gian bắt đầu - kết thúc' }]}
          >
            <DatePicker.RangePicker format="DD/MM/YYYY" style={{ width: '100%' }} disabledDate={msDisabledDate} />
          </Form.Item>
          <Form.Item name="description" label="Mô tả" rules={[{ max: 500 }]}>
            <TextArea rows={3} placeholder="Mô tả milestone (tuỳ chọn)" />
          </Form.Item>
          {msEdit && (
            <Form.Item name="status" label="Trạng thái" extra="Vòng đời milestone: Chuẩn bị → Đang triển khai → Hoàn thành.">
              <Select
                options={
                  // Dữ liệu cũ có thể mang trạng thái ngoài 3 giá trị chuẩn (DELAYED/
                  // CANCELLED) — thêm tạm vào để Select hiển thị đúng, không dùng cho
                  // milestone mới.
                  msEdit && !MILESTONE_SELECTABLE_STATUSES.includes(msEdit.status)
                    ? [...MILESTONE_STATUS_OPTIONS, {
                        value: msEdit.status,
                        label: MILESTONE_STATUS_CONFIG[msEdit.status]?.label ?? msEdit.status,
                      }]
                    : MILESTONE_STATUS_OPTIONS
                }
              />
            </Form.Item>
          )}
        </Form>
      </Modal>

      {/* Scope modal (UC-22) */}
      <Modal
        open={scOpen}
        title={scEdit ? 'Cập nhật scope item' : 'Thêm scope item'}
        onCancel={() => setScOpen(false)}
        onOk={() => scForm.submit()}
        confirmLoading={scLoading}
        okText={scEdit ? 'Lưu thay đổi' : 'Tạo scope item'}
        cancelText="Hủy"
        destroyOnClose
      >
        <Form form={scForm} layout="vertical" onFinish={submitSc} style={{ marginTop: 12 }}>
          <Form.Item name="description" label="Mô tả" rules={[{ required: true, whitespace: true, message: 'Nhập mô tả scope' }, { max: 500 }]}>
            <TextArea rows={3} placeholder="VD: Cổng thanh toán tích hợp VNPay" />
          </Form.Item>
          <Form.Item name="inScope" label="Trong / ngoài phạm vi" rules={[{ required: true, message: 'Chọn In hoặc Out of Scope' }]}>
            <Select
              options={[
                { value: true, label: 'In-Scope (trong phạm vi)' },
                { value: false, label: 'Out-of-Scope (ngoài phạm vi)' },
              ]}
            />
          </Form.Item>
          <Form.Item name="notes" label="Ghi chú" rules={[{ max: 500 }]}>
            <TextArea rows={2} placeholder="Ghi chú (tuỳ chọn)" />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        open={taskDrawer}
        onClose={() => setTaskDrawer(false)}
        width={430}
        title={drawerMs ? `Task trong milestone: ${drawerMs.name}` : 'Task'}
      >
        <List
          loading={drawerLoading}
          dataSource={drawerTasks}
          locale={{ emptyText: 'Milestone này chưa có task nào' }}
          renderItem={(t) => {
            const cfg = (TASK_STATUS && TASK_STATUS[t.status]) || { color: 'default', label: t.status };
            return (
              <List.Item>
                <List.Item.Meta
                  title={<Text strong>{t.title}</Text>}
                  description={
                    <Space size={6} wrap>
                      <Tag color={cfg.color}>{cfg.label}</Tag>
                      <Text type="secondary">{t.assignedStaffName ? `Giao: ${t.assignedStaffName}` : 'Chưa giao'}</Text>
                    </Space>
                  }
                />
              </List.Item>
            );
          }}
        />
      </Drawer>
    </div>
  );
}
