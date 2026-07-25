import { useState, useEffect } from 'react';
import { List, Empty, Tag, Space, Typography, Spin } from 'antd';
import dayjs from 'dayjs';
import { getStaffTasks } from '../services/leaveService';
import { TASK_STATUS } from '../../../utils/enums';

const { Text } = Typography;

/**
 * Hiển thị các task đang được giao cho một nhân sự.
 * Dùng khi RM duyệt đơn nghỉ phép để biết NV đó đang bận task nào.
 * Cách dùng:  <StaffAssignedTasks staffId={record.staffId} />
 */
export default function StaffAssignedTasks({ staffId }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (staffId == null) { setTasks([]); return; }
    let alive = true;
    setLoading(true);
    getStaffTasks(staffId)
      .then((res) => { if (alive) setTasks(Array.isArray(res) ? res : (res?.content ?? [])); })
      .catch(() => { if (alive) setTasks([]); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [staffId]);

  if (loading) return <Spin size="small" />;
  if (!tasks.length) {
    return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nhân viên không có task đang được giao" />;
  }

  return (
    <List
      size="small"
      dataSource={tasks}
      renderItem={(t) => {
        const c = TASK_STATUS[t.status] ?? { color: 'default', label: t.status };
        return (
          <List.Item>
            <Space direction="vertical" size={0} style={{ width: '100%' }}>
              <Space>
                <Text strong>{t.title}</Text>
                <Tag color={c.color}>{c.label}</Tag>
              </Space>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {(t.projectName || '—')}
                {t.milestoneName ? ` · ${t.milestoneName}` : ''}
                {t.dueDate ? ` · hạn ${dayjs(t.dueDate).format('DD/MM/YYYY')}` : ''}
              </Text>
            </Space>
          </List.Item>
        );
      }}
    />
  );
}
