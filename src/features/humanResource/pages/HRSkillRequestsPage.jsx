import { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Button, message, Popconfirm, Descriptions } from 'antd';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import {
  listSkillRequests, applySkillToProfile, SKILL_REQUEST_STATUS_LABEL,
} from '../../shared/services/skillRequestService';

// FT-14: HR cập nhật kỹ năng mới vào hồ sơ Staff dựa trên kết quả đánh giá TL đã gửi.
// FT-18: HR xem toàn bộ danh sách yêu cầu cập nhật kỹ năng trong hệ thống.
function HRSkillRequestsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listSkillRequests();
      setItems(res.data);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được danh sách yêu cầu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleApply = async (id) => {
    try {
      const res = await applySkillToProfile(id);
      message.success(
        res.data.status === 'Completed'
          ? 'Đã cập nhật kỹ năng vào hồ sơ nhân viên.'
          : 'Kết quả Fail — yêu cầu đã được đóng, không cập nhật hồ sơ.'
      );
      load();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Có lỗi xảy ra.');
    }
  };

  const columns = [
    { title: 'Nhân viên', dataIndex: 'staffName', key: 'staffName' },
    { title: 'Team', dataIndex: 'teamName', key: 'teamName', render: (v) => v || '—' },
    { title: 'Kỹ năng', dataIndex: 'skillsetName', key: 'skillsetName' },
    { title: 'Level mong muốn', dataIndex: 'requestedLevel', key: 'requestedLevel', render: (v) => v || '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (s) => <Tag color={SKILL_REQUEST_STATUS_LABEL[s]?.color}>{SKILL_REQUEST_STATUS_LABEL[s]?.text || s}</Tag>,
    },
    {
      title: 'Kết quả đánh giá (TL)', key: 'evaluation',
      render: (_, r) => r.evaluationResult ? (
        <span>
          <Tag color={r.evaluationResult === 'Pass' ? 'green' : 'red'}>{r.evaluationResult}</Tag>
          {r.evaluationNote ? <div style={{ fontSize: 12, color: '#888' }}>{r.evaluationNote}</div> : null}
        </span>
      ) : <span style={{ color: '#ccc' }}>—</span>,
    },
    { title: 'Người gửi đánh giá', dataIndex: 'reviewedByName', key: 'reviewedByName', render: (v) => v || '—' },
    {
      title: 'Thao tác', key: 'action',
      render: (_, r) => r.status === 'EvaluationSubmitted' ? (
        <Popconfirm
          title={r.evaluationResult === 'Pass'
            ? `Cập nhật kỹ năng "${r.skillsetName}" vào hồ sơ của ${r.staffName}?`
            : `Kết quả là Fail — xác nhận đóng yêu cầu (không cập nhật hồ sơ)?`}
          onConfirm={() => handleApply(r.id)}
        >
          <Button size="small" type="primary">{r.evaluationResult === 'Pass' ? 'Áp dụng vào hồ sơ' : 'Đóng yêu cầu'}</Button>
        </Popconfirm>
      ) : null,
    },
  ];

  return (
    <div>
      <DashboardHeader role="HR" description="Yêu cầu cập nhật kỹ năng" />
      <Card title="Danh sách yêu cầu cập nhật kỹ năng">
        <Table rowKey="id" dataSource={items} columns={columns} loading={loading} />
      </Card>
    </div>
  );
}

export default HRSkillRequestsPage;
