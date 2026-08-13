import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Card, Form, Input, Select, Space, Alert, Button, Row, Col, Tag, Badge,
  Descriptions, Typography, Spin, Modal, message, Result, Checkbox,
} from 'antd';
import {
  ArrowLeftOutlined, CheckCircleOutlined, WarningOutlined, SwapOutlined,
  SolutionOutlined, ReloadOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  tlListRequests, tlConfirmRequest, tlChangeCandidate, tlRaiseConflict, tlGetCandidates,
  AR_STATUS, canTlAct as canAct, canTlChangeCandidate,
} from '../../shared/services/allocationRequestService';
import CandidateWorkloadPanel from '../../shared/components/CandidateWorkloadPanel';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const LIST_PATH = '/tl/allocation-requests';
const errMsg = (err, fallback) => err?.response?.data?.message || fallback;
const fmtDate = (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '—');
const fmtRange = (a, b) => `${fmtDate(a)} → ${fmtDate(b)}`;

/**
 * Trang xử lý MỘT yêu cầu nguồn lực (Team Lead) — tách ra khỏi pop-up.
 *
 * Vì sao tách: nội dung ở đây gồm 12 dòng thông tin yêu cầu, ô chọn ứng viên, bảng
 * "người này đang làm gì trong khoảng thời gian đó", ô ghi chú và 2 hành động. Nhồi
 * tất cả vào Modal thì phải cuộn liên tục trong khung hẹp, và đúng lúc cần so sánh
 * tải của ứng viên với thời gian yêu cầu thì hai khối đó lại không cùng nằm trong
 * tầm mắt. Trang riêng dàn được hai cột nên đọc yêu cầu và chọn người diễn ra cạnh
 * nhau, đồng thời có URL để chia sẻ và dùng được nút Back của trình duyệt.
 *
 * URL: /tl/allocation-requests/:id
 *
 * Ba chế độ theo trạng thái yêu cầu:
 *   - Chọn ứng viên  (SUBMITTED)         — gửi người cho RM, hoặc báo xung đột
 *   - Đổi ứng viên   (REVIEWED)          — RM chưa quyết định thì vẫn đổi được người
 *   - Chỉ xem        (còn lại)           — hiển thị kết quả đã xử lý
 */
export default function TLAllocationRequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const [target, setTarget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [acting, setActing] = useState(false);

  const [cands, setCands] = useState([]);
  const [candsLoad, setCandsLoad] = useState(false);
  // Xác nhận có ý thức khi ứng viên đang chọn vượt trần công suất: nút Gửi bị xám
  // cho tới khi TL tick "Chấp nhận xung đột". Thay cho Modal.confirm cũ.
  const [acceptConflict, setAcceptConflict] = useState(false);
  // BF-04: khi không có ứng viên phù hợp, TL có thể ĐỀ XUẤT tuyển thêm để RM lập hiring.
  const [recommendHiring, setRecommendHiring] = useState(false);

  // Backend chưa có GET một yêu cầu theo id cho TL — lấy từ danh sách rồi lọc ra,
  // đúng cách mà trang tạo/sửa yêu cầu của PM đang làm. Tránh thêm endpoint mới
  // chỉ để phục vụ một màn hình.
  const load = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const rows = await tlListRequests('ALL');
      const found = (Array.isArray(rows) ? rows : []).find((r) => String(r.id) === String(id));
      if (!found) {
        setNotFound(true);
        return;
      }
      setTarget(found);

      // Tải công việc của ứng viên chỉ có nghĩa TRONG khoảng thời gian của chính
      // yêu cầu này, nên phải hỏi theo id yêu cầu chứ không dùng danh sách team chung.
      if (canAct(found.status) || canTlChangeCandidate(found.status)) {
        setCandsLoad(true);
        tlGetCandidates(found.id)
          .then((d) => setCands(Array.isArray(d) ? d : []))
          .catch(() => setCands([]))
          .finally(() => setCandsLoad(false));
      }
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Hoãn sang microtask thay vì gọi setState ngay trong thân effect (React cảnh
  // báo set-state-in-effect); cờ isMounted chặn setState sau khi rời trang.
  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(() => { if (isMounted) load(); });
    return () => { isMounted = false; };
  }, [load]);

  // Ở chế độ đổi ứng viên, đổ sẵn người đã gửi để TL thấy mình đang đổi từ ai.
  useEffect(() => {
    if (!target || !canTlChangeCandidate(target.status)) return;
    form.setFieldsValue({
      candidateStaffId: target.requestedStaffId ?? undefined,
      note: target.reviewNote ?? undefined,
    });
  }, [target, form]);

  const pickedId = Form.useWatch('candidateStaffId', form);
  const picked = useMemo(() => cands.find((c) => c.staffId === pickedId) || null, [cands, pickedId]);

  const canSend = target && canAct(target.status);
  const changeMode = target && canTlChangeCandidate(target.status);
  const readOnly = target && !canSend && !changeMode;

  // Vượt trần công suất (mềm): vẫn gửi được nhưng phải tick "Chấp nhận xung đột".
  // hardBlocked (trùng phân bổ cùng dự án) thì khoá cứng, không cho gửi.
  const pickedOver = !!(picked && !picked.available && !picked.hardBlocked);
  const pickedHardBlocked = !!(picked && picked.hardBlocked);
  // Nút Gửi/Đổi bị xám khi: chưa chọn ai, người bị khoá cứng, hoặc vượt trần mà
  // chưa tick chấp nhận xung đột.
  const sendDisabled = acting || !picked || pickedHardBlocked || (pickedOver && !acceptConflict);

  const doConfirm = async () => {
    let vals;
    try {
      vals = await form.validateFields(['candidateStaffId']);
    } catch {
      return; // thiếu ứng viên
    }
    sendCandidate(vals.candidateStaffId);
  };

  const sendCandidate = async (candidateStaffId) => {
    setActing(true);
    try {
      await tlConfirmRequest(target.id, {
        candidateStaffId,
        note: form.getFieldValue('note') ?? null,
      });
      message.success('Đã gửi ứng viên cho RM.');
      navigate(LIST_PATH);
    } catch (err) {
      // Lỗi nghiệp vụ (trùng phân bổ trong dự án, vượt trần công suất) hiện đầy đủ.
      Modal.error({ title: 'Không gửi được ứng viên này', content: errMsg(err, 'Xác nhận thất bại.') });
    } finally {
      setActing(false);
    }
  };

  const doChangeCandidate = async () => {
    let vals;
    try {
      vals = await form.validateFields(['candidateStaffId']);
    } catch {
      return;
    }
    swapCandidate(vals.candidateStaffId);
  };

  const swapCandidate = async (candidateStaffId) => {
    setActing(true);
    try {
      await tlChangeCandidate(target.id, {
        candidateStaffId,
        note: form.getFieldValue('note') ?? null,
      });
      message.success('Đã đổi ứng viên — yêu cầu vẫn đang chờ RM quyết định.');
      navigate(LIST_PATH);
    } catch (err) {
      Modal.error({ title: 'Không đổi được ứng viên', content: errMsg(err, 'Đổi ứng viên thất bại.') });
    } finally {
      setActing(false);
    }
  };

  const doRaiseConflict = async () => {
    const note = (form.getFieldValue('note') || '').trim();
    if (!note) {
      form.setFields([{ name: 'note', errors: ['Nhập lý do không đáp ứng được nhân sự'] }]);
      return;
    }
    setActing(true);
    try {
      // BF-04: đính kèm đề xuất tuyển thêm để RM thấy và có thể lập yêu cầu tuyển dụng.
      const finalNote = recommendHiring ? `[ĐỀ XUẤT TUYỂN THÊM] ${note}` : note;
      await tlRaiseConflict(target.id, { note: finalNote });
      message.success(recommendHiring
        ? 'Đã báo xung đột kèm đề xuất tuyển thêm cho RM.'
        : 'Đã báo xung đột cho yêu cầu này.');
      navigate(LIST_PATH);
    } catch (err) {
      Modal.error({ title: 'Không báo được xung đột', content: errMsg(err, 'Báo xung đột thất bại.') });
    } finally {
      setActing(false);
    }
  };

  if (notFound) {
    return (
      <Result
        status="404"
        title="Không tìm thấy yêu cầu này"
        subTitle="Yêu cầu có thể đã bị PM huỷ, hoặc không được giao cho team bạn phụ trách."
        extra={<Button type="primary" onClick={() => navigate(LIST_PATH)}>Về danh sách</Button>}
      />
    );
  }

  const statusCfg = AR_STATUS[(target?.status || '').toUpperCase()] || { badge: 'default', label: target?.status };

  return (
    <div style={{ paddingBottom: canSend || changeMode ? 76 : 0 }}>
      <Card size="small" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <Space align="start">
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(LIST_PATH)} style={{ marginTop: 4 }}>
              Quay lại
            </Button>
            <div>
              <Title level={4} style={{ margin: 0 }}>
                <SolutionOutlined style={{ color: '#52c41a', marginRight: 8 }} />
                Yêu cầu nguồn lực #{id}
              </Title>
              <Space size={8} style={{ marginTop: 2 }}>
                <Badge status={statusCfg.badge} text={statusCfg.label} />
                {target?.projectName && <Tag color="blue">{target.projectName}</Tag>}
              </Space>
            </div>
          </Space>
          <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>Làm mới</Button>
        </div>
      </Card>

      <Spin spinning={loading}>
        {target && (
          <Row gutter={16}>
            {/* Cột trái: PM cần gì. Đọc một lượt là đủ căn cứ để chọn người. */}
            <Col xs={24} lg={10}>
              <Card size="small" title="Thông tin yêu cầu" style={{ marginBottom: 16 }}>
                <Descriptions size="small" bordered column={1} labelStyle={{ width: 150 }}>
                  <Descriptions.Item label="Dự án">{target.projectName}</Descriptions.Item>
                  <Descriptions.Item label="Timeline dự án">
                    {fmtRange(target.projectStartDate, target.projectEndDate)}
                  </Descriptions.Item>
                  <Descriptions.Item label="Công việc">{target.taskTitle || '—'}</Descriptions.Item>
                  {target.taskId && (
                    <Descriptions.Item label="Thời gian công việc">
                      {fmtRange(target.taskStartDate, target.taskDueDate)}
                    </Descriptions.Item>
                  )}
                  <Descriptions.Item label="PM yêu cầu">{target.requestedByName || '—'}</Descriptions.Item>
                  <Descriptions.Item label="Số lượng">{target.quantity}</Descriptions.Item>
                  <Descriptions.Item label="Giờ kế hoạch/người">
                    {target.plannedHours != null ? `${Number(target.plannedHours)} giờ` : '—'}
                  </Descriptions.Item>
                  {/* %effort là con số hệ thống quy đổi từ số giờ ở trên, PM không nhập tay. */}
                  <Descriptions.Item label="Effort/người">
                    <Tag color="blue">{target.effortPercent}% / ngày công</Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="Thời gian cần người">
                    {fmtRange(target.startDate, target.endDate)}
                  </Descriptions.Item>
                  <Descriptions.Item label="Vị trí">{target.jobPositionName || '—'}</Descriptions.Item>
                  <Descriptions.Item label="Cấp bậc">{target.jobLevelName || '—'}</Descriptions.Item>
                  <Descriptions.Item label="Kỹ năng">
                    {Array.isArray(target.requiredSkillNames) && target.requiredSkillNames.length
                      ? target.requiredSkillNames.map((s) => <Tag key={s}>{s}</Tag>) : '—'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Ghi chú PM">
                    <Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                      {target.requestNote || '(không có)'}
                    </Paragraph>
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            </Col>

            {/* Cột phải: việc TL phải làm. Đặt cạnh cột trái để so tải ứng viên với
                khoảng thời gian yêu cầu mà không phải cuộn qua lại. */}
            <Col xs={24} lg={14}>
              {(target.reviewNote || '').startsWith('RM từ chối') && (
                <Alert type="warning" showIcon style={{ marginBottom: 12 }}
                  message="RM đã từ chối ứng viên trước đó" description={target.reviewNote} />
              )}
              {changeMode && (
                <Alert type="info" showIcon style={{ marginBottom: 12 }}
                  message={`Đang chờ RM quyết định ${target.requestedStaffName || 'ứng viên đã gửi'}`}
                  description="Bạn vẫn đổi được sang người khác cho tới khi RM nhận hoặc từ chối. Đổi người sẽ gửi lại cho RM xét." />
              )}

              {readOnly ? (
                <Card size="small" title="Kết quả xử lý">
                  <Descriptions size="small" bordered column={1} labelStyle={{ width: 150 }}>
                    <Descriptions.Item label="TL xử lý">{target.reviewedByTlName || '—'}</Descriptions.Item>
                    <Descriptions.Item label="Ứng viên">{target.requestedStaffName || '—'}</Descriptions.Item>
                    <Descriptions.Item label="Ghi chú TL">
                      <Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                        {target.reviewNote || '(không có)'}
                      </Paragraph>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              ) : (
                <Form form={form} layout="vertical">
                  <Card
                    size="small"
                    title={changeMode
                      ? 'Đổi sang ứng viên khác (nhân viên STAFF trong team bạn)'
                      : 'Chọn ứng viên (nhân viên STAFF trong team bạn)'}
                    style={{ marginBottom: 16 }}
                  >
                    <Form.Item
                      name="candidateStaffId" label="Ứng viên"
                      extra={`% hiển thị là công suất ĐANG BỊ CHIẾM trong khoảng ${fmtRange(target.startDate, target.endDate)}. Người vượt 100% hiện màu đỏ — vẫn chọn được nhưng sẽ tạo xung đột phân bổ.`}
                      rules={[{ required: true, message: 'Chọn ứng viên khi gửi (bỏ qua nếu báo xung đột)' }]}
                    >
                      <Select showSearch loading={candsLoad}
                        placeholder="Chọn nhân viên (STAFF) trong team" optionFilterProp="label"
                        onChange={() => setAcceptConflict(false)}
                        options={cands.map((c) => ({
                          value: c.staffId,
                          // Chỉ khoá khi CHẶN CỨNG (trùng phân bổ trong cùng dự án).
                          // Vượt công suất chỉ tô đỏ, TL vẫn chọn được.
                          disabled: c.hardBlocked,
                          // Kèm mã nhân viên vì hai người trùng tên sẽ ra hai dòng
                          // chữ y hệt nhau, không phân biệt được. Kèm luôn mức tải
                          // DỰ KIẾN sau khi thêm yêu cầu này — đó mới là con số quyết
                          // định chọn hay không, chứ không phải mức đang bận.
                          label: `${c.fullName}${c.employeeCode ? ` (${c.employeeCode})` : ''}`
                            + ` · đang ${c.usedPercent ?? 0}% → nếu chọn: ${c.projectedPercent ?? 0}%`
                            + (c.available ? '' : ` — ${c.blockReason}`),
                          style: (!c.available && !c.hardBlocked)
                            ? { color: '#cf1322', fontWeight: 500 } : undefined,
                        }))} />
                    </Form.Item>

                    <Form.Item
                      name="note" style={{ marginBottom: 0 }}
                      label={changeMode
                        ? 'Ghi chú (lý do đổi ứng viên)'
                        : 'Ghi chú (dùng cho cả gửi nhân sự & báo xung đột)'}
                    >
                      <TextArea rows={3} placeholder="Lý do chọn ứng viên, hoặc lý do không đáp ứng được nhân sự..." />
                    </Form.Item>
                  </Card>

                  {picked && (
                    <Card size="small" style={{ marginBottom: 16 }}
                      title="Nhân sự này đang làm gì trong khoảng thời gian trên?">
                      <CandidateWorkloadPanel w={picked} range={fmtRange(target.startDate, target.endDate)} />
                    </Card>
                  )}

                  {canSend && (
                    <Alert type="info" showIcon
                      message="Gửi nhân sự → yêu cầu chuyển sang “Chờ RM quyết định”, CHƯA tạo phân bổ. RM nhận mới thành “Đã phân bổ”. Báo xung đột → yêu cầu chuyển sang “Xung đột” để RM/Director xử lý." />
                  )}
                </Form>
              )}
            </Col>
          </Row>
        )}
      </Spin>

      {/* Thanh hành động dính đáy: nội dung trang dài, không nên bắt cuộn xuống
          cuối mới bấm được nút. Chỉ hiện khi yêu cầu còn thao tác được. */}
      {(canSend || changeMode) && (
        <div
          style={{
            position: 'fixed', bottom: 0, left: 0, right: 0,
            background: '#fff', borderTop: '1px solid #f0f0f0',
            padding: '12px 24px', display: 'flex',
            justifyContent: 'space-between', alignItems: 'center', gap: 12, zIndex: 10,
          }}
        >
          {/* Trái: cảnh báo/khoá theo tình trạng công suất của ứng viên đang chọn. */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
            {pickedHardBlocked && (
              <Text type="danger" style={{ fontSize: 12 }}>
                Không gửi được: {picked.blockReason}
              </Text>
            )}
            {pickedOver && (
              <Checkbox checked={acceptConflict} onChange={(e) => setAcceptConflict(e.target.checked)}>
                <Text type="danger" style={{ fontSize: 13 }}>
                  Chấp nhận xung đột — {picked.fullName} sẽ vượt trần công suất
                </Text>
              </Checkbox>
            )}
          </div>
          {/* BF-04: đề xuất tuyển thêm khi không có ứng viên phù hợp. */}
          {canSend && (
            <Checkbox
              checked={recommendHiring}
              onChange={(e) => setRecommendHiring(e.target.checked)}
              style={{ marginBottom: 8 }}
            >
              <Text style={{ fontSize: 13 }}>Đề xuất tuyển thêm nhân sự (RM sẽ lập yêu cầu tuyển dụng)</Text>
            </Checkbox>
          )}
          {/* Phải: các nút hành động. */}
          <Space>
            {canSend && (
              <Button danger icon={<WarningOutlined />} loading={acting} onClick={doRaiseConflict}>
                Báo xung đột
              </Button>
            )}
            <Button onClick={() => navigate(LIST_PATH)} disabled={acting}>Hủy</Button>
            {canSend ? (
              <Button type="primary" icon={<CheckCircleOutlined />} loading={acting}
                disabled={sendDisabled} onClick={doConfirm}>
                Gửi nhân sự cho RM
              </Button>
            ) : (
              <Button type="primary" icon={<SwapOutlined />} loading={acting}
                disabled={sendDisabled} onClick={doChangeCandidate}>
                Đổi ứng viên
              </Button>
            )}
          </Space>
        </div>
      )}
    </div>
  );
}
