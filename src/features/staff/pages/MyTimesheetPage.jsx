import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Card, Button, Table, Tag, Space, Modal, Alert, message, Popconfirm,
  Typography, Tabs, Tooltip, Descriptions, Row, Col, Progress, Statistic,
  Empty, Steps
} from 'antd';
import {
  ReloadOutlined, CheckCircleOutlined, EyeOutlined, ClockCircleOutlined,
  ThunderboltOutlined, SendOutlined, InboxOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getMyTasks, acceptTask, confirmTaskDone } from '../../shared/services/timesheetService';
import { getMyAllocationCalendar } from '../services/staffSelfService';
import AllocationCalendar from '../../shared/components/AllocationCalendar.jsx';
import TimesheetHoursPanel from './TimesheetHoursPanel.jsx';
import { TASK_STATUS } from '../../../utils/enums';

const { Title, Text, Paragraph } = Typography;

// Đã nhận (RECEIVED) hoặc bị PM trả lại (REQUESTING) mới được nộp / nộp lại.
// PENDING (Chờ nhận) phải bấm "Nhận task" trước.
const CONFIRMABLE = ['RECEIVED', 'REQUESTING'];

// Ngưỡng CHỈ để tô màu. Ngưỡng chặn thật (vượt trần thì không giao thêm được)
// nằm ở backend qua conflict.over-allocation-threshold — màn hình không tự phán
// xử, chỉ đọc con số đỉnh tải mà backend đã tính.
const WARN_AT = 80;
const OVER_AT = 100;

/** Diễn giải đỉnh tải thành màu + câu chữ cho người không đọc số. */
function readLoad(peak) {
  const v = Number(peak ?? 0);
  if (v > OVER_AT) return { color: '#cf1322', status: 'exception', label: 'Quá tải', hint: 'Có ngày bạn được giao nhiều hơn 100% một ngày công. Hãy báo Team Lead hoặc PM để giãn hạn.' };
  if (v >= WARN_AT) return { color: '#d46b08', status: 'normal', label: 'Gần đầy', hint: 'Lịch của bạn gần kín. Nhận thêm việc mới sẽ dễ trễ hạn.' };
  if (v > 0) return { color: '#389e0d', status: 'normal', label: 'Bình thường', hint: 'Khối lượng hiện tại trong khả năng.' };
  return { color: '#8c8c8c', status: 'normal', label: 'Chưa có việc', hint: 'Chưa có task nào đang hiệu lực có đủ giờ kế hoạch và ngày.' };
}

const fmtPct = (v) => (v == null ? '—' : `${Number(v)}%`);

export default function MyTimesheetPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('ALL');
  const [detail, setDetail] = useState(null);
  const [calendar, setCalendar] = useState(null);

  const fetchRows = useCallback(() => {
    setLoading(true);
    getMyTasks()
      .then((res) => setRows(Array.isArray(res) ? res : (res?.content ?? [])))
      .catch(() => message.error('Không tải được danh sách task.'))
      .finally(() => setLoading(false));
    // Lịch phân bổ lấy riêng: hỏng lịch thì bảng task vẫn phải dùng được.
    getMyAllocationCalendar()
      .then(setCalendar)
      .catch(() => setCalendar(null));
  }, []);

  // Hoãn sang microtask thay vì gọi setState ngay trong thân effect: gọi thẳng sẽ
  // tạo render dây chuyền (React cảnh báo set-state-in-effect). Cờ isMounted chặn
  // setState sau khi màn hình đã bị gỡ.
  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(() => { if (isMounted) fetchRows(); });
    return () => { isMounted = false; };
  }, [fetchRows]);

  const filtered = useMemo(
    () => (activeTab === 'ALL' ? rows : rows.filter((r) => r.status === activeTab)),
    [rows, activeTab]
  );

  // Đỉnh tải do backend tính (EffortCalculationService) và lặp lại trên mọi dòng.
  // KHÔNG cộng dồn effortPercent của các task: chúng chỉ chồng lên nhau ở những
  // ngày trùng lịch, cộng tất cả lại sẽ ra con số cao hơn thực tế rất nhiều.
  const peak = rows[0]?.staffPeakUtilizationPercent ?? 0;
  const load = readLoad(peak);
  const countedTasks = useMemo(() => rows.filter((r) => r.countedInWorkload), [rows]);
  const todoCount = useMemo(
    () => rows.filter((r) => r.status === 'PENDING' || CONFIRMABLE.includes(r.status)).length,
    [rows]
  );

  const doAccept = async (record) => {
    try {
      await acceptTask(record.taskId);
      message.success('Đã nhận task. Khi làm xong, bấm “Nộp task” để gửi PM duyệt.');
      fetchRows();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Nhận task thất bại.');
    }
  };

  const doConfirm = async (record) => {
    try {
      await confirmTaskDone(record.taskId);
      message.success('Đã nộp task — chờ PM duyệt.');
      fetchRows();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Nộp task thất bại.');
    }
  };

  // Trước đây nút "Nộp task" chỉ là một Popconfirm một dòng, người dùng không biết
  // mình đang nộp CÁI GÌ, nộp CHO AI và sau đó chuyện gì xảy ra. Hộp thoại này nói
  // rõ cả ba điều đó trước khi trạng thái task bị đổi.
  const askConfirm = (r) => {
    const resubmit = r.status === 'REQUESTING';
    const pm = r.projectManagerName || 'PM của dự án';
    Modal.confirm({
      title: resubmit ? 'Nộp lại task cho PM duyệt?' : 'Nộp task cho PM duyệt?',
      icon: <SendOutlined style={{ color: '#185FA5' }} />,
      width: 620,
      okText: resubmit ? 'Nộp lại' : 'Nộp task',
      cancelText: 'Để sau',
      content: (
        <div>
          <Descriptions column={1} size="small" bordered style={{ marginTop: 12, marginBottom: 12 }}>
            <Descriptions.Item label="Nộp cái gì">
              <Text strong>{r.title}</Text>
              {r.milestoneName ? <Tag color="blue" style={{ marginLeft: 6 }}>{r.milestoneName}</Tag> : null}
            </Descriptions.Item>
            <Descriptions.Item label="Thuộc dự án">{r.projectName || '—'}</Descriptions.Item>
            <Descriptions.Item label="Nộp cho ai">{pm}</Descriptions.Item>
            <Descriptions.Item label="Hạn">
              {r.dueDate ? dayjs(r.dueDate).format('DD/MM/YYYY') : '—'}
            </Descriptions.Item>
          </Descriptions>

          <Steps
            size="small" direction="vertical" current={1}
            items={[
              { title: 'Bạn làm xong task', description: 'Trạng thái hiện tại' },
              { title: 'Bạn nộp', description: `Task chuyển sang “Chờ duyệt”, hiện trong hàng đợi duyệt của ${pm}.` },
              { title: `${pm} duyệt`, description: 'Đồng ý → “Hoàn thành”, phần công suất task này chiếm được trả lại cho bạn. Trả lại → task về “Bị trả lại” kèm lý do, bạn sửa rồi nộp lại.' },
            ]}
          />

          <Alert
            type="warning" showIcon style={{ marginTop: 12 }}
            message="Sau khi nộp, bạn không tự sửa trạng thái task được nữa cho tới khi PM phản hồi."
          />
        </div>
      ),
      onOk: () => doConfirm(r),
    });
  };

  const statusTag = (s, r) => {
    const c = TASK_STATUS[s] ?? { color: 'default', label: s };
    return s === 'REQUESTING' && r?.reviewNote
      ? <Tooltip title={`PM trả lại: ${r.reviewNote}`}><Tag color={c.color}>{c.label}</Tag></Tooltip>
      : <Tag color={c.color}>{c.label}</Tag>;
  };

  const effortCell = (_, r) => {
    if (r.effortPercent == null || Number(r.effortPercent) <= 0) {
      return <Tooltip title="PM chưa nhập giờ kế hoạch cho task này nên hệ thống chưa tính được mức chiếm dụng."><Text type="secondary">—</Text></Tooltip>;
    }
    const v = Number(r.effortPercent);
    const tag = <Tag color={!r.countedInWorkload ? 'default' : v >= OVER_AT ? 'red' : v >= 50 ? 'orange' : 'green'}>{v}%/ngày</Tag>;
    return (
      <Tooltip title={r.countedInWorkload
        ? `${r.plannedHours}h chia đều cho số ngày công từ ${dayjs(r.startDate).format('DD/MM')} đến ${dayjs(r.dueDate).format('DD/MM')} (8h/ngày).`
        : 'Task đã ra khỏi vòng đời hiệu lực nên không còn được cộng vào tải của bạn.'}>
        {tag}
      </Tooltip>
    );
  };

  const columns = [
    { title: 'Công việc', dataIndex: 'title', key: 'title', render: (v) => <Text strong>{v}</Text> },
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', render: (v) => v || '—' },
    { title: 'Cột mốc', dataIndex: 'milestoneName', key: 'milestoneName', width: 150, render: (v) => v ? <Tag color="blue">{v}</Tag> : '—' },
    {
      title: 'Thời gian', key: 'range', width: 170,
      render: (_, r) => (r.startDate && r.dueDate
        ? `${dayjs(r.startDate).format('DD/MM')} → ${dayjs(r.dueDate).format('DD/MM/YYYY')}`
        : (r.dueDate ? `Hạn ${dayjs(r.dueDate).format('DD/MM/YYYY')}` : '—')),
    },
    { title: 'Giờ KH', dataIndex: 'plannedHours', key: 'plannedHours', width: 90, align: 'right', render: (v) => v != null ? `${Number(v)}h` : '—' },
    { title: '%Effort', key: 'effortPercent', width: 130, render: effortCell },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 150, render: statusTag },
    {
      title: 'Hành động', key: 'action', width: 210, fixed: 'right',
      render: (_, r) => (
        <Space size="small">
          <Button size="small" icon={<EyeOutlined />} onClick={() => setDetail(r)}>Chi tiết</Button>
          {r.status === 'PENDING' ? (
            <Popconfirm title="Nhận task này?" okText="Nhận" cancelText="Hủy" onConfirm={() => doAccept(r)}>
              <Button type="primary" size="small" icon={<CheckCircleOutlined />}>Nhận task</Button>
            </Popconfirm>
          ) : CONFIRMABLE.includes(r.status) ? (
            <Button type="primary" size="small" icon={<SendOutlined />} onClick={() => askConfirm(r)}>
              {r.status === 'REQUESTING' ? 'Nộp lại' : 'Nộp task'}
            </Button>
          ) : r.status === 'SUBMITTED' ? (
            <Text type="warning" style={{ fontSize: 12 }}>Chờ PM duyệt</Text>
          ) : r.status === 'FULFILLED' ? (
            <Text type="success" style={{ fontSize: 12 }}>Đã hoàn thành</Text>
          ) : <Text type="secondary" style={{ fontSize: 12 }}>—</Text>}
        </Space>
      )
    }
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}><ClockCircleOutlined style={{ color: '#185FA5', marginRight: 8 }} />Công việc của tôi</Title>
          <Button icon={<ReloadOutlined />} onClick={fetchRows} loading={loading}>Làm mới</Button>
        </div>
      </Card>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={24} md={10}>
          <Card size="small" loading={loading}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <Progress
                type="dashboard" size={110} percent={Math.min(Number(peak), 150) / 1.5}
                format={() => <span style={{ fontSize: 20, color: load.color }}>{fmtPct(peak)}</span>}
                strokeColor={load.color} status={load.status}
              />
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>Mức bận cao nhất trong 90 ngày tới</Text>
                <div><Tag color={load.color === '#cf1322' ? 'red' : load.color === '#d46b08' ? 'orange' : load.color === '#389e0d' ? 'green' : 'default'} style={{ marginTop: 4 }}>{load.label}</Tag></div>
                <Text style={{ fontSize: 12 }}>{load.hint}</Text>
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={12} md={7}>
          <Card size="small" loading={loading}>
            <Statistic
              title="Task đang tính vào tải" value={countedTasks.length} suffix={`/ ${rows.length}`}
              prefix={<ThunderboltOutlined style={{ color: '#185FA5' }} />}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              Chỉ task còn hiệu lực và có đủ giờ kế hoạch + ngày mới chiếm công suất.
            </Text>
          </Card>
        </Col>
        <Col xs={12} md={7}>
          <Card size="small" loading={loading}>
            <Statistic
              title="Cần bạn xử lý" value={todoCount}
              prefix={<InboxOutlined style={{ color: '#d46b08' }} />}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>Task chờ bạn nhận, hoặc đã nhận mà chưa nộp.</Text>
          </Card>
        </Col>
      </Row>

      <Card
        size="small" style={{ marginBottom: 16 }}
        title={<span><ThunderboltOutlined style={{ color: '#185FA5', marginRight: 8 }} />Lịch phân bổ của tôi (Allocation Effort)</span>}
      >
        {calendar
          ? <AllocationCalendar data={calendar} />
          : <Empty description="Chưa có dữ liệu phân bổ trong khoảng thời gian này" />}
      </Card>

      {/* BF-07 (step 1-8): Staff ghi giờ công thực tế theo dự án/ngày, gửi TL/PM duyệt. */}
      <Card
        size="small" style={{ marginBottom: 16 }}
        title={<span><ClockCircleOutlined style={{ color: '#185FA5', marginRight: 8 }} />Ghi giờ công thực tế (Timesheet)</span>}
      >
        <TimesheetHoursPanel />
      </Card>

      <Alert
        type="info" showIcon style={{ marginBottom: 12 }}
        message="Task mới ở trạng thái “Chờ nhận” — bấm “Nhận task” để nhận. Khi làm xong, bấm “Nộp task”: task sẽ chuyển sang “Chờ duyệt” và hiện trong hàng đợi của PM dự án. PM đồng ý thì task “Hoàn thành”; PM trả lại thì task về “Bị trả lại” kèm lý do để bạn sửa và nộp lại."
      />

      <Tabs activeKey={activeTab} onChange={setActiveTab} items={[
        { key: 'ALL', label: 'Tất cả' },
        { key: 'PENDING', label: 'Chờ nhận' },
        { key: 'RECEIVED', label: 'Đã nhận' },
        { key: 'SUBMITTED', label: 'Chờ duyệt' },
        { key: 'REQUESTING', label: 'Bị trả lại' },
        { key: 'FULFILLED', label: 'Hoàn thành' },
      ]} />

      <Table rowKey="taskId" columns={columns} dataSource={filtered} loading={loading} size="small" scroll={{ x: 1200 }} />

      <Modal open={!!detail} title="Chi tiết task" footer={null} onCancel={() => setDetail(null)} width={640}>
        {detail && (
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Tiêu đề">{detail.title}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái">{statusTag(detail.status, detail)}</Descriptions.Item>
            <Descriptions.Item label="Dự án">{detail.projectName || '—'}</Descriptions.Item>
            <Descriptions.Item label="PM duyệt task">{detail.projectManagerName || '—'}</Descriptions.Item>
            <Descriptions.Item label="Cột mốc">{detail.milestoneName || '—'}</Descriptions.Item>
            <Descriptions.Item label="Bắt đầu">{detail.startDate ? dayjs(detail.startDate).format('DD/MM/YYYY') : '—'}</Descriptions.Item>
            <Descriptions.Item label="Hạn">{detail.dueDate ? dayjs(detail.dueDate).format('DD/MM/YYYY') : '—'}</Descriptions.Item>
            <Descriptions.Item label="Giờ kế hoạch">{detail.plannedHours != null ? `${Number(detail.plannedHours)}h` : '— (PM chưa nhập)'}</Descriptions.Item>
            <Descriptions.Item label="Chiếm công suất">
              {effortCell(null, detail)}
              <div><Text type="secondary" style={{ fontSize: 12 }}>
                Giờ kế hoạch chia đều cho số ngày công (thứ 2–thứ 6) trong khoảng bắt đầu → hạn, mỗi ngày công tính 8 giờ.
              </Text></div>
            </Descriptions.Item>
            <Descriptions.Item label="Mô tả"><Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{detail.description || '—'}</Paragraph></Descriptions.Item>
            {detail.status === 'REQUESTING' && detail.reviewNote && (
              <Descriptions.Item label="Lý do PM trả lại"><Text type="danger">{detail.reviewNote}</Text></Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}
