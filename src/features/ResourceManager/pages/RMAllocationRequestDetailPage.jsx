import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Card, Button, Checkbox, Input, Tag, Badge, Space, Typography, message,
  Alert, Row, Col, Descriptions, Spin, Result, Table,
} from 'antd';
import {
  ArrowLeftOutlined, CheckCircleOutlined, CloseCircleOutlined, ReloadOutlined,
  SolutionOutlined, TeamOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  rmGetGroup, rmGetMatchingTeam, rmApproveRequest, rmRejectRequest,
  rmAcceptCandidate, rmDeclineCandidate,
  AR_STATUS, canRmDecideRequest,
} from '../../shared/services/allocationRequestService';
import StaffScheduleModal from '../../shared/components/StaffScheduleModal';

const { Title, Text } = Typography;
const { TextArea } = Input;

const errMsg = (err, fallback) => err?.response?.data?.message || fallback;
const fmtDate = (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '—');
const fmtRange = (a, b) => `${fmtDate(a)} → ${fmtDate(b)}`;
const LIST_PATH = '/rm/allocation-requests';

/**
 * Trang RM xử lý MỘT nhóm yêu cầu nguồn lực (thay cho Modal cũ).
 *
 * RM là cửa gác ở hai thời điểm:
 *   1) PENDING  — yêu cầu PM vừa tạo: RM Duyệt (mở cho TL) hoặc Từ chối (kèm lý do).
 *   2) REVIEWED — TL đã gửi ứng viên: RM xem "giỏ thẻ ứng viên", tick chọn người để
 *      Duyệt (sinh phân bổ) và Từ chối người còn lại kèm lý do (trả về TL chọn tiếp).
 *
 * Bảng "số lượng tuyển" phía trên theo dõi từng Vị trí:
 *   Yêu cầu / Đã duyệt / Chờ RM / Từ chối / Còn thiếu.
 *
 * URL: /rm/allocation-requests/:id
 */
export default function RMAllocationRequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [group, setGroup] = useState(null);
  const [matchTeam, setMatchTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [acting, setActing] = useState(false);

  // Giỏ ứng viên: chọn (checkbox) + lý do từ chối theo từng thẻ.
  const [selected, setSelected] = useState({}); // { [requestId]: true }
  const [reasons, setReasons] = useState({});   // { [requestId]: 'lý do' }

  // Lý do từ chối cả yêu cầu (bước PENDING).
  const [reqReason, setReqReason] = useState('');

  // Nhân sự đang xem lịch 2 tuần (bấm vào tên trong "Team phòng ban phù hợp").
  const [calStaff, setCalStaff] = useState(null); // { id, name } | null

  const load = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const [g, m] = await Promise.all([
        rmGetGroup(id),
        rmGetMatchingTeam(id).catch(() => null),
      ]);
      if (!g || !g.anchor) { setNotFound(true); return; }
      setGroup(g);
      setMatchTeam(m);
      setSelected({});
      setReasons({});
      setReqReason('');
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

  const anchor = group?.anchor || null;
  const candidates = useMemo(() => group?.candidates || [], [group]);
  const positions = useMemo(() => group?.positions || [], [group]);

  const isPending = anchor && canRmDecideRequest(anchor.status);
  const selectedIds = useMemo(
    () => candidates.filter((c) => selected[c.requestId]).map((c) => c.requestId),
    [candidates, selected],
  );

  // ── Bước PENDING: duyệt / từ chối yêu cầu ──
  const doApproveRequest = async () => {
    setActing(true);
    try {
      await rmApproveRequest(anchor.id);
      message.success('Đã duyệt yêu cầu — mở cho Team Lead tìm người.');
      load();
    } catch (err) {
      message.error(errMsg(err, 'Duyệt thất bại.'));
    } finally {
      setActing(false);
    }
  };

  const doRejectRequest = async () => {
    const reason = reqReason.trim();
    if (reason.length < 5) {
      message.warning('Nhập lý do từ chối (tối thiểu 5 ký tự).');
      return;
    }
    setActing(true);
    try {
      await rmRejectRequest(anchor.id, reason);
      message.success('Đã từ chối yêu cầu.');
      navigate(LIST_PATH);
    } catch (err) {
      message.error(errMsg(err, 'Từ chối thất bại.'));
    } finally {
      setActing(false);
    }
  };

  // ── Bước REVIEWED: giỏ thẻ ứng viên ──
  const doApproveSelected = async () => {
    const picks = candidates.filter((c) => selected[c.requestId]);
    if (!picks.length) { message.warning('Chưa chọn ứng viên nào để duyệt.'); return; }
    const blocked = picks.filter((c) => c.hardBlocked);
    if (blocked.length) {
      message.error(`${blocked.length} ứng viên bị trùng phân bổ cùng dự án — bỏ chọn trước khi duyệt.`);
      return;
    }
    setActing(true);
    let ok = 0;
    const fail = [];
    for (const c of picks) {
      try { await rmAcceptCandidate(c.requestId); ok += 1; }
      catch (err) { fail.push(`${c.fullName}: ${errMsg(err, 'lỗi')}`); }
    }
    setActing(false);
    if (ok) message.success(`Đã duyệt & phân bổ ${ok} ứng viên.`);
    if (fail.length) message.error(`Không duyệt được: ${fail.join('; ')}`);
    load();
  };

  const doRejectSelected = async () => {
    const picks = candidates.filter((c) => selected[c.requestId]);
    if (!picks.length) { message.warning('Chưa chọn ứng viên nào để từ chối.'); return; }
    const missing = picks.filter((c) => (reasons[c.requestId] || '').trim().length < 5);
    if (missing.length) {
      message.error('Mỗi ứng viên bị từ chối phải có lý do (tối thiểu 5 ký tự) trong thẻ.');
      return;
    }
    setActing(true);
    let ok = 0;
    const fail = [];
    for (const c of picks) {
      try { await rmDeclineCandidate(c.requestId, reasons[c.requestId].trim()); ok += 1; }
      catch (err) { fail.push(`${c.fullName}: ${errMsg(err, 'lỗi')}`); }
    }
    setActing(false);
    if (ok) message.success(`Đã trả ${ok} ứng viên về Team Lead để chọn người khác.`);
    if (fail.length) message.error(`Không xử lý được: ${fail.join('; ')}`);
    load();
  };

  const toggle = (rid, checked) => setSelected((s) => ({ ...s, [rid]: checked }));
  const setReason = (rid, val) => setReasons((r) => ({ ...r, [rid]: val }));

  if (notFound) {
    return (
      <Result status="404" title="Không tìm thấy yêu cầu này"
        subTitle="Yêu cầu có thể đã bị huỷ hoặc không tồn tại."
        extra={<Button type="primary" onClick={() => navigate(LIST_PATH)}>Về danh sách</Button>} />
    );
  }

  const statusCfg = AR_STATUS[(anchor?.status || '').toUpperCase()] || { badge: 'default', label: anchor?.status };

  const posColumns = [
    { title: 'Vị trí', dataIndex: 'jobPositionName', key: 'pos', render: (v) => v || '—' },
    { title: 'Cấp bậc', dataIndex: 'jobLevelName', key: 'lvl', render: (v) => v || '—' },
    { title: 'Yêu cầu', dataIndex: 'requested', key: 'req', align: 'center' },
    { title: 'Đã duyệt', dataIndex: 'approved', key: 'app', align: 'center',
      render: (v) => <Tag color="success">{v}</Tag> },
    { title: 'Chờ RM', dataIndex: 'inReview', key: 'rev', align: 'center',
      render: (v) => <Tag color="warning">{v}</Tag> },
    { title: 'Từ chối', dataIndex: 'rejected', key: 'rej', align: 'center',
      render: (v) => (v ? <Tag color="error">{v}</Tag> : <Text type="secondary">0</Text>) },
    { title: 'Còn thiếu', dataIndex: 'remaining', key: 'rem', align: 'center',
      render: (v) => <Tag color={v > 0 ? 'gold' : 'default'} style={{ fontWeight: 600 }}>{v}</Tag> },
  ];

  return (
    <div style={{ paddingBottom: candidates.length ? 84 : 0 }}>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <Space align="start">
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(LIST_PATH)} style={{ marginTop: 4 }}>
              Quay lại
            </Button>
            <div>
              <Title level={4} style={{ margin: 0 }}>
                <SolutionOutlined style={{ color: '#1677ff', marginRight: 8 }} />
                Yêu cầu nguồn lực #{id}
              </Title>
              <Space size={8} style={{ marginTop: 2 }}>
                <Badge status={statusCfg.badge} text={statusCfg.label} />
                {anchor?.projectName && <Tag color="blue">{anchor.projectName}</Tag>}
                {anchor?.requestedByName && <Text type="secondary">PM: {anchor.requestedByName}</Text>}
              </Space>
            </div>
          </Space>
          <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>Làm mới</Button>
        </div>
      </Card>

      <Spin spinning={loading}>
        {group && (
          <>
            {/* Bảng theo dõi số lượng tuyển theo vị trí */}
            <Card size="small" title={<Space><TeamOutlined />Số lượng tuyển theo vị trí</Space>}
              style={{ marginBottom: 16 }}>
              <Table rowKey={(r) => `${r.jobPositionId}-${r.jobLevelId}`} size="small"
                columns={posColumns} dataSource={positions} pagination={false} />
            </Card>

            {/* A.6/B.39 — team phòng ban phù hợp + tải nhân sự, để RM đánh giá trước khi duyệt */}
            {matchTeam && (
              <Card size="small" style={{ marginBottom: 16 }}
                title={<Space><TeamOutlined />Team phòng ban phù hợp
                  {matchTeam.jobPositionName && <Tag color="blue">{matchTeam.jobPositionName}</Tag>}</Space>}>
                {(!matchTeam.teams || matchTeam.teams.length === 0) ? (
                  <Alert type="warning" showIcon
                    message="Chưa có phòng ban nào phụ trách vị trí công việc này"
                    description="Yêu cầu chỉ tự định tuyến tới đúng Team Lead khi vị trí công việc đã được gán cho một phòng ban. Vui lòng liên hệ Admin/HR để gán phòng ban phụ trách cho vị trí này." />
                ) : (
                  <>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 10 }}>
                    Bấm vào tên nhân sự để xem lịch phân bổ 2 tuần tới (hôm nay → +14 ngày).
                  </Text>
                  <Row gutter={[12, 12]}>
                    {matchTeam.teams.map((t) => (
                      <Col xs={24} md={12} key={t.teamId}>
                        <Card size="small" type="inner"
                          title={<Space><Text strong>{t.teamName}</Text>
                            <Tag color={t.availableCount ? 'success' : 'default'}>{t.availableCount}/{t.memberCount} rảnh</Tag></Space>}
                          extra={t.teamLeadName ? <Text type="secondary">TL: {t.teamLeadName}</Text> : null}>
                          {(t.members || []).length === 0 ? (
                            <Text type="secondary">Chưa có nhân sự.</Text>
                          ) : (
                            <Space direction="vertical" size={4} style={{ width: '100%' }}>
                              {t.members.map((m) => (
                                <div key={m.staffId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <Button type="link" size="small" style={{ padding: 0, height: 'auto', textAlign: 'left' }}
                                    onClick={() => setCalStaff({ id: m.staffId, name: m.fullName })}>
                                    {m.fullName}{m.jobLevelName ? ` · ${m.jobLevelName}` : ''}
                                  </Button>
                                  <Tag color={m.available ? 'success' : 'error'}>{m.usedPercent ?? 0}%</Tag>
                                </div>
                              ))}
                            </Space>
                          )}
                        </Card>
                      </Col>
                    ))}
                  </Row>
                  </>
                )}
              </Card>
            )}

            {/* Bước PENDING: duyệt / từ chối yêu cầu */}
            {isPending && (
              <Card size="small" title="Duyệt yêu cầu" style={{ marginBottom: 16 }}>
                <Descriptions size="small" bordered column={2} labelStyle={{ width: 130 }}>
                  <Descriptions.Item label="Công việc" span={2}>{anchor.taskTitle || '—'}</Descriptions.Item>
                  <Descriptions.Item label="Vị trí">{anchor.jobPositionName || '—'}</Descriptions.Item>
                  <Descriptions.Item label="Cấp bậc">{anchor.jobLevelName || '—'}</Descriptions.Item>
                  <Descriptions.Item label="Thời gian">{fmtRange(anchor.startDate, anchor.endDate)}</Descriptions.Item>
                  <Descriptions.Item label="Effort/người">{anchor.effortPercent}% / ngày công</Descriptions.Item>
                  <Descriptions.Item label="Ghi chú PM" span={2}>{anchor.requestNote || '(không có)'}</Descriptions.Item>
                </Descriptions>
                <Alert type="info" showIcon style={{ margin: '12px 0' }}
                  message="Duyệt để mở yêu cầu cho Team Lead phòng ban tương ứng (theo Vị trí) tìm người, hoặc từ chối kèm lý do." />
                <TextArea rows={2} maxLength={400} showCount value={reqReason}
                  onChange={(e) => setReqReason(e.target.value)}
                  placeholder="Lý do từ chối (bắt buộc nếu Từ chối yêu cầu)…" style={{ marginBottom: 12 }} />
                <Space>
                  <Button danger icon={<CloseCircleOutlined />} loading={acting} onClick={doRejectRequest}>
                    Từ chối yêu cầu
                  </Button>
                  <Button type="primary" icon={<CheckCircleOutlined />} loading={acting} onClick={doApproveRequest}>
                    Duyệt — mở cho TL
                  </Button>
                </Space>
              </Card>
            )}

            {/* Bước REVIEWED: giỏ thẻ ứng viên */}
            {candidates.length > 0 && (
              <Card size="small"
                title={<Space><SolutionOutlined />Giỏ ứng viên Team Lead đề xuất ({candidates.length})</Space>}
                extra={
                  <Checkbox
                    checked={selectedIds.length === candidates.length && candidates.length > 0}
                    indeterminate={selectedIds.length > 0 && selectedIds.length < candidates.length}
                    onChange={(e) => {
                      const all = {};
                      if (e.target.checked) candidates.forEach((c) => { all[c.requestId] = true; });
                      setSelected(all);
                    }}
                  >Chọn tất cả</Checkbox>
                }>
                <Alert type="info" showIcon style={{ marginBottom: 12 }}
                  message="Tick chọn ứng viên rồi bấm Duyệt để phân bổ; hoặc Từ chối (kèm lý do trong thẻ) để trả ứng viên về Team Lead chọn người khác." />
                <Row gutter={[12, 12]}>
                  {candidates.map((c) => {
                    const over = !c.available && !c.hardBlocked;
                    return (
                      <Col xs={24} md={12} key={c.requestId}>
                        <Card size="small" hoverable
                          style={{ borderColor: selected[c.requestId] ? '#1677ff' : undefined }}
                          bodyStyle={{ padding: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <Checkbox checked={!!selected[c.requestId]}
                              onChange={(e) => toggle(c.requestId, e.target.checked)}>
                              <Text strong>{c.fullName}</Text>
                              {c.employeeCode && <Text type="secondary"> ({c.employeeCode})</Text>}
                            </Checkbox>
                            {c.hardBlocked
                              ? <Tag color="error">Trùng phân bổ</Tag>
                              : over ? <Tag color="warning">Vượt trần</Tag> : <Tag color="success">Sẵn sàng</Tag>}
                          </div>
                          <Descriptions size="small" column={1} style={{ marginTop: 8 }}
                            labelStyle={{ width: 92, color: 'var(--prms-text-secondary)' }}>
                            <Descriptions.Item label="Team">{c.teamName || '—'}</Descriptions.Item>
                            <Descriptions.Item label="TL gửi">{c.sentByTlName || '—'}</Descriptions.Item>
                            <Descriptions.Item label="Dự án">{c.projectName || '—'}</Descriptions.Item>
                            <Descriptions.Item label="Công việc">{c.taskTitle || '—'}</Descriptions.Item>
                            <Descriptions.Item label="Vị trí">
                              {c.jobPositionName || '—'}{c.jobLevelName ? ` · ${c.jobLevelName}` : ''}
                            </Descriptions.Item>
                            <Descriptions.Item label="Thời gian">{fmtRange(c.startDate, c.endDate)}</Descriptions.Item>
                            <Descriptions.Item label="Effort">
                              <Text>đang {c.usedPercent ?? 0}%</Text>
                              <Text type={over ? 'danger' : 'success'}> → {c.projectedPercent ?? 0}%</Text>
                            </Descriptions.Item>
                          </Descriptions>
                          {(c.hardBlocked || over) && c.blockReason && (
                            <Text type={c.hardBlocked ? 'danger' : 'warning'} style={{ fontSize: 12 }}>
                              {c.blockReason}
                            </Text>
                          )}
                          <TextArea rows={2} maxLength={400} style={{ marginTop: 8 }}
                            value={reasons[c.requestId] || ''}
                            onChange={(e) => setReason(c.requestId, e.target.value)}
                            placeholder="Lý do không tuyển (bắt buộc nếu Từ chối)…" />
                        </Card>
                      </Col>
                    );
                  })}
                </Row>
              </Card>
            )}

            {!isPending && candidates.length === 0 && (
              <Card size="small">
                <Text type="secondary">
                  Nhóm yêu cầu này hiện không có ứng viên nào đang chờ bạn quyết định.
                </Text>
              </Card>
            )}
          </>
        )}
      </Spin>

      {/* Thanh hành động dính đáy cho giỏ ứng viên */}
      {candidates.length > 0 && (
        <div style={{
          position: 'fixed', bottom: 0, left: 0, right: 0, background: 'var(--prms-surface)',
          borderTop: '1px solid var(--prms-border-light)', padding: '12px 24px', display: 'flex',
          justifyContent: 'space-between', alignItems: 'center', gap: 12, zIndex: 10,
        }}>
          <Text type="secondary">Đã chọn {selectedIds.length}/{candidates.length} ứng viên</Text>
          <Space>
            <Button danger icon={<CloseCircleOutlined />} loading={acting}
              disabled={!selectedIds.length} onClick={doRejectSelected}>
              Từ chối đã chọn
            </Button>
            <Button type="primary" icon={<CheckCircleOutlined />} loading={acting}
              disabled={!selectedIds.length} onClick={doApproveSelected}>
              Duyệt & phân bổ đã chọn
            </Button>
          </Space>
        </div>
      )}

      <StaffScheduleModal
        open={!!calStaff}
        staffId={calStaff?.id}
        staffName={calStaff?.name}
        requestFrom={anchor?.startDate}
        requestTo={anchor?.endDate}
        onClose={() => setCalStaff(null)}
      />
    </div>
  );
}
