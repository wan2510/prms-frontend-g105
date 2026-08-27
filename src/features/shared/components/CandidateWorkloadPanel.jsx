import { Table, Tag, Alert, Progress, Space, Typography, Empty } from 'antd';
import {
  CheckCircleFilled, CloseCircleFilled, ArrowUpOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { COLORS, capacityTone } from '../../../utils/theme';

const { Text } = Typography;

const fmt = (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '—');

/**
 * SCR-48/49 — Bảng "nhân sự này đang bận ở đâu" trong ĐÚNG khoảng thời gian của
 * yêu cầu nguồn lực đang xét. Dùng chung cho TL (lúc chọn người) và PM (lúc duyệt),
 * để người có thẩm quyền thấy được effort và thời gian làm việc thực tế trước khi
 * quyết định, thay vì chỉ nhận lỗi 409 sau khi đã bấm.
 *
 * Ngoài tải công suất, panel còn hiển thị rõ HAI điều kiện CỨNG do BE trả về:
 * khớp kỹ năng (skillMatch/missingSkillNames) và khớp cấp bậc (levelMatch) — để TL
 * thấy vì sao một người đủ/không đủ điều kiện trước khi bấm gửi.
 *
 * Props:
 *   w     — CandidateWorkloadDto từ BE (null = không lấy được).
 *   range — chuỗi mô tả khoảng thời gian của yêu cầu, hiển thị làm ngữ cảnh.
 *   hideUtilizationBar — ẩn thanh %effort tổng (0% + x% = y%) và dòng "Đang dùng…".
 *     Dùng cho màn TL: TL chỉ cần thấy trong khoảng này nhân sự đang được assign vào
 *     project nào (bảng bên dưới), không cần thanh tải tổng.
 *   hideEligibility — ẩn khối "Kỹ năng: Đạt / Cấp bậc: Đạt". Dùng cho màn TL: ứng viên
 *     không đủ điều kiện đã bị chặn cứng khi chọn, nên hiển thị "Đạt/Đạt" là dư thừa.
 */
export default function CandidateWorkloadPanel({ w, range, hideUtilizationBar = false, hideEligibility = false }) {
  if (!w) {
    return <Alert type="warning" showIcon message="Chưa lấy được thông tin tải công việc của nhân sự này." />;
  }

  const used = Number(w.usedPercent ?? 0);
  const need = Number(w.requestPercent ?? 0);
  // Đỉnh tải sau khi nhận thêm yêu cầu — do BE tính (projectedPercent), FE không tự cộng.
  const after = Number(w.projectedPercent ?? 0);
  const afterTone = capacityTone(after);

  // BE có thể chưa gửi các cờ eligibility (dữ liệu cũ) → coi như "không đánh giá".
  const hasEligibility = w.skillMatch !== undefined || w.levelMatch !== undefined;
  const okIcon = <CheckCircleFilled style={{ color: COLORS.success }} />;
  const failIcon = <CloseCircleFilled style={{ color: COLORS.danger }} />;

  const columns = [
    {
      title: 'Loại', dataIndex: 'kind', key: 'kind', width: 130,
      render: (k) => (k === 'PENDING_REQUEST'
        ? <Tag color="warning">Đang chờ duyệt</Tag>
        : <Tag color="processing">Đã phân bổ</Tag>),
    },
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', render: (v) => v || '—' },
    {
      title: 'Effort', dataIndex: 'effortPercent', key: 'effortPercent', width: 80,
      align: 'right',
      render: (v) => {
        const t = capacityTone(v);
        return <Text style={{ color: t.color, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{v ?? 0}%</Text>;
      },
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
        {!hideUtilizationBar && (
          <>
            <Progress
              percent={Math.min(after, 100)}
              success={{ percent: Math.min(used, 100), strokeColor: COLORS.success }}
              strokeColor={afterTone.color}
              status={after > 100 ? 'exception' : 'normal'}
              format={() => (
                <span style={{ color: afterTone.color, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                  {used}% + {need}% = {after}%
                </span>
              )}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              Đang dùng {used}% · Còn trống {w.remainingPercent}% · Yêu cầu này cần {need}%
            </Text>
          </>
        )}
      </Space>

      {/* Điều kiện CỨNG: khớp kỹ năng & cấp bậc (BE đánh giá). Không chỉ dùng màu —
          luôn kèm icon + nhãn chữ để phân biệt đạt/không đạt. */}
      {!hideEligibility && hasEligibility && (
        <Space direction="vertical" size={2} style={{ width: '100%', marginBottom: 12 }}>
          <Space size={6}>
            {w.skillMatch ? okIcon : failIcon}
            <Text style={{ fontSize: 13 }}>
              <b>Kỹ năng:</b>{' '}
              {w.skillMatch
                ? <span style={{ color: COLORS.success }}>Đạt</span>
                : <span style={{ color: COLORS.danger }}>
                    Thiếu {Array.isArray(w.missingSkillNames) && w.missingSkillNames.length
                      ? w.missingSkillNames.join(', ') : 'kỹ năng bắt buộc'}
                  </span>}
            </Text>
          </Space>
          <Space size={6}>
            {w.levelMatch ? okIcon : failIcon}
            <Text style={{ fontSize: 13 }}>
              <b>Cấp bậc:</b>{' '}
              {w.levelMatch
                ? <span style={{ color: COLORS.success }}>Đạt{w.levelExceeds ? ' (cao hơn yêu cầu)' : ''}</span>
                : <span style={{ color: COLORS.danger }}>Chưa đạt cấp bậc yêu cầu</span>}
              {w.levelMatch && w.levelExceeds && (
                <ArrowUpOutlined style={{ color: COLORS.info, marginLeft: 4 }} />
              )}
            </Text>
          </Space>
        </Space>
      )}

      {/* Trạng thái công suất: đủ · vượt (VẪN chọn được) · chặn cứng (trùng dự án). */}
      {w.eligible === false ? (
        <Alert type="error" showIcon style={{ marginBottom: 12 }}
          message="Không đủ điều kiện — không thể gửi nhân sự này"
          description={w.eligibilityReason || 'Không đáp ứng kỹ năng / cấp bậc / vị trí yêu cầu.'} />
      ) : (
        <>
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
        </>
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
