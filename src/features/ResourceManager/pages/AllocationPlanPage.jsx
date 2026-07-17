import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Table, Tag, Button, Modal, Form, Input, Select, Space, Alert,
  Spin, message, Typography, Badge, Segmented,
  DatePicker, InputNumber, Tooltip, Popconfirm, Row, Col, Card, Progress,
} from 'antd';
import {
  ScheduleOutlined, PlusOutlined, EditOutlined, DeleteOutlined,
  ReloadOutlined, UnorderedListOutlined, BarChartOutlined,
  SwapOutlined, WarningOutlined, FilterOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getAllocations, createAllocation, updateAllocation, deleteAllocation,
  getAllocationTimeline, getProjects, getResources,
} from '../services/rmService';
import { substituteAssignment } from '../services/conflictService';

const { Title, Text } = Typography;
const { Option }      = Select;
const { RangePicker } = DatePicker;

// ── Status/Color config ───────────────────────────────────────────────
const UTIL_COLOR = (p) => {
  if (p > 100) return '#ff4d4f';
  if (p > 80)  return '#fa8c16';
  return '#52c41a';
};

const PROJECT_COLORS = [
  '#1677ff','#722ed1','#eb2f96','#fa541c','#13c2c2',
  '#52c41a','#faad14','#f5222d','#2f54eb','#08979c',
];

// ── Gantt helpers ──────────────────────────────────────────────────────
function GanttBar({ bar, rangeStart, totalDays, onClick }) {
  const DAY_WIDTH   = 28;   // px per day in Gantt
  const ROW_HEIGHT  = 42;
  const start  = Math.max(dayjs(bar.startDate).diff(rangeStart, 'day'), 0);
  const end    = Math.min(dayjs(bar.endDate).diff(rangeStart, 'day') + 1, totalDays);
  const width  = Math.max((end - start) * DAY_WIDTH, 4);
  const left   = start * DAY_WIDTH;
  const color  = PROJECT_COLORS[bar._colorIdx % PROJECT_COLORS.length];

  return (
    <Tooltip title={`${bar.projectName} · ${bar.allocationPercent}% · ${bar.startDate}→${bar.endDate}`}>
      <div
        onClick={() => onClick(bar)}
        style={{
          position:     'absolute',
          left,
          width,
          height:       ROW_HEIGHT - 10,
          top:          5,
          background:   color,
          borderRadius: 4,
          cursor:       'pointer',
          display:      'flex',
          alignItems:   'center',
          paddingLeft:  6,
          overflow:     'hidden',
          boxShadow:    '0 1px 4px rgba(0,0,0,.18)',
        }}
      >
        <span style={{ color: '#fff', fontSize: 11, whiteSpace: 'nowrap', fontWeight: 500 }}>
          {bar.projectName} ({bar.allocationPercent}%)
        </span>
      </div>
    </Tooltip>
  );
}

function GanttView({ timelineData, rangeStart, rangeEnd }) {
  const DAY_WIDTH   = 28;
  const ROW_HEIGHT  = 42;
  const totalDays   = rangeEnd.diff(rangeStart, 'day') + 1;
  const totalWidth  = totalDays * DAY_WIDTH;

  // Build staff rows, assign color index per project
  const projectColorMap = {};
  let colorIdx = 0;
  const rows = useMemo(() => {
    if (!Array.isArray(timelineData)) return [];
    return timelineData.map((staff) => ({
      ...staff,
      bars: (staff.assignments ?? []).map((a) => {
        if (!projectColorMap[a.projectId]) {
          projectColorMap[a.projectId] = colorIdx++;
        }
        return { ...a, _colorIdx: projectColorMap[a.projectId] };
      }),
    }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timelineData]);

  // Month header ticks
  const months = [];
  let cur = rangeStart.startOf('month');
  while (cur.isBefore(rangeEnd)) {
    const dayOffset = Math.max(cur.diff(rangeStart, 'day'), 0);
    months.push({ label: cur.format('MMM YYYY'), left: dayOffset * DAY_WIDTH });
    cur = cur.add(1, 'month');
  }

  // Today marker
  const todayOffset = dayjs().diff(rangeStart, 'day');

  return (
    <div style={{ overflowX: 'auto', border: '1px solid #f0f0f0', borderRadius: 6 }}>
      <div style={{ display: 'flex', minWidth: totalWidth + 200 }}>
        {/* Staff name column */}
        <div style={{ width: 200, flexShrink: 0, borderRight: '1px solid #f0f0f0' }}>
          <div style={{ height: 36, background: '#fafafa', borderBottom: '1px solid #f0f0f0',
                        display: 'flex', alignItems: 'center', paddingLeft: 12,
                        fontWeight: 600, fontSize: 12, color: '#666' }}>
            Nhân viên
          </div>
          {rows.map((staff) => (
            <div key={staff.staffId}
              style={{ height: ROW_HEIGHT, borderBottom: '1px solid #f5f5f5',
                       display: 'flex', alignItems: 'center', paddingLeft: 12 }}>
              <div>
                <div style={{ fontWeight: 500, fontSize: 13 }}>{staff.staffName}</div>
                <Progress
                  percent={staff.totalUtilization ?? 0}
                  size="small"
                  strokeColor={UTIL_COLOR(staff.totalUtilization ?? 0)}
                  showInfo={false}
                  style={{ width: 120, margin: 0 }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Gantt grid */}
        <div style={{ position: 'relative', width: totalWidth, flexShrink: 0 }}>
          {/* Month headers */}
          <div style={{ position: 'relative', height: 36, background: '#fafafa',
                        borderBottom: '1px solid #f0f0f0' }}>
            {months.map((m) => (
              <div key={m.label} style={{ position: 'absolute', left: m.left + 4,
                top: 0, height: 36, display: 'flex', alignItems: 'center',
                fontSize: 12, fontWeight: 600, color: '#555', whiteSpace: 'nowrap' }}>
                {m.label}
              </div>
            ))}
            {/* Today line header */}
            {todayOffset >= 0 && todayOffset <= totalDays && (
              <div style={{ position: 'absolute', left: todayOffset * DAY_WIDTH,
                top: 0, bottom: 0, width: 2, background: '#ff4d4f', zIndex: 2 }} />
            )}
          </div>

          {/* Staff rows */}
          {rows.map((staff) => (
            <div key={staff.staffId}
              style={{ position: 'relative', height: ROW_HEIGHT,
                       borderBottom: '1px solid #f5f5f5',
                       background: staff.totalUtilization > 100 ? '#fff2f0' : 'transparent' }}>
              {/* Grid lines */}
              {months.map((m) => (
                <div key={m.label} style={{ position: 'absolute', left: m.left,
                  top: 0, bottom: 0, width: 1, background: '#f0f0f0' }} />
              ))}
              {/* Today line */}
              {todayOffset >= 0 && todayOffset <= totalDays && (
                <div style={{ position: 'absolute', left: todayOffset * DAY_WIDTH,
                  top: 0, bottom: 0, width: 2, background: '#ffccc7', zIndex: 1 }} />
              )}
              {/* Bars */}
              {staff.bars.map((bar) => (
                <GanttBar key={bar.assignmentId} bar={bar}
                  rangeStart={rangeStart} totalDays={totalDays}
                  onClick={() => {}} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════
export default function AllocationPlanPage() {
  const [viewMode, setViewMode] = useState('list');

  // ── list state
  const [allocations, setAllocations] = useState([]);
  const [total,       setTotal]       = useState(0);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState(null);
  const [listFilters, setListFilters] = useState({ page: 1, size: 15 });
  const [filterForm]  = Form.useForm();

  // ── swap (substitute staff) modal ────────────────────────────────
  const [swapOpen,   setSwapOpen]   = useState(false);
  const [swapLoad,   setSwapLoad]   = useState(false);
  const [swapTarget, setSwapTarget] = useState(null);
  const [swapForm]                  = Form.useForm();

  // ── gantt state
  const [timelineData,  setTimelineData]  = useState([]);
  const [ganttLoading,  setGanttLoading]  = useState(false);
  const [ganttRange,    setGanttRange]    = useState([
    dayjs().startOf('month'),
    dayjs().add(3, 'month').endOf('month'),
  ]);

  // ── meta
  const [projects,  setProjects]  = useState([]);
  const [staff,     setStaff]     = useState([]);

  // ── create/edit modal
  const [formOpen,    setFormOpen]    = useState(false);
  const [formLoad,    setFormLoad]    = useState(false);
  const [editTarget,  setEditTarget]  = useState(null);
  const [allocForm]                   = Form.useForm();

  // ── fetch list ─────────────────────────────────────────────────────
  const fetchList = useCallback(async (params = listFilters) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAllocations(params);
      const list  = Array.isArray(res) ? res : (res?.content ?? []);
      setAllocations(list);
      setTotal(res?.totalElements ?? list.length);
    } catch {
      setError('Không thể tải danh sách phân bổ. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, [listFilters]);

  // ── fetch gantt ────────────────────────────────────────────────────
  const fetchGantt = useCallback(async (range = ganttRange) => {
    setGanttLoading(true);
    try {
      const data = await getAllocationTimeline({
        startDate: range[0].format('YYYY-MM-DD'),
        endDate:   range[1].format('YYYY-MM-DD'),
      });
      setTimelineData(Array.isArray(data) ? data : []);
    } catch {
      message.error('Không thể tải dữ liệu timeline.');
    } finally {
      setGanttLoading(false);
    }
  }, [ganttRange]);

  // ── meta + initial load ────────────────────────────────────────────
  useEffect(() => {
    let isMounted = true;

    Promise.resolve().then(() => {
      if (isMounted) {
        fetchList();
        fetchGantt();
      }
    });

    Promise.all([getProjects(), getResources()])
      .then(([p, r]) => {
        if (isMounted) {
          setProjects(Array.isArray(p) ? p : (p?.content ?? []));
          setStaff(Array.isArray(r) ? r : (r?.content ?? []));
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [fetchList, fetchGantt]);

  // ── open create ────────────────────────────────────────────────────
  const openCreate = () => {
    setEditTarget(null);
    allocForm.resetFields();
    setFormOpen(true);
  };

  // ── open edit ──────────────────────────────────────────────────────
  const openEdit = (record) => {
    setEditTarget(record);
    allocForm.setFieldsValue({
      staffId:           record.staffId,
      projectId:         record.projectId,
      dateRange:         [dayjs(record.startDate), dayjs(record.endDate)],
      allocationPercent: record.allocationPercent,
      role:              record.role ?? '',
    });
    setFormOpen(true);
  };

  // ── submit form ────────────────────────────────────────────────────
  const submitForm = async (vals) => {
    setFormLoad(true);
    try {
      const payload = {
        staffId:           vals.staffId,
        projectId:         vals.projectId,
        startDate:         vals.dateRange[0].format('YYYY-MM-DD'),
        endDate:           vals.dateRange[1].format('YYYY-MM-DD'),
        allocationPercent: vals.allocationPercent,
        role:              vals.role,
      };
      if (editTarget) {
        await updateAllocation(editTarget.assignmentId ?? editTarget.id, payload);
        message.success('Đã cập nhật phân bổ.');
      } else {
        await createAllocation(payload);
        message.success('Đã tạo phân bổ mới.');
      }
      setFormOpen(false);
      allocForm.resetFields();
      fetchList();
      fetchGantt();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi lưu phân bổ.');
    } finally {
      setFormLoad(false);
    }
  };

  // ── swap staff (thay thế nhân sự trên 1 assignment) ──────────────────
  const openSwap = (record) => {
    setSwapTarget(record);
    swapForm.resetFields();
    setSwapOpen(true);
  };

  const submitSwap = async (vals) => {
    setSwapLoad(true);
    try {
      await substituteAssignment(swapTarget.assignmentId ?? swapTarget.id, {
        newStaffId: vals.newStaffId,
        reason:     vals.reason,
      });
      message.success('Đã thay thế nhân sự trên phân bổ (Swap).');
      setSwapOpen(false);
      swapForm.resetFields();
      fetchList();
      fetchGantt();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi swap nhân sự.');
    } finally {
      setSwapLoad(false);
    }
  };

  // ── filter theo Project / Staff ───────────────────────────────────────
  const applyFilters = (vals) => {
    const nf = { ...listFilters, page: 1, ...vals };
    setListFilters(nf);
    fetchList(nf);
  };

  const resetFilters = () => {
    filterForm.resetFields();
    const nf = { page: 1, size: 15 };
    setListFilters(nf);
    fetchList(nf);
  };

  // ── delete ─────────────────────────────────────────────────────────
  const handleDelete = async (record) => {
    try {
      await deleteAllocation(record.assignmentId ?? record.id);
      message.success('Đã xóa phân bổ.');
      fetchList();
      fetchGantt();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lỗi khi xóa.');
    }
  };

  // ── columns ────────────────────────────────────────────────────────
  const columns = [
    { title: 'Project',   dataIndex: 'projectName', key: 'projectName', width: 180,
      render: (v) => <Tag color="blue">{v}</Tag> },
    { title: 'Staff', dataIndex: 'staffName',  key: 'staffName',  width: 160 },
    { title: 'Role',      dataIndex: 'role',        key: 'role',        width: 130 },
    {
      title: 'Thời gian', key: 'dates', width: 210,
      render: (_, r) => (
        <Text style={{ fontSize: 12 }}>
          {r.startDate} → {r.endDate}
        </Text>
      ),
    },
    {
      title: 'New Allocation', dataIndex: 'allocationPercent', key: 'allocationPercent', width: 130,
      render: (v) => (
        <Progress
          percent={v}
          size="small"
          strokeColor={UTIL_COLOR(v)}
          format={(p) => `${p}%`}
        />
      ),
    },
    {
      title: 'Capacity', key: 'capacity', width: 100,
      render: (_, r) => {
        const remain = Math.max(0, 100 - (r.allocationPercent ?? 0));
        return remain === 0
          ? <Tag color="red">Full</Tag>
          : <span>{remain}% free</span>;
      },
    },
    {
      title: 'Conflict', key: 'conflict', width: 130,
      render: (_, r) => (
        (r.allocationPercent ?? 0) > 100
          ? <Tag icon={<WarningOutlined />} color="red">Overallocated</Tag>
          : <Tag color="green">OK</Tag>
      ),
    },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 120,
      render: (s) => {
        const map = { ACTIVE: ['processing','Đang chạy'], UPCOMING: ['warning','Sắp tới'],
                      ENDED:  ['default','Đã kết thúc'] };
        const cfg = map[s] ?? ['default', s];
        return <Badge status={cfg[0]} text={cfg[1]} />;
      },
    },
    {
      title: 'Hành động', key: 'action', width: 130, fixed: 'right',
      render: (_, r) => (
        <Space>
          <Tooltip title="Assign / Điều chỉnh phân bổ">
            <Button type="text" icon={<EditOutlined />} size="small" onClick={() => openEdit(r)} />
          </Tooltip>
          <Tooltip title="Swap — thay thế nhân sự">
            <Button type="text" icon={<SwapOutlined />} size="small" onClick={() => openSwap(r)} />
          </Tooltip>
          <Popconfirm
            title="Remove phân bổ này?"
            description="Hành động không thể hoàn tác."
            onConfirm={() => handleDelete(r)}
            okText="Remove" cancelText="Hủy" okButtonProps={{ danger: true }}
          >
            <Tooltip title="Remove">
              <Button type="text" icon={<DeleteOutlined />} size="small" danger />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // ── render ─────────────────────────────────────────────────────────
  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>
          <ScheduleOutlined style={{ color: '#1677ff', marginRight: 8 }} />
          Allocation Plan
        </Title>
        <Space>
          <Segmented
            value={viewMode}
            onChange={setViewMode}
            options={[
              { value: 'list',  icon: <UnorderedListOutlined />, label: 'Danh sách' },
              { value: 'gantt', icon: <BarChartOutlined />,      label: 'Timeline' },
            ]}
          />
          <Button icon={<PlusOutlined />} type="primary" onClick={openCreate}>
            Assign nhân sự mới
          </Button>
        </Space>
      </div>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}

      {/* ── List View ── */}
      {viewMode === 'list' && (
        <>
          <Card size="small" style={{ marginBottom: 12 }} bodyStyle={{ padding: '10px 16px' }}>
            <Form form={filterForm} layout="inline" onFinish={applyFilters}>
              <Form.Item name="projectId" style={{ marginBottom: 0 }}>
                <Select placeholder="Project" allowClear showSearch style={{ width: 180 }} optionFilterProp="children">
                  {projects.map((p) => (
                    <Option key={p.id ?? p.projectId} value={p.id ?? p.projectId}>{p.name}</Option>
                  ))}
                </Select>
              </Form.Item>
              <Form.Item name="staffId" style={{ marginBottom: 0 }}>
                <Select placeholder="Staff" allowClear showSearch style={{ width: 180 }} optionFilterProp="children">
                  {staff.map((s) => (
                    <Option key={s.id ?? s.staffId} value={s.id ?? s.staffId}>{s.name}</Option>
                  ))}
                </Select>
              </Form.Item>
              <Form.Item name="status" style={{ marginBottom: 0 }}>
                <Select placeholder="Trạng thái" allowClear style={{ width: 140 }}>
                  <Option value="ACTIVE">Đang chạy</Option>
                  <Option value="UPCOMING">Sắp tới</Option>
                  <Option value="ENDED">Đã kết thúc</Option>
                </Select>
              </Form.Item>
              <Form.Item style={{ marginBottom: 0 }}>
                <Space>
                  <Button type="primary" htmlType="submit" icon={<FilterOutlined />}>Lọc</Button>
                  <Button onClick={resetFilters}>Reset</Button>
                </Space>
              </Form.Item>
            </Form>
          </Card>
          <Table
            rowKey={(r) => r.assignmentId ?? r.id}
            columns={columns}
            dataSource={allocations}
            loading={loading}
            scroll={{ x: 1050 }}
            pagination={{
              total,
              current:  listFilters.page,
              pageSize: listFilters.size,
              showSizeChanger: true,
              showTotal: (t) => `${t} phân bổ`,
              onChange: (page, size) => {
                const nf = { ...listFilters, page, size };
                setListFilters(nf);
                fetchList(nf);
              },
            }}
            size="small"
          />
        </>
      )}

      {/* ── Gantt View ── */}
      {viewMode === 'gantt' && (
        <>
          <Card size="small" style={{ marginBottom: 12 }} bodyStyle={{ padding: '10px 16px' }}>
            <Space>
              <Text strong style={{ marginRight: 8 }}>Khoảng thời gian:</Text>
              <RangePicker
                value={ganttRange}
                picker="month"
                onChange={(range) => {
                  if (!range) return;
                  const full = [range[0].startOf('month'), range[1].endOf('month')];
                  setGanttRange(full);
                  fetchGantt(full);
                }}
              />
              <Button icon={<ReloadOutlined />} onClick={() => fetchGantt(ganttRange)} loading={ganttLoading}>
                Làm mới
              </Button>
            </Space>
          </Card>

          {ganttLoading
            ? <Spin style={{ display: 'block', margin: '60px auto' }} />
            : timelineData.length === 0
              ? <Alert type="info" message="Không có dữ liệu timeline trong khoảng thời gian này." showIcon />
              : <GanttView timelineData={timelineData} rangeStart={ganttRange[0]} rangeEnd={ganttRange[1]} />
          }
        </>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        title={<Space>{editTarget ? <EditOutlined /> : <PlusOutlined />}
          {editTarget ? 'Save Plan — chỉnh sửa phân bổ' : 'Assign — tạo phân bổ mới'}</Space>}
        onCancel={() => { setFormOpen(false); allocForm.resetFields(); }}
        onOk={() => allocForm.submit()}
        confirmLoading={formLoad}
        okText={editTarget ? 'Save Plan' : 'Assign'}
        width={540}
      >
        <Form form={allocForm} layout="vertical" onFinish={submitForm} style={{ marginTop: 8 }}>
          <Form.Item name="staffId" label="Nhân viên"
            rules={[{ required: true, message: 'Chọn nhân viên' }]}>
            <Select showSearch placeholder="Chọn nhân viên..." optionFilterProp="children">
              {staff.map((s) => (
                <Option key={s.id ?? s.staffId} value={s.id ?? s.staffId}>{s.name}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="projectId" label="Project"
            rules={[{ required: true, message: 'Chọn project' }]}>
            <Select showSearch placeholder="Chọn project..." optionFilterProp="children">
              {projects.map((p) => (
                <Option key={p.id ?? p.projectId} value={p.id ?? p.projectId}>{p.name}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="dateRange" label="Thời gian"
            rules={[{ required: true, message: 'Chọn khoảng thời gian' }]}>
            <RangePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="allocationPercent" label="Allocation (%)"
                rules={[{ required: true, message: 'Nhập %' }]}>
                <InputNumber min={1} max={200} style={{ width: '100%' }} addonAfter="%" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="role" label="Role trong project">
                <Input placeholder="VD: Backend Dev, Tester..." />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* Swap Modal — thay thế nhân sự trên 1 assignment mà không hủy plan */}
      <Modal
        open={swapOpen}
        title={<Space><SwapOutlined />Swap nhân sự: {swapTarget?.staffName} → {swapTarget?.projectName}</Space>}
        onCancel={() => { setSwapOpen(false); swapForm.resetFields(); }}
        onOk={() => swapForm.submit()}
        confirmLoading={swapLoad}
        okText="Xác nhận Swap"
        width={480}
      >
        <Form form={swapForm} layout="vertical" onFinish={submitSwap} style={{ marginTop: 8 }}>
          <Form.Item name="newStaffId" label="Nhân sự thay thế"
            rules={[{ required: true, message: 'Chọn nhân sự thay thế' }]}>
            <Select showSearch placeholder="Chọn nhân sự..." optionFilterProp="children">
              {staff
                .filter((s) => (s.id ?? s.staffId) !== (swapTarget?.staffId))
                .map((s) => (
                  <Option key={s.id ?? s.staffId} value={s.id ?? s.staffId}>{s.name}</Option>
                ))}
            </Select>
          </Form.Item>
          <Form.Item name="reason" label="Lý do swap"
            rules={[{ required: true, message: 'Nhập lý do' }]}>
            <Input.TextArea rows={3} placeholder="VD: Nhân sự cũ bị overallocated / nghỉ phép / skill mismatch..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}