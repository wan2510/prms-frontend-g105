import { useState, useEffect, useCallback } from 'react';
import {
  Card, Descriptions, Tag, Alert, Spin, Typography, Button, Empty, List, Space,
} from 'antd';
import { ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import { getConflictCase } from '../services/directorService';

const { Text, Title } = Typography;

// SCR-27 — List Resolve Way. Entry point: click 1 dòng trong SCR-20.
// DTO thật (ProposalDto trong ConflictCaseDto.proposals):
//   { proposalId, optionType, description, proposedByName, responseStatus,
//     respondedByName, respondedAt, createdAt }
// responseStatus: 'Pending' | 'Accepted' | 'Rejected' — không có "Superseded",
// không có field "votes" (đó là bảng vote/resolve_way khác, chưa được dùng
// bởi ConflictService hiện tại).
const PROPOSAL_STATUS_CONFIG = {
  Pending: { color: 'gold', label: 'Đang chờ phản hồi' },
  Accepted: { color: 'green', label: 'Được chấp nhận' },
  Rejected: { color: 'red', label: 'Bị từ chối' },
};

const CONFLICT_STATUS_CONFIG = {
  Open: { color: 'gold', label: 'Mới phát hiện' },
  InReview: { color: 'blue', label: 'Đang xử lý' },
  Resolved: { color: 'green', label: 'Đã giải quyết' },
  Escalated: { color: 'red', label: 'Đã leo thang' },
  Closed: { color: 'default', label: 'Đã đóng' },
};

export default function DirectorResolveWaysPage() {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getConflictCase(caseId);
      setDetail(data);
    } catch {
      setError('Không thể tải chi tiết conflict case / các phương án giải quyết.');
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDetail();
  }, [fetchDetail]);

  const proposals = detail?.proposals ?? [];
  const acceptedProposal = proposals.find((p) => p.responseStatus === 'Accepted');

  return (
    <div>
      <DashboardHeader
        role="DIRECTOR"
        description="Các phương án giải quyết xung đột (chỉ xem)"
      />

      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/director/conflicts')}>
          Quay lại danh sách Conflict
        </Button>
        <Button icon={<ReloadOutlined />} onClick={fetchDetail} loading={loading}>
          Làm mới
        </Button>
      </Space>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}

      <Spin spinning={loading}>
        {detail && (
          <>
            <Card size="small" style={{ marginBottom: 16 }}>
              <Descriptions size="small" bordered column={2}>
                <Descriptions.Item label="Conflict ID">
                  <Text code>#{detail.caseId}</Text>
                </Descriptions.Item>
                <Descriptions.Item label="Trạng thái">
                  <Tag color={CONFLICT_STATUS_CONFIG[detail.status]?.color}>
                    {CONFLICT_STATUS_CONFIG[detail.status]?.label || detail.status}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Nhân sự liên quan">
                  {detail.affectedStaffName || '—'}
                </Descriptions.Item>
                <Descriptions.Item label="Dự án liên quan">
                  {Array.isArray(detail.involvedProjects) && detail.involvedProjects.length
                    ? detail.involvedProjects.join(', ')
                    : '—'}
                </Descriptions.Item>
                {detail.rmAnalysis && (
                  <Descriptions.Item label="Phân tích của RM" span={2}>
                    {detail.rmAnalysis}
                  </Descriptions.Item>
                )}
              </Descriptions>
            </Card>

            <Title level={5}>Các phương án đề xuất (Resolve Ways)</Title>
            {proposals.length === 0 ? (
              <Empty description="Chưa có phương án nào được đề xuất cho case này" />
            ) : (
              <List
                itemLayout="vertical"
                dataSource={proposals}
                renderItem={(p) => (
                  <List.Item key={p.proposalId}>
                    <Card size="small">
                      <Space style={{ marginBottom: 8 }}>
                        <Tag color={PROPOSAL_STATUS_CONFIG[p.responseStatus]?.color || 'default'}>
                          {PROPOSAL_STATUS_CONFIG[p.responseStatus]?.label || p.responseStatus}
                        </Tag>
                        <Text type="secondary">Đề xuất bởi: {p.proposedByName || '—'}</Text>
                        <Text type="secondary">
                          {p.createdAt ? dayjs(p.createdAt).format('DD/MM/YYYY HH:mm') : ''}
                        </Text>
                      </Space>
                      <div>
                        <Text strong>{p.optionType || 'Phương án'}</Text>
                        <div style={{ marginTop: 4, whiteSpace: 'pre-line' }}>{p.description}</div>
                      </div>
                      {p.respondedByName && (
                        <div style={{ marginTop: 8 }}>
                          <Text type="secondary">
                            Phản hồi bởi {p.respondedByName}
                            {p.respondedAt ? ` — ${dayjs(p.respondedAt).format('DD/MM/YYYY HH:mm')}` : ''}
                          </Text>
                        </div>
                      )}
                    </Card>
                  </List.Item>
                )}
              />
            )}

            {acceptedProposal && (
              <Alert
                style={{ marginTop: 16 }}
                type="success"
                message="Phương án đã được chấp nhận"
                description={`${acceptedProposal.optionType}: ${acceptedProposal.description}`}
                showIcon
              />
            )}
          </>
        )}
      </Spin>
    </div>
  );
}
