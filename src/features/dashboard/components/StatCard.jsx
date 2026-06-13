import { Card, Statistic } from 'antd';

function StatCard({ title, value, icon, color, suffix }) {
  return (
    <Card hoverable>
      <Statistic
        title={title}
        value={value}
        suffix={suffix}
        prefix={icon}
        valueStyle={{ color }}
      />
    </Card>
  );
}

export default StatCard;