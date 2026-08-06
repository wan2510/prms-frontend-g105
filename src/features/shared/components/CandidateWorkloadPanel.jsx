import { Table, Tag, Alert, Progress, Space, Typography, Empty } from 'antd';
import dayjs from 'dayjs';

const { Text } = Typography;

const fmt = (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '—');

/**
 * SCR-48/49 — Bảng "nhân sự này đang bận ở đâu" trong ĐÚNG khoảng thời gian của
 * yêu cầu nguồn lực đang xét. Dùng chung cho TL (lúc chọn người) và PM (lúc duyệt),
 * để người có thẩm quyền thấy được effort và thời gian làm việc thực tế trước khi
 * quyết định, thay vì chỉ nhận lỗi 409 sau khi đã bấm.
 *
 * Props:
 *   w     — CandidateWorkloadDto từ BE (null = không lấy được).
 *   range — chuỗi mô tả khoảng thời gian của yêu cầu, hiển thị làm ngữ cảnh.
 */
export default function CandidateWorkloadPanel({ w, range }) {
  if (!w) {
    return <Alert type="warning" showIcon message="Chưa lấy được thông tin tải công việc của nhân sự này." />;
  }

  const used = Number(w.usedPercent ?? 0);
  const need = Number(w.requestPercent ?? 0);
  // Đỉnh tải sau khi nhận thêm yêu cầu — do BE tính (projectedPercent), FE không tự cộng.
  const after = Number(w.projectedPercent ?? 0);

  const columns = [
    {
      title: 'Loại', dataIndex: 'kind', key: 'kind', width: 130,
      render: (k) => (k === 'PENDING_REQUEST'
        ? <Tag color="orange">Đang chờ duyệt</Tag>
        : <Tag color="blue">Đã phân bổ</Tag>),
    },
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', render: (v) => v || '—' },
    {
      title: 'Effort', dataIndex: 'effortPercent', key: 'effortPercent', width: 80,
      align: 'right', render: (v) => `${v ?? 0}%`,
    },
    {
      title: 'Thời gian', key: 'dates', width: 200,
      render: (_, r) => <Text style={{ fontSize: 12 }}>{fmt(r.startDate)} → {fmt(r.endDate)}</Text>,
    },
  ];

  return (
    <div>
      <Space direction="vertical" size={4} style={{ width: '100%', marginBottom: 12 }}>
        <Text strong>{w.fullName}</Text>
        <Text type="secondary" style={{ fontSize: 12 }}>
          {[w.jobPositionName, w.jobLevelName].filter(Boolean).join(' · ') || 'Chưa có vị trí/cấp bậc'}
        </Text>
        {range && <Text type="secondary" style={{ fontSize: 12 }}>Khoảng thời gian yêu cầu: {range}</Text>}
        <Progress
          percent={Math.min(after, 100)}
          success={{ percent: Math.min(used, 100) }}
          status={after > 100 ? 'exception' : 'normal'}
          format={() => `${used}% + ${need}% = ${after}%`}
        />
        <Text type="secondary" style={{ fontSize: 12 }}>
          Đang dùng {used}% · Còn trống {w.remainingPercent}% · Yêu cầu này cần {need}%
        </Text>
      </Space>

      {/* 3 mức: đủ công suất · vượt công suất (VẪN chọn được) · chặn cứng. */}
      {w.available && (
        <Alert type="success" showIcon style={{ marginBottom: 12 }}
          message="Nhân sự này còn đủ công suất trong khoảng thời gian yêu cầu." />
      )}
      {!w.available && w.hardBlocked && (
        <Alert type="error" showIcon style={{ marginBottom: 12 }}
          message="Không chọn được nhân sự này" description={w.blockReason} />
      )}
      {!w.available && !w.hardBlocked && (
        <Alert type="warning" showIcon style={{ marginBottom: 12 }}
          message="Vượt công suất — vẫn chọn được, nhưng sẽ tạo xung đột"
          description={w.blockReason} />
      )}

      <Table
        rowKey={(r, i) => `${r.kind}-${r.projectId}-${i}`}
        size="small"
        pagination={false}
        columns={columns}
        dataSource={w.busyItems || []}
        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Không có nhiệm vụ nào chồng lịch trong khoảng thời gian này." /> }}
      />
    </div>
  );
}
