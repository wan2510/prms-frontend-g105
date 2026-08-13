import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Card, Descriptions, Tag, Button, Space, Typography, Badge, Spin, Result,
} from 'antd';
import { ArrowLeftOutlined, EditOutlined, UserOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { getStaffDetail } from '../services/hrStaffService';
import { formatContractType, formatRole } from '../../../utils/labels';

const { Title, Text } = Typography;
const LIST_PATH = '/hr/employees';
const fmtDate = (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '—');

/**
 * B.24 — Trang chi tiết nhân viên (chỉ xem). HR bấm vào một dòng ở danh sách để
 * mở; muốn sửa thì bấm "Chỉnh sửa". Bố cục dạng list dọc, chuẩn hóa nhãn enum
 * (Full Time / Project Manager) qua utils/labels.
 * URL: /hr/employees/:id
 */
export default function HREmployeeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [dto, setDto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const data = await getStaffDetail(id);
      if (!data) { setNotFound(true); return; }
      setDto(data);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let alive = true;
    Promise.resolve().then(() => { if (alive) load(); });
    return () => { alive = false; };
  }, [load]);

  if (notFound) {
    return (
      <Result status="404" title="Không tìm thấy nhân viên này"
        extra={<Button type="primary" onClick={() => navigate(LIST_PATH)}>Về danh sách</Button>} />
    );
  }

  const active = dto && String(dto.status).toLowerCase() === 'active';

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <Space align="start">
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(LIST_PATH)} style={{ marginTop: 4 }}>
              Quay lại
            </Button>
            <div>
              <Title level={4} style={{ margin: 0 }}>
                <UserOutlined style={{ color: '#13c2c2', marginRight: 8 }} />
                {dto?.fullName || `Nhân viên #${id}`}
              </Title>
              <Space size={8} style={{ marginTop: 2 }}>
                {dto?.employeeCode && <Text type="secondary" style={{ fontFamily: 'monospace' }}>{dto.employeeCode}</Text>}
                {dto && (active
                  ? <Badge status="success" text="Đang hoạt động" />
                  : <Badge status="default" text="Ngừng hoạt động" />)}
              </Space>
            </div>
          </Space>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>Làm mới</Button>
            {dto && (
              <Button type="primary" icon={<EditOutlined />}
                onClick={() => navigate(`${LIST_PATH}/${id}/edit`)}>Chỉnh sửa</Button>
            )}
          </Space>
        </div>
      </Card>

      <Spin spinning={loading}>
        {dto && (
          <Card size="small">
            <Descriptions bordered column={1} size="small" labelStyle={{ width: 200 }}>
              <Descriptions.Item label="Họ và tên">{dto.fullName}</Descriptions.Item>
              <Descriptions.Item label="Mã nhân viên">
                <Text style={{ fontFamily: 'monospace' }}>{dto.employeeCode || '—'}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Tên đăng nhập">
                <Text style={{ fontFamily: 'monospace' }}>{dto.username || '—'}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Email">{dto.email || '—'}</Descriptions.Item>
              <Descriptions.Item label="Số điện thoại">{dto.phone || '—'}</Descriptions.Item>
              <Descriptions.Item label="Vai trò hệ thống">
                <Tag color="blue">{formatRole(dto.systemRole)}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Nhóm / Phòng ban">{dto.team || dto.department || '—'}</Descriptions.Item>
              <Descriptions.Item label="Vị trí">{dto.jobPositionName || '—'}</Descriptions.Item>
              <Descriptions.Item label="Cấp bậc">{dto.jobLevelName || '—'}</Descriptions.Item>
              <Descriptions.Item label="Kỹ năng">
                {Array.isArray(dto.skillNames) && dto.skillNames.length
                  ? dto.skillNames.map((s) => <Tag key={s}>{s}</Tag>) : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Loại hợp đồng">{formatContractType(dto.contractType)}</Descriptions.Item>
              <Descriptions.Item label="Ngày vào làm">{fmtDate(dto.startDate)}</Descriptions.Item>
              <Descriptions.Item label="Ngày kết thúc">{fmtDate(dto.endDate)}</Descriptions.Item>
            </Descriptions>
          </Card>
        )}
      </Spin>
    </div>
  );
}
