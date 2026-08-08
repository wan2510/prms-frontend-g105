import { useState, useEffect, useCallback } from 'react';
import { Badge, Dropdown, Button, List, Typography, Empty, Spin, Avatar } from 'antd';
import {
  BellOutlined, CheckOutlined, TeamOutlined, WarningOutlined, BulbOutlined,
  CheckCircleOutlined, ArrowUpOutlined, CalendarOutlined, RedoOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  getNotifications, getUnreadCount, markNotifRead, markAllNotifRead,
} from '../../../services/notificationService';

const { Text } = Typography;

// Khớp hằng số EVT_* trong NotificationService.java. eventType lạ rơi về DEFAULT
// thay vì làm vỡ danh sách — BE có thể thêm loại mới trước khi FE kịp cập nhật.
const EVENT_STYLE = {
  ASSIGNMENT:          { icon: <TeamOutlined />,        color: '#378ADD' },
  CONFLICT_CREATED:    { icon: <WarningOutlined />,     color: '#E24B4A' },
  RESOLUTION_PROPOSED: { icon: <BulbOutlined />,        color: '#BA7517' },
  RESOLUTION_ACCEPTED: { icon: <CheckCircleOutlined />, color: '#639922' },
  CONFLICT_ESCALATED:  { icon: <ArrowUpOutlined />,     color: '#D85A30' },
  ESCALATION_DECIDED:  { icon: <CheckCircleOutlined />, color: '#1D9E75' },
  LEAVE_DECIDED:       { icon: <CalendarOutlined />,    color: '#7F77DD' },
  LEAVE_REOPENED:      { icon: <RedoOutlined />,        color: '#EF9F27' },
};
const DEFAULT_STYLE = { icon: <BellOutlined />, color: '#888780' };

const PAGE_SIZE = 50;
const MAX_SIZE = 200;

export default function NotificationBell() {
  const [count, setCount] = useState(0);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);

  const fetchCount = useCallback(() => {
    getUnreadCount()
      .then((res) => setCount(Number(res?.count ?? 0)))
      .catch(() => {});
  }, []);

  // Poll số chưa đọc mỗi 30s
  useEffect(() => {
    fetchCount();
    const t = setInterval(fetchCount, 30000);
    return () => clearInterval(t);
  }, [fetchCount]);

  const loadList = useCallback((size) => {
    setLoading(true);
    getNotifications(size)
      .then((res) => setItems(Array.isArray(res) ? res : []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const onOpenChange = (v) => {
    setOpen(v);
    if (v) {
      setLimit(PAGE_SIZE);
      loadList(PAGE_SIZE);
    }
  };

  const handleShowMore = () => {
    setLimit(MAX_SIZE);
    loadList(MAX_SIZE);
  };

  const handleRead = async (id) => {
    try {
      await markNotifRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      fetchCount();
    } catch { /* ignore */ }
  };

  const handleReadAll = async () => {
    try {
      await markAllNotifRead();
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setCount(0);
    } catch { /* ignore */ }
  };

  const panel = (
    <div style={{ width: 360, maxHeight: 440, overflow: 'auto', background: '#fff',
      borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,0.12)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '10px 14px', borderBottom: '1px solid #f0f0f0' }}>
        <Text strong>Thông báo</Text>
        <Button type="link" size="small" icon={<CheckOutlined />} onClick={handleReadAll}
          disabled={!items.some((n) => !n.read)}>
          Đọc tất cả
        </Button>
      </div>
      {loading ? (
        <div style={{ padding: 32, textAlign: 'center' }}><Spin /></div>
      ) : items.length === 0 ? (
        <Empty description="Chưa có thông báo" style={{ padding: 24 }} />
      ) : (
        <>
          <List
            dataSource={items}
            renderItem={(n) => {
              const style = EVENT_STYLE[n.eventType] || DEFAULT_STYLE;
              return (
                <List.Item
                  onClick={() => !n.read && handleRead(n.id)}
                  style={{ padding: '10px 14px', cursor: n.read ? 'default' : 'pointer',
                    background: n.read ? '#fff' : '#e6f1fb', alignItems: 'flex-start' }}
                >
                  <List.Item.Meta
                    avatar={<Avatar size={28} icon={style.icon}
                      style={{ background: style.color, flexShrink: 0 }} />}
                    title={<Text strong={!n.read} style={{ fontSize: 13 }}>{n.title}</Text>}
                    description={
                      <>
                        <div style={{ fontSize: 12, color: '#595959' }}>{n.message}</div>
                        <div style={{ fontSize: 11, color: '#8c8c8c', marginTop: 2 }}>
                          {n.createdAt ? dayjs(n.createdAt).format('DD/MM/YYYY HH:mm') : ''}
                        </div>
                      </>
                    }
                  />
                </List.Item>
              );
            }}
          />
          {items.length >= limit && limit < MAX_SIZE && (
            <div style={{ padding: '8px 14px', textAlign: 'center',
              borderTop: '1px solid #f0f0f0' }}>
              <Button type="link" size="small" onClick={handleShowMore}>Xem thêm</Button>
            </div>
          )}
        </>
      )}
    </div>
  );

  return (
    <Dropdown
      open={open}
      onOpenChange={onOpenChange}
      trigger={['click']}
      placement="bottomRight"
      popupRender={() => panel}
    >
      <Badge count={count} size="small" offset={[-2, 2]}>
        <Button type="text" icon={<BellOutlined style={{ fontSize: 18 }} />} />
      </Badge>
    </Dropdown>
  );
}
