import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import {
  Form, Select, InputNumber, DatePicker, Input, Card, Space, Alert,
  Divider, Button, Row, Col, message, Collapse, Tag,
} from 'antd';
import { PlusOutlined, DeleteOutlined, TeamOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import FormPageShell from '../../shared/components/FormPageShell';
import PlannedHoursField from '../../shared/components/PlannedHoursField';
import {
  pmListRequests, pmCreateRequest, pmUpdateRequest,
  getJobPositions, getJobLevels, getSkillsets, canPmEdit,
} from '../../shared/services/allocationRequestService';
import { getMyProjects } from '../services/pmService';
import { listMilestones, listScopeItems } from '../../shared/services/planningService';

const { TextArea } = Input;
const { RangePicker } = DatePicker;

const LIST_PATH = '/pm/allocation-requests';
const errMsg = (err, fallback) => err?.response?.data?.message || fallback;

/**
 * SCR-49 — Trang Tạo / Sửa yêu cầu nguồn lực (PM).
 *
 * Yêu cầu nguồn lực là xin người VÀO DỰ ÁN. PM nêu rõ phần việc cần người bằng
 * cách chọn Cột mốc (milestone) và/hoặc Phạm vi (scope) của dự án — KHÔNG còn
 * gắn vào Task, vì việc điền nhân sự vào một task cụ thể nằm ở màn "Quản lý công
 * việc" (gán nhân sự cho task).
 *
 *   /pm/allocation-requests/new        — tạo mới, hỗ trợ NHIỀU vị trí (Form.List)
 *   /pm/allocation-requests/:id/edit   — sửa, đúng MỘT vị trí / một người
 */
export default function AllocationRequestFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isEdit = Boolean(id);
  // Khi mở từ nút "Yêu cầu nguồn lực" ở màn Planning, projectId được truyền sẵn
  // qua router state để chọn trước dự án (chỉ áp dụng lúc TẠO mới).
  const prefillProjectId = location.state?.projectId ?? null;

  const [form] = Form.useForm();
  const [projects, setProjects] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [scopeItems, setScopeItems] = useState([]);
  const [positions, setPositions] = useState([]);
  const [levels, setLevels] = useState([]);
  const [skills, setSkills] = useState([]);
  const [target, setTarget] = useState(null); // bản ghi đang sửa
  const [positionsOpen, setPositionsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Nạp milestone + scope của một dự án cho hai ô chọn.
  const loadPlanning = useCallback((projectId) => {
    if (!projectId) {
      setMilestones([]);
      setScopeItems([]);
      return;
    }
    listMilestones(projectId)
      .then((m) => setMilestones(Array.isArray(m) ? m : (m?.content ?? [])))
      .catch(() => setMilestones([]));
    listScopeItems(projectId)
      .then((s) => setScopeItems(Array.isArray(s) ? s : (s?.content ?? [])))
      .catch(() => setScopeItems([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, posRes, lvlRes, skRes] = await Promise.allSettled([
        getMyProjects(), getJobPositions(), getJobLevels(), getSkillsets(),
      ]);
      const projectList = Array.isArray(projRes.value) ? projRes.value : (projRes.value?.content ?? []);
      setProjects(projectList);
      setPositions(Array.isArray(posRes.value) ? posRes.value : []);
      setLevels(Array.isArray(lvlRes.value) ? lvlRes.value : []);
      setSkills(Array.isArray(skRes.value) ? skRes.value : []);

      if (isEdit) {
        // BE chưa có GET một yêu cầu theo id — lấy từ danh sách của chính PM rồi lọc ra.
        const rows = await pmListRequests();
        const found = (Array.isArray(rows) ? rows : []).find((r) => String(r.id) === String(id));
        if (!found) {
          message.error('Không tìm thấy yêu cầu này trong danh sách của bạn.');
          navigate(LIST_PATH);
          return;
        }
        if (!canPmEdit(found.status)) {
          message.warning('Yêu cầu này TL đã xử lý nên không sửa được nữa.');
          navigate(LIST_PATH);
          return;
        }
        setTarget(found);
        form.setFieldsValue({
          projectId: found.projectId ?? undefined,
          milestoneId: found.milestoneId ?? undefined,
          scopeId: found.scopeId ?? undefined,
          jobPositionId: found.jobPositionId ?? undefined,
          jobLevelId: found.jobLevelId ?? undefined,
          skillIds: found.requiredSkillIds ?? [],
          plannedHours: found.plannedHours != null ? Number(found.plannedHours) : undefined,
          dateRange: (found.startDate && found.endDate)
            ? [dayjs(found.startDate), dayjs(found.endDate)] : undefined,
          requestNote: found.requestNote ?? undefined,
        });
        loadPlanning(found.projectId);
      } else {
        form.setFieldsValue({ lines: [{ quantity: 1 }], projectId: prefillProjectId ?? undefined });
        if (prefillProjectId) loadPlanning(prefillProjectId);
      }
    } catch (err) {
      message.error(errMsg(err, 'Không tải được dữ liệu cho form.'));
    } finally {
      setLoading(false);
    }
  }, [id, isEdit, form, navigate, prefillProjectId, loadPlanning]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const watchProjectId = Form.useWatch('projectId', form);
  const watchMilestoneId = Form.useWatch('milestoneId', form);
  // Ô nhập giờ cần biết khoảng ngày để hỏi BE ra %effort tương ứng.
  const watchRange = Form.useWatch('dateRange', form);
  const rangeFrom = watchRange?.[0] ? watchRange[0].format('YYYY-MM-DD') : null;
  const rangeTo = watchRange?.[1] ? watchRange[1].format('YYYY-MM-DD') : null;
  const watchLines = Form.useWatch('lines', form);

  /** Cửa sổ timeline hợp lệ: theo cột mốc nếu có chọn, ngược lại theo dự án. */
  const planWindow = useMemo(() => {
    const m = milestones.find((x) => x.milestoneId === watchMilestoneId);
    if (m && (m.startDate || m.endDate)) {
      return { lo: m.startDate || null, hi: m.endDate || null, of: `cột mốc "${m.name}"` };
    }
    const p = projects.find((x) => x.projectId === watchProjectId);
    if (p && (p.startDate || p.endDate)) {
      return { lo: p.startDate || null, hi: p.endDate || null, of: `dự án "${p.projectName}"` };
    }
    return { lo: null, hi: null, of: null };
  }, [projects, milestones, watchProjectId, watchMilestoneId]);

  /**
   * Chặn ngày ngoài timeline ngay trên lịch — BE vẫn kiểm tra lại (400).
   * CHỦ NHẬT là ngày nghỉ → không chọn được (cả ngày bắt đầu lẫn ngày kết thúc).
   */
  const disabledDate = useCallback((d) => {
    if (!d) return false;
    if (d.day() === 0) return true; // 0 = Chủ nhật (nghỉ)
    if (planWindow.lo && d.isBefore(dayjs(planWindow.lo), 'day')) return true;
    if (planWindow.hi && d.isAfter(dayjs(planWindow.hi), 'day')) return true;
    return false;
  }, [planWindow]);

  const onProjectChange = (projectId) => {
    form.setFieldsValue({ milestoneId: undefined, scopeId: undefined });
    loadPlanning(projectId);
  };

  /** Tóm tắt hiện ngay trên thanh tiêu đề để không phải mở ra mới biết đã khai gì. */
  const positionSummary = useMemo(() => {
    const lines = (watchLines || []).filter(Boolean);
    if (!lines.length) return <Tag color="warning">chưa khai vị trí nào</Tag>;
    const people = lines.reduce((sum, l) => sum + (l?.quantity ?? 1), 0);
    return <Tag color="blue">{`${lines.length} vị trí · ${people} người`}</Tag>;
  }, [watchLines]);

  const handleSubmit = () => {
    setPositionsOpen(true);
    form.validateFields().then(async (vals) => {
      setSaving(true);
      try {
        if (isEdit) {
          await pmUpdateRequest(id, {
            milestoneId: vals.milestoneId ?? null,
            scopeId: vals.scopeId ?? null,
            jobPositionId: vals.jobPositionId ?? null,
            jobLevelId: vals.jobLevelId ?? null,
            skillIds: vals.skillIds ?? [],
            plannedHours: vals.plannedHours,
            startDate: vals.dateRange[0].format('YYYY-MM-DD'),
            endDate: vals.dateRange[1].format('YYYY-MM-DD'),
            requestNote: vals.requestNote ?? null,
          });
          message.success('Đã cập nhật yêu cầu.');
        } else {
          const lines = (vals.lines || []).filter(Boolean);
          if (!lines.length) {
            message.error('Cần ít nhất 1 vị trí nhân sự.');
            setSaving(false);
            return;
          }
          await pmCreateRequest({
            projectId: vals.projectId,
            milestoneId: vals.milestoneId ?? null,
            scopeId: vals.scopeId ?? null,
            plannedHours: vals.plannedHours,
            startDate: vals.dateRange[0].format('YYYY-MM-DD'),
            endDate: vals.dateRange[1].format('YYYY-MM-DD'),
            requestNote: vals.requestNote ?? null,
            // Mỗi dòng = 1 vị trí riêng. BE tách mỗi dòng thành `quantity` yêu cầu con.
            lines: lines.map((l) => ({
              jobPositionId: l.jobPositionId ?? null,
              jobLevelId: l.jobLevelId ?? null,
              quantity: l.quantity ?? 1,
              plannedHours: l.plannedHours ?? null,
              skillIds: l.skillIds ?? [],
            })),
          });
          const total = lines.reduce((s, l) => s + (l.quantity ?? 1), 0);
          message.success(`Đã gửi yêu cầu nguồn lực (${lines.length} vị trí, ${total} người).`);
        }
        navigate(LIST_PATH);
      } catch (err) {
        message.error(errMsg(err, isEdit ? 'Cập nhật yêu cầu thất bại.' : 'Gửi yêu cầu thất bại.'));
      } finally {
        setSaving(false);
      }
    });
  };

  const milestoneOptions = milestones.map((m) => ({ value: m.milestoneId, label: m.name }));
  const scopeOptions = scopeItems.map((s) => ({
    value: s.scopeId,
    label: s.description?.length > 60 ? `${s.description.slice(0, 60)}…` : s.description,
  }));

  return (
    <FormPageShell
      title={isEdit ? `Sửa yêu cầu nguồn lực #${id}` : 'Tạo yêu cầu nguồn lực'}
      subtitle={isEdit
        ? 'Chỉ sửa được khi Team Lead chưa gửi ứng viên.'
        : 'Yêu cầu xin người vào dự án; nêu rõ phần việc bằng Cột mốc / Phạm vi. Một yêu cầu có thể gồm nhiều vị trí.'}
      backTo={LIST_PATH}
      loading={loading}
      submitting={saving}
      submitText={isEdit ? 'Lưu thay đổi' : 'Gửi yêu cầu'}
      onSubmit={handleSubmit}
    >
      {isEdit && target && (
        <Alert
          type="info" showIcon style={{ marginBottom: 16 }}
          message={`Dự án: ${target.projectName}`}
          description="Không đổi được dự án — dự án quyết định PM sở hữu yêu cầu. Cần đổi dự án thì huỷ và tạo yêu cầu mới."
        />
      )}

      <Form form={form} layout="vertical">
        <Divider orientation="left" orientationMargin={0} style={{ marginTop: 0 }}>
          Phạm vi &amp; thời gian
        </Divider>
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item
              name="projectId" label="Dự án"
              rules={isEdit ? [] : [{ required: true, message: 'Chọn dự án' }]}
            >
              <Select
                showSearch placeholder="Chọn dự án" optionFilterProp="label"
                disabled={isEdit}
                onChange={onProjectChange}
                options={projects.map((p) => ({ value: p.projectId, label: p.projectName }))}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="milestoneId" label="Cột mốc (tuỳ chọn)"
              tooltip="Yêu cầu nguồn lực phục vụ cột mốc nào của dự án. Chọn cột mốc sẽ giới hạn khoảng thời gian theo cột mốc đó."
            >
              <Select allowClear showSearch placeholder="Chọn cột mốc của dự án"
                optionFilterProp="label" options={milestoneOptions}
                notFoundContent="Dự án chưa có cột mốc" />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="scopeId" label="Phạm vi (tuỳ chọn)"
              tooltip="Hạng mục phạm vi công việc mà yêu cầu này phục vụ."
            >
              <Select allowClear showSearch placeholder="Chọn hạng mục phạm vi"
                optionFilterProp="label" options={scopeOptions}
                notFoundContent="Dự án chưa có hạng mục phạm vi" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item
              name="plannedHours"
              label="Số giờ kế hoạch"
              tooltip={isEdit
                ? 'Hệ thống quy đổi số giờ này ra %effort; bạn không nhập phần trăm trực tiếp.'
                : 'Số giờ cần của TỪNG người, không phải tổng của cả yêu cầu. %effort do hệ thống tính ra. Mỗi vị trí có thể ghi đè số giờ riêng.'}
              rules={[{ required: true, message: 'Nhập số giờ kế hoạch' }]}
            >
              <PlannedHoursField from={rangeFrom} to={rangeTo} />
            </Form.Item>
          </Col>
          <Col xs={24} md={16}>
            <Form.Item
              name="dateRange" label="Thời gian cần người"
              extra={planWindow.of
                ? `Phải nằm trong thời gian của ${planWindow.of}: ${planWindow.lo ? dayjs(planWindow.lo).format('DD/MM/YYYY') : '—'} → ${planWindow.hi ? dayjs(planWindow.hi).format('DD/MM/YYYY') : '—'}`
                : 'Chọn dự án/cột mốc để hệ thống giới hạn theo timeline đã lên kế hoạch.'}
              rules={[{ required: true, message: 'Chọn khoảng thời gian' }]}
            >
              <RangePicker style={{ width: '100%' }} format="DD/MM/YYYY" disabledDate={disabledDate} />
            </Form.Item>
          </Col>
        </Row>

        {isEdit ? (
          <>
            <Divider orientation="left" orientationMargin={0}>Yêu cầu nhân sự</Divider>
            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item name="jobPositionId" label="Vị trí"
                  rules={[{ required: true, message: 'Chọn vị trí' }]}>
                  <Select allowClear showSearch placeholder="Chọn vị trí" optionFilterProp="label"
                    options={positions.map((p) => ({ value: p.id, label: p.name }))} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="jobLevelId" label="Cấp bậc"
                  rules={[{ required: true, message: 'Chọn cấp bậc' }]}>
                  <Select allowClear showSearch placeholder="Chọn cấp bậc" optionFilterProp="label"
                    options={levels.map((l) => ({ value: l.id, label: l.name }))} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="skillIds" label="Kỹ năng bắt buộc"
                  rules={[{ required: true, message: 'Chọn ít nhất 1 kỹ năng bắt buộc' }]}>
                  <Select mode="multiple" allowClear placeholder="Chọn kỹ năng bắt buộc" optionFilterProp="label"
                    options={skills.map((s) => ({ value: s.id, label: s.name }))} />
                </Form.Item>
              </Col>
            </Row>
          </>
        ) : (
          <Collapse
            style={{ marginBottom: 16 }}
            activeKey={positionsOpen ? ['lines'] : []}
            onChange={(keys) => setPositionsOpen(keys.length > 0)}
            items={[{
              key: 'lines',
              label: (
                <Space><TeamOutlined /><b>Các vị trí cần tuyển</b>{positionSummary}</Space>
              ),
              children: (
          <>
            <Alert
              type="info" showIcon style={{ marginBottom: 12 }}
              message="Mỗi dòng là MỘT vị trí riêng. Cần 3 người ở 3 vị trí khác nhau thì thêm 3 dòng; cần 3 người cùng một vị trí thì để số lượng = 3. Hệ thống tự định tuyến mỗi vị trí tới Team Lead của phòng ban phụ trách." />

            <Form.List name="lines">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name, ...rest }) => (
                    <Card key={key} size="small" style={{ marginBottom: 12 }}
                      title={`Vị trí #${name + 1}`}
                      extra={fields.length > 1 && (
                        <Button type="text" danger size="small" icon={<DeleteOutlined />}
                          onClick={() => remove(name)}>Xoá</Button>
                      )}>
                      <Row gutter={16}>
                        <Col xs={24} md={6}>
                          <Form.Item {...rest} name={[name, 'jobPositionId']} label="Vị trí"
                            rules={[{ required: true, message: 'Chọn vị trí' }]}
                            style={{ marginBottom: 8 }}>
                            <Select allowClear showSearch placeholder="Vị trí" optionFilterProp="label"
                              options={positions.map((p) => ({ value: p.id, label: p.name }))} />
                          </Form.Item>
                        </Col>
                        <Col xs={24} md={6}>
                          <Form.Item {...rest} name={[name, 'jobLevelId']} label="Cấp bậc"
                            rules={[{ required: true, message: 'Chọn cấp bậc' }]}
                            style={{ marginBottom: 8 }}>
                            <Select allowClear showSearch placeholder="Cấp bậc" optionFilterProp="label"
                              options={levels.map((l) => ({ value: l.id, label: l.name }))} />
                          </Form.Item>
                        </Col>
                        <Col xs={12} md={4}>
                          <Form.Item {...rest} name={[name, 'quantity']} label="Số lượng"
                            rules={[{ required: true, message: 'Nhập số lượng' }]}
                            style={{ marginBottom: 8 }}>
                            <InputNumber min={1} max={99} style={{ width: '100%' }} />
                          </Form.Item>
                        </Col>
                        <Col xs={12} md={8}>
                          <Form.Item {...rest} name={[name, 'plannedHours']} label="Số giờ riêng"
                            tooltip="Để trống = dùng số giờ chung ở trên. %effort của vị trí này do hệ thống tính từ số giờ."
                            style={{ marginBottom: 8 }}>
                            <PlannedHoursField from={rangeFrom} to={rangeTo} placeholder="theo mặc định" />
                          </Form.Item>
                        </Col>
                      </Row>
                      <Row gutter={16}>
                        <Col xs={24}>
                          <Form.Item {...rest} name={[name, 'skillIds']} label="Kỹ năng bắt buộc"
                            rules={[{ required: true, message: 'Chọn ít nhất 1 kỹ năng bắt buộc cho vị trí này' }]}
                            tooltip="Bắt buộc: Team Lead chỉ đề xuất được người có ĐỦ các kỹ năng này. Không khai kỹ năng thì không gửi được yêu cầu."
                            style={{ marginBottom: 0 }}>
                            <Select mode="multiple" allowClear showSearch
                              placeholder="Chọn kỹ năng bắt buộc"
                              optionFilterProp="label"
                              options={skills.map((s) => ({ value: s.id, label: s.name }))} />
                          </Form.Item>
                        </Col>
                      </Row>
                    </Card>
                  ))}
                  <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add({ quantity: 1 })}>
                    Thêm vị trí
                  </Button>
                </>
              )}
            </Form.List>
          </>
              ),
            }]}
          />
        )}

        <Divider orientation="left" orientationMargin={0}>Ghi chú</Divider>
        <Form.Item name="requestNote" label="Ghi chú" style={{ marginBottom: 0 }}>
          <TextArea rows={3} placeholder="Mô tả nhu cầu, ràng buộc thời gian, kỹ năng ưu tiên..." />
        </Form.Item>
      </Form>
    </FormPageShell>
  );
}
