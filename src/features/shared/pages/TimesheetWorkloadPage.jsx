import { useState, useEffect, useCallback } from 'react';
import {
  Card, Tag, Modal, Alert, Typography, Tooltip,
  Descriptions, Row, Col, Progress, Empty, Button,
} from 'antd';
import {
  ReloadOutlined, ClockCircleOutlined, ProjectOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getMyTasks } from '../services/timesheetService';
import { getMyAssignments } from '../../staff/services/staffSelfService';
import { TASK_STATUS } from '../../../utils/enums';

const { Title, Text, Paragraph } = Typography;

// SCR-37 — Timesheet & Workload (read-only). Dùng cho các role không phải Staff
// (PM/RM/HR/Director): xem task được giao cho CHÍNH MÌNH theo kanban + tổng workload.
// Không có nút xác nhận (luồng confirm là của Staff — MyTimesheetPage).
const KANBAN_COLUMNS = [
  { key: 'todo',   title: 'Chờ làm',    statuses: ['PENDING', 'RECEIVED'] },
  { key: 'return', title: 'Bị trả lại', statuses: ['REQUESTING'] },
  { key: 'review', title: 'Chờ duyệt',  statuses: ['CHECKED', 'SUBMITTED'] },
  { key: 'done',   title: 'Hoàn thành', statuses: ['FULFILLED'] },
];

export default function TimesheetWorkloadPage() {
  const [rows, setRows] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState(null);
  // Tổng workload do BE tính sẵn (MyAssignmentDto.staffPeakUtilizationPercent = đỉnh tải
  // theo ngày của chính người đăng nhập, giống nhau ở mọi dòng). FE KHÔNG tự cộng dồn
  // allocationPercent của các phân bổ. Không gọi /staff/dashboard vì endpoint đó chỉ mở
  // cho role STAFF — trang này dùng cho PM/RM/HR/Director.
  const [totalWorkload, setTotalWorkload] = useState(null);

  const fetchAll = useCallback(() => {
    setLoading(true);
    Promise.all([
      getMyTasks().then((r) => Array.isArray(r) ? r : (r?.content ?? [])).catch(() => []),
      getMyAssignments().then((r) => Array.isArray(r) ? r : (r?.content ?? [])).catch(() => []),
    ])
      .then(([tasks, asg]) => {
        setRows(tasks);
        setAssignments(asg);
        setTotalWorkload(asg[0]?.staffPeakUtilizationPercent ?? 0);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const statusTag = (s, r) => {
    const c = TASK_STATUS[s] ?? { color: 'default', label: s };
    return s === 'REQUESTING' && r?.reviewNote
      ? <Tooltip title={`PM trả lại: ${r.reviewNote}`}><Tag color={c.color}>{c.label}</Tag></Tooltip>
      : <Tag color={c.color}>{c.label}</Tag>;
  };

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}>
            <ClockCircleOutlined style={{ color: '#185FA5', marginRight: 8 }} />Tải việc / Daily Effort
          </Title>
          <Button icon={<ReloadOutlined />} onClick={fetchAll} loading={loading}>Làm mới</Button>
        </div>
      </Card>

      <Row gutter={12} style={{ marginBottom: 12 }}>
        <Col xs={24} sm={10} md={8}>
          <Card size="small">
            <div style={{ fontSize: 12, color: 'var(--prms-text-secondary)', marginBottom: 4 }}>Tổng workload hiện tại</div>
            {totalWorkload == null ? <Text type="secondary">—</Text> : (
              <>
                <Progress
                  percent={totalWorkload}
                  status={totalWorkload > 100 ? 'exception' : 'normal'}
                  strokeColor={totalWorkload > 100 ? '#ff4d4f' : totalWorkload > 80 ? '#fa8c16' : '#52c41a'}
                />
                {totalWorkload > 100 && <Text type="danger" style={{ fontSize: 12 }}>Đang quá tải.</Text>}
              </>
            )}
          </Card>
        </Col>
        <Col xs={24} sm={14} md={16}>
          <Card size="small">
            <div style={{ fontSize: 12, color: 'var(--prms-text-secondary)', marginBottom: 4 }}>Phân bổ đang hiệu lực</div>
            {assignments.filter((a) => a.status === 'Active' || a.status === 'Confirmed').length === 0
              ? <Text type="secondary">Chưa có phân bổ nào.</Text>
              : assignments
                  .filter((a) => a.status === 'Active' || a.status === 'Confirmed')
                  .map((a) => (
                    <Tag key={a.assignmentId} color="blue" style={{ marginBottom: 4 }}>
                      {a.projectName} · {a.allocationPercent}%
                    </Tag>
                  ))}
          </Card>
        </Col>
      </Row>

      <Alert type="info" showIcon style={{ marginBottom: 12 }}
        message="Màn xem: task được giao cho bạn (theo cột trạng thái) và tổng mức phân bổ hiện tại." />

      <Row gutter={12}>
        {KANBAN_COLUMNS.map((col) => {
          const items = rows.filter((r) => col.statuses.includes(r.status));
          return (
            <Col key={col.key} xs={24} sm={12} md={6}>
              <div style={{ background: 'var(--prms-surface-alt)', borderRadius: 6, padding: 8, minHeight: 200 }}>
                <div style={{ fontWeight: 600, marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
                  <span>{col.title}</span><Tag>{items.length}</Tag>
                </div>
                {items.length === 0
                  ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={false} style={{ margin: '24px 0' }} />
                  : items.map((t) => (
                    <Card key={t.taskId} size="small" style={{ marginBottom: 8 }} bodyStyle={{ padding: 10 }}
                      hoverable onClick={() => setDetail(t)}>
                      <div style={{ fontWeight: 600, marginBottom: 4 }}>{t.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--prms-text-secondary)' }}>
                        <ProjectOutlined style={{ marginRight: 4 }} />{t.projectName || '—'}
                        {t.dueDate ? ` · hạn ${dayjs(t.dueDate).format('DD/MM')}` : ''}
                      </div>
                      <div style={{ marginTop: 6 }}>{statusTag(t.status, t)}</div>
                    </Card>
                  ))}
              </div>
            </Col>
          );
        })}
      </Row>

      <Modal open={!!detail} title="Chi tiết task" footer={null} onCancel={() => setDetail(null)} width={640}>
        {detail && (
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Tiêu đề">{detail.title}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái">{statusTag(detail.status, detail)}</Descriptions.Item>
            <Descriptions.Item label="Dự án">{detail.projectName || '—'}</Descriptions.Item>
            <Descriptions.Item label="Cột mốc">{detail.milestoneName || '—'}</Descriptions.Item>
            <Descriptions.Item label="Hạn">{detail.dueDate ? dayjs(detail.dueDate).format('DD/MM/YYYY') : '—'}</Descriptions.Item>
            <Descriptions.Item label="Mô tả"><Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{detail.description || '—'}</Paragraph></Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}
