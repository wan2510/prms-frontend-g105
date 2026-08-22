import { Typography, Tag, Avatar } from 'antd';
import { ROLE_COLORS, ROLE_LABELS } from '../../../utils/constants.js';

const { Title, Text } = Typography;

function DashboardHeader({ role, description }) {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const color = ROLE_COLORS[role];

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '16px 20px', background: 'var(--prms-surface-alt)',
      borderRadius: 8, border: '0.5px solid var(--prms-border-light)', marginBottom: 24,
    }}>
      <Avatar style={{ background: color, fontWeight: 700, fontSize: 18 }} size={48}>
        {user.avatar}
      </Avatar>
      <div style={{ flex: 1 }}>
        <Title level={4} style={{ margin: 0 }}>Xin chào, {user.fullName}!</Title>
        <Text type="secondary" style={{ fontSize: 13 }}>{description}</Text>
      </div>
      <Tag color={color} style={{ fontSize: 12, padding: '4px 12px', borderRadius: 99 }}>
        {ROLE_LABELS[role]}
      </Tag>
    </div>
  );
}

export default DashboardHeader;