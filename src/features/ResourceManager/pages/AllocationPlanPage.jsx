import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Table, Tag, Button, Space, Alert, Spin, message, Typography, Badge,
  Segmented, DatePicker, Tooltip, Card, Progress, Select, Form,
  Drawer, Descriptions, Divider, Avatar,
} from 'antd';
import {
  ScheduleOutlined, ReloadOutlined, UnorderedListOutlined, BarChartOutlined,
  WarningOutlined, FilterOutlined, EyeOutlined, TeamOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getAllocations, getAllocationTimeline, getProjects, getResources, getResource,
} from '../services/rmService';

const { Title, Text, Paragraph } = Typography;
const { Option }      = Select;
const { RangePicker } = DatePicker;

// Ngưỡng an toàn mặc định theo FDS SCR-13 (workload vượt ngưỡng sẽ được tô đậm).
const SAFETY_THRESHOLD = 80;

// ── Status/Color config ───────────────────────────────────────────────
const UTIL_COLOR = (p) => {
  if (p > 100) return '#ff4d4f';
  if (p > SAFETY_THRESHOLD) return '#fa8c16';
  return '#52c41a';
};

// Nền dòng theo mức workload (SCR-13: tô đậm dòng vượt ngưỡng 80%).
const UTIL_ROW_BG = (p) => {
  if (p > 100) return 'var(--prms-danger-bg)';
  if (p > SAFETY_THRESHOLD) return 'var(--prms-warning-bg)';
  return 'transparent';
};

// Trạng thái availability của nhân sự (dùng trong Staff Profile — SCR-17).
const STATUS_CONFIG = {
  available: { color: 'success',    label: 'Khả dụng' },
  allocated: { color: 'processing', label: 'Đang phân bổ' },
  over:      { color: 'error',      label: 'Quá tải' },
  on_leave:  { color: 'warning',    label: 'Nghỉ phép' },
};

const avatarColor = (name = '') => {
  const colors = ['#f56a00','#7265e6','#ffbf00','#00a2ae','#1677ff','#52c41a','#eb2f96'];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return colors[Math.abs(h) % colors.length];
};

const PROJECT_COLORS = [
  '#1677ff','#722ed1','#eb2f96','#fa541c','#13c2c2',
  '#52c41a','#faad14','#f5222d','#2f54eb','#08979c',
];

// ── Gantt helpers ──────────────────────────────────────────────────────
function GanttBar({ bar, rangeStart, totalDays }) {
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
        style={{
          position:     'absolute',
          left,
          width,
          height:       ROW_HEIGHT - 10,
          top:          5,
          background:   color,
          borderRadius: 4,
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
    <div style={{ overflowX: 'auto', border: '1px solid var(--prms-border-light)', borderRadius: 6 }}>
      <div style={{ display: 'flex', minWidth: totalWidth + 200 }}>
        {/* Staff name column */}
        <div style={{ width: 200, flexShrink: 0, borderRight: '1px solid var(--prms-border-light)' }}>
          <div style={{ height: 36, background: 'var(--prms-surface-alt)', borderBottom: '1px solid var(--prms-border-light)',
                        display: 'flex', alignItems: 'center', paddingLeft: 12,
                        fontWeight: 600, fontSize: 12, color: 'var(--prms-text-secondary)' }}>
            Nhân viên
          </div>
          {rows.map((staff) => (
            <div key={staff.staffId}
              style={{ height: ROW_HEIGHT, borderBottom: '1px solid var(--prms-border-light)',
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
          <div style={{ position: 'relative', height: 36, background: 'var(--prms-surface-alt)',
                        borderBottom: '1px solid var(--prms-border-light)' }}>
            {months.map((m) => (
              <div key={m.label} style={{ position: 'absolute', left: m.left + 4,
                top: 0, height: 36, display: 'flex', alignItems: 'center',
                fontSize: 12, fontWeight: 600, color: 'var(--prms-text-secondary)', whiteSpace: 'nowrap' }}>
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
                       borderBottom: '1px solid var(--prms-border-light)',
                       background: UTIL_ROW_BG(staff.totalUtilization ?? 0) }}>
              {/* Grid lines */}
              {months.map((m) => (
                <div key={m.label} style={{ position: 'absolute', left: m.left,
                  top: 0, bottom: 0, width: 1, background: 'var(--prms-border-light)' }} />
              ))}
              {/* Today line */}
              {todayOffset >= 0 && todayOffset <= totalDays && (
                <div style={{ position: 'absolute', left: todayOffset * DAY_WIDTH,
                  top: 0, bottom: 0, width: 2, background: 'var(--prms-danger)', zIndex: 1 }} />
              )}
              {/* Bars */}
              {staff.bars.map((bar) => (
                <GanttBar key={bar.assignmentId} bar={bar}
                  rangeStart={rangeStart} totalDays={totalDays} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════
// SCR-13 Staff Work List (RM, read-only) + SCR-17 Staff Profile (read-only)
// RM chỉ XEM allocation/workload toàn tổ chức. Không tạo/sửa/xoá allocation —
// việc đó thuộc luồng PM → TL (SCR-47/48).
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

  // ── staff profile drawer (SCR-17, read-only)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detail,     setDetail]     = useState(null);
  const [detailLoad, setDetailLoad] = useState(false);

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

  // ── open staff profile (read-only) ─────────────────────────────────
  const openProfile = async (record) => {
    const staffId = record.staffId ?? record.id;
    if (!staffId) return;
    setDrawerOpen(true);
    setDetail(null);
    setDetailLoad(true);
    try {
      const data = await getResource(staffId);
      setDetail(data);
    } catch {
      message.error('Không thể tải hồ sơ nhân sự.');
      setDrawerOpen(false);
    } finally {
      setDetailLoad(false);
    }
  };

  // ── filter theo Project / Staff / Status ───────────────────────────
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

  // ── columns ────────────────────────────────────────────────────────
  const columns = [
    { title: 'Dự án',   dataIndex: 'projectName', key: 'projectName', width: 180,
      render: (v) => <Tag color="blue">{v}</Tag> },
    { title: 'Nhân sự', dataIndex: 'staffName',  key: 'staffName',  width: 160 },
    { title: 'Vai trò',      dataIndex: 'role',        key: 'role',        width: 130 },
    {
      title: 'Thời gian', key: 'dates', width: 210,
      render: (_, r) => (
        <Text style={{ fontSize: 12 }}>
          {r.startDate} → {r.endDate}
        </Text>
      ),
    },
    {
      title: 'Phân bổ', dataIndex: 'allocationPercent', key: 'allocationPercent', width: 130,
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
      title: 'Công suất', key: 'capacity', width: 100,
      render: (_, r) => {
        // % còn trống do BE tính sẵn; FE không tự trừ 100 - allocationPercent.
        const remain = r.remainingPercent;
        if (remain == null) return <span>—</span>;
        return remain === 0
          ? <Tag color="red">Kín lịch</Tag>
          : <span>{remain}% free</span>;
      },
    },
    {
      title: 'Xung đột', key: 'conflict', width: 130,
      render: (_, r) => (
        (r.allocationPercent ?? 0) > 100
          ? <Tag icon={<WarningOutlined />} color="red">Quá tải</Tag>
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
      title: 'Hồ sơ', key: 'action', width: 90, fixed: 'right',
      render: (_, r) => (
        <Tooltip title="Xem hồ sơ nhân sự (read-only)">
          <Button type="text" icon={<EyeOutlined />} size="small" onClick={() => openProfile(r)} />
        </Tooltip>
      ),
    },
  ];

  // ── render ─────────────────────────────────────────────────────────
  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <Title level={4} style={{ margin: 0 }}>
          <ScheduleOutlined style={{ color: '#1677ff', marginRight: 8 }} />
          Tải việc nhân sự
        </Title>
        <Space>
          <Segmented
            value={viewMode}
            onChange={setViewMode}
            options={[
              { value: 'list',  icon: <UnorderedListOutlined />, label: 'Danh sách' },
              { value: 'gantt', icon: <BarChartOutlined />,      label: 'Thời gian' },
            ]}
          />
          <Button icon={<ReloadOutlined />} onClick={() => { fetchList(); fetchGantt(); }} loading={loading}>
            Làm mới
          </Button>
        </Space>
      </div>
      <Text type="secondary" style={{ fontSize: 12 }}>
        Xem allocation &amp; workload toàn tổ chức (chỉ đọc). Dòng vượt ngưỡng an toàn {SAFETY_THRESHOLD}% được tô đậm.
      </Text>
      <div style={{ marginBottom: 16 }} />

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}

      {/* ── List View ── */}
      {viewMode === 'list' && (
        <>
          <Card size="small" style={{ marginBottom: 12 }} bodyStyle={{ padding: '10px 16px' }}>
            <Form form={filterForm} layout="inline" onFinish={applyFilters}>
              <Form.Item name="projectId" style={{ marginBottom: 0 }}>
                <Select placeholder="Dự án" allowClear showSearch style={{ width: 180 }} optionFilterProp="children">
                  {projects.map((p) => (
                    <Option key={p.id ?? p.projectId} value={p.id ?? p.projectId}>{p.name}</Option>
                  ))}
                </Select>
              </Form.Item>
              <Form.Item name="staffId" style={{ marginBottom: 0 }}>
                <Select placeholder="Nhân sự" allowClear showSearch style={{ width: 180 }} optionFilterProp="children">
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
                  <Button onClick={resetFilters}>Đặt lại</Button>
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
            onRow={(r) => ({
              style: { background: UTIL_ROW_BG(r.allocationPercent ?? 0) },
            })}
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

      {/* ── Staff Profile Drawer (SCR-17, read-only) ── */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={<Space><TeamOutlined />Hồ sơ nhân sự</Space>}
        width={520}
      >
        {detailLoad && <Spin style={{ display: 'block', margin: '60px auto' }} />}
        {!detailLoad && detail && (
          <>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <Avatar size={72} style={{ backgroundColor: avatarColor(detail.name ?? '') }}>
                {(detail.name ?? 'U')[0].toUpperCase()}
              </Avatar>
              <div style={{ fontWeight: 700, fontSize: 18, marginTop: 8 }}>{detail.name}</div>
              <div style={{ color: 'var(--prms-text-secondary)' }}>{detail.email}</div>
              <div style={{ marginTop: 6 }}>
                <Badge
                  status={STATUS_CONFIG[detail.status]?.color ?? 'default'}
                  text={STATUS_CONFIG[detail.status]?.label ?? detail.status}
                />
              </div>
            </div>

            <Divider />
            <Descriptions size="small" bordered column={2} labelStyle={{ width: 120 }}>
              <Descriptions.Item label="Phòng ban" span={2}>{detail.department ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Cấp bậc">{detail.level ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Hiệu suất sử dụng">
                <Progress
                  percent={detail.allocationPercent ?? 0}
                  size="small"
                  strokeColor={UTIL_COLOR(detail.allocationPercent ?? 0)}
                  status={detail.allocationPercent > 100 ? 'exception' : 'normal'}
                />
              </Descriptions.Item>
              <Descriptions.Item label="Kỹ năng" span={2}>
                {Array.isArray(detail.skills) && detail.skills.length
                  ? detail.skills.map((s) => <Tag key={s}>{s}</Tag>)
                  : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Ghi chú" span={2}>
                <Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{detail.note || '(chưa có)'}</Paragraph>
              </Descriptions.Item>
            </Descriptions>

            {Array.isArray(detail.currentAssignments) && detail.currentAssignments.length > 0 && (
              <>
                <Divider>Allocation hiện tại</Divider>
                {detail.currentAssignments.map((a) => (
                  <Card key={a.assignmentId} size="small" style={{ marginBottom: 8 }}>
                    <div style={{ fontWeight: 600 }}>{a.projectName}</div>
                    <div style={{ fontSize: 12, color: 'var(--prms-text-secondary)' }}>
                      {a.startDate} → {a.endDate} · {a.allocationPercent}%
                    </div>
                    <div style={{ fontSize: 12 }}>Role: {a.role ?? '—'}</div>
                  </Card>
                ))}
              </>
            )}

            <Divider />
            <Alert
              type="info"
              showIcon
              message="Chế độ chỉ đọc"
              description="RM chỉ xem hồ sơ. Việc chỉnh sửa thông tin nhân sự do HR thực hiện (SCR-16)."
            />
          </>
        )}
      </Drawer>
    </div>
  );
}
