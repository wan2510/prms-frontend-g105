import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Card, Alert, Space, Typography, Badge } from 'antd';
import { EyeOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { getEscalationCases } from '../services/directorService';

const { Title, Text } = Typography;

// Mã hồ sơ/xung đột từ backend là ID SỐ (Long), không phải chuỗi UUID — nên KHÔNG
// gọi .substring() thẳng lên nó (số không có .substring → crash cả trang). Chuẩn hoá
// về chuỗi rồi mới cắt/định dạng, để hiển thị đúng dù ID là số hay chuỗi.
const fmtId = (v) => {
  if (v == null) return '—';
  const s = String(v);
  return s.length > 8 ? s.substring(0, 8).toUpperCase() : s.toUpperCase();
};

export default function DirectorEscalationPage() {
  const navigate = useNavigate();
  const [cases,      setCases]     = useState([]);
  const [loading,    setLoading]   = useState(false);
  const [error,      setError]     = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchList = useCallback(async () => {
    try {
      const data = await getEscalationCases();
      setCases(data);
    } catch {
      setError('Không thể tải danh sách hồ sơ khiếu nại leo thang.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(() => {
      if (isMounted) {
        setLoading(true);
        setError(null);
        fetchList();
      }
    });
    return () => { isMounted = false; };
  }, [refreshKey, fetchList]);

  const columns = [
    { title: 'Mã vụ việc', dataIndex: 'escalationId', key: 'escalationId', render: (v) => <Text code>#ESC-{fmtId(v)}</Text> },
    { title: 'Conflict ID liên kết', dataIndex: 'conflictCaseId', key: 'conflictCaseId', render: (v) => <Text code>#{fmtId(v)}</Text> },
    { title: 'Nhân sự liên quan', dataIndex: 'affectedStaffName', key: 'affectedStaffName' },
    { title: 'Ngày tiếp nhận', dataIndex: 'createdAt', render: (v) => v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (v) => {
        const map = { PENDING: ['orange', 'Chờ xử lý'], DECIDED: ['blue', 'Đã quyết định'], CLOSED: ['default', 'Đã đóng'] };
        return <Badge color={map[v]?.[0] || 'default'} text={map[v]?.[1] || v} />;
      }
    },
    {
      title: 'Hành động', key: 'action',
      render: (_, r) => (
        <Button
          type="link" icon={<EyeOutlined />}
          onClick={() => navigate(`/director/escalations/${r.escalationId ?? r.id}`)}
        >
          Xem hồ sơ
        </Button>
      ),
    },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space style={{ width: '100%', justifyContent: 'space-between' }}>
          <Title level={4} style={{ margin: 0 }}>Hồ sơ Leo thang & Khiếu nại Nguồn lực (Quyền Director)</Title>
          <Button icon={<ReloadOutlined />} onClick={() => setRefreshKey(p => p + 1)} loading={loading}>Làm mới</Button>
        </Space>
      </Card>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}

      <Table rowKey="escalationId" columns={columns} dataSource={cases} loading={loading} size="small" />
    </div>
  );
}