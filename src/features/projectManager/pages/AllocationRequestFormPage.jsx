import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Form, Select, InputNumber, DatePicker, Input, Card, Space, Alert,
  Divider, Button, Row, Col, message,
} from 'antd';
import { PlusOutlined, DeleteOutlined, TeamOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import FormPageShell from '../../shared/components/FormPageShell';
import {
  pmListRequests, pmCreateRequest, pmUpdateRequest, pmGetTeamLeads,
  getJobPositions, getJobLevels, getSkillsets, canPmEdit,
} from '../../shared/services/allocationRequestService';
import { getMyProjects, getTasks } from '../services/pmService';

const { TextArea } = Input;
const { RangePicker } = DatePicker;

const LIST_PATH = '/pm/allocation-requests';
const errMsg = (err, fallback) => err?.response?.data?.message || fallback;

/**
 * SCR-49 — Trang Tạo / Sửa yêu cầu nguồn lực (PM).
 *
 * Trước đây là 2 Modal trong PMAllocationRequestsPage (form tạo 12 trường + form
 * sửa 8 trường), phải cuộn trong khung hẹp. Nay là trang riêng có URL:
 *   /pm/allocation-requests/new        — tạo mới, hỗ trợ NHIỀU vị trí (Form.List)
 *   /pm/allocation-requests/:id/edit   — sửa, đúng MỘT vị trí / một người
 *
 * Vì sao 2 chế độ khác cấu trúc: khi tạo, BE tách mỗi dòng `lines` thành N yêu
 * cầu con (mỗi yêu cầu 1 người). Nên khi sửa thì mỗi lần chỉ sửa đúng 1 yêu cầu
 * đã tồn tại — không có `lines`, không có `quantity`, và không đổi được dự án.
 */
export default function AllocationRequestFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form] = Form.useForm();
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [teamLeads, setTeamLeads] = useState([]);
  const [positions, setPositions] = useState([]);
  const [levels, setLevels] = useState([]);
  const [skills, setSkills] = useState([]);
  const [target, setTarget] = useState(null); // bản ghi đang sửa
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, tlRes, posRes, lvlRes, skRes] = await Promise.allSettled([
        getMyProjects(), pmGetTeamLeads(), getJobPositions(), getJobLevels(), getSkillsets(),
      ]);
      const projectList = Array.isArray(projRes.value) ? projRes.value : (projRes.value?.content ?? []);
      setProjects(projectList);
      setTeamLeads(Array.isArray(tlRes.value) ? tlRes.value : []);
      setPositions(Array.isArray(posRes.value) ? posRes.value : []);
      setLevels(Array.isArray(lvlRes.value) ? lvlRes.value : []);
      setSkills(Array.isArray(skRes.value) ? skRes.value : []);

      if (isEdit) {
        // BE chưa có GET một yêu cầu theo id — lấy từ danh sách của chính PM rồi
        // lọc ra. Tránh phải thêm endpoint mới chỉ để phục vụ màn này.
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
          taskId: found.taskId ?? undefined,
          assignedTlStaffId: found.assignedTlStaffId ?? undefined,
          jobPositionId: found.jobPositionId ?? undefined,
          jobLevelId: found.jobLevelId ?? undefined,
          skillIds: found.requiredSkillIds ?? [],
          effortPercent: found.effortPercent != null ? Number(found.effortPercent) : undefined,
          dateRange: (found.startDate && found.endDate)
            ? [dayjs(found.startDate), dayjs(found.endDate)] : undefined,
          requestNote: found.requestNote ?? undefined,
        });
        if (found.projectId) {
          getTasks(found.projectId)
            .then((t) => setTasks(Array.isArray(t) ? t : (t?.content ?? [])))
            .catch(() => {});
        }
      } else {
        form.setFieldsValue({ effortPercent: 100, lines: [{ quantity: 1 }] });
      }
    } catch (err) {
      message.error(errMsg(err, 'Không tải được dữ liệu cho form.'));
    } finally {
      setLoading(false);
    }
  }, [id, isEdit, form, navigate]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const watchProjectId = Form.useWatch('projectId', form);
  const watchTaskId = Form.useWatch('taskId', form);

  /** Cửa sổ timeline hợp lệ: theo task nếu có, ngược lại theo dự án. */
  const planWindow = useMemo(() => {
    const t = tasks.find((x) => (x.taskId ?? x.id) === watchTaskId);
    if (t && (t.startDate || t.dueDate)) {
      return { lo: t.startDate || null, hi: t.dueDate || null, of: `task "${t.title ?? t.name}"` };
    }
    const p = projects.find((x) => x.projectId === watchProjectId);
    if (p && (p.startDate || p.endDate)) {
      return { lo: p.startDate || null, hi: p.endDate || null, of: `dự án "${p.projectName}"` };
    }
    return { lo: null, hi: null, of: null };
  }, [projects, tasks, watchProjectId, watchTaskId]);

  /** Chặn ngày ngoài timeline ngay trên lịch — BE vẫn kiểm tra lại (400). */
  const disabledDate = useCallback((d) => {
    if (!d) return false;
    if (planWindow.lo && d.isBefore(dayjs(planWindow.lo), 'day')) return true;
    if (planWindow.hi && d.isAfter(dayjs(planWindow.hi), 'day')) return true;
    return false;
  }, [planWindow]);

  const onProjectChange = (projectId) => {
    form.setFieldsValue({ taskId: undefined });
    setTasks([]);
    if (!projectId) return;
    getTasks(projectId)
      .then((t) => setTasks(Array.isArray(t) ? t : (t?.content ?? [])))
      .catch(() => {});
  };

  const handleSubmit = () => {
    form.validateFields().then(async (vals) => {
      setSaving(true);
      try {
        if (isEdit) {
          await pmUpdateRequest(id, {
            taskId: vals.taskId ?? null,
            assignedTlStaffId: vals.assignedTlStaffId ?? null,
            jobPositionId: vals.jobPositionId ?? null,
            jobLevelId: vals.jobLevelId ?? null,
            skillIds: vals.skillIds ?? [],
            effortPercent: vals.effortPercent,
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
            taskId: vals.taskId ?? null,
            assignedTlStaffId: vals.assignedTlStaffId ?? null,
            effortPercent: vals.effortPercent,
            startDate: vals.dateRange[0].format('YYYY-MM-DD'),
            endDate: vals.dateRange[1].format('YYYY-MM-DD'),
            requestNote: vals.requestNote ?? null,
            // Mỗi dòng = 1 vị trí riêng. BE tách mỗi dòng thành `quantity` yêu cầu
            // con (mỗi yêu cầu 1 người).
            lines: lines.map((l) => ({
              jobPositionId: l.jobPositionId ?? null,
              jobLevelId: l.jobLevelId ?? null,
              quantity: l.quantity ?? 1,
              effortPercent: l.effortPercent ?? null,
              skillIds: l.skillIds ?? [],
              assignedTlStaffId: l.assignedTlStaffId ?? null,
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
    }).catch(() => { /* lỗi validate đã hiển thị ngay dưới từng ô */ });
  };

  const tlOptions = teamLeads.map((t) => ({
    value: t.staffId,
    label: `${t.fullName}${t.jobPositionName ? ` · ${t.jobPositionName}` : ''} · ${t.staffCount} nhân sự`,
  }));
  const taskOptions = tasks.map((t) => ({
    value: t.taskId ?? t.id,
    label: t.title ?? t.name ?? `Task #${t.taskId ?? t.id}`,
  }));

  return (
    <FormPageShell
      title={isEdit ? `Sửa yêu cầu nguồn lực #${id}` : 'Tạo yêu cầu nguồn lực'}
      subtitle={isEdit
        ? 'Chỉ sửa được khi Team Lead chưa gửi ứng viên.'
        : 'Một yêu cầu có thể gồm nhiều vị trí khác nhau; hệ thống tách thành từng yêu cầu một người.'}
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
            <Form.Item name="taskId" label="Task (tuỳ chọn)">
              <Select allowClear showSearch placeholder="Gắn yêu cầu vào một task cụ thể"
                optionFilterProp="label" options={taskOptions} />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="effortPercent"
              label={isEdit ? 'Effort (%)' : 'Effort mặc định cho MỖI người (%)'}
              tooltip={isEdit ? undefined
                : 'Đây là % công suất của từng người, không phải tổng của cả yêu cầu. Mỗi vị trí có thể ghi đè riêng.'}
              rules={[{ required: true, message: 'Nhập effort' }]}
            >
              <InputNumber min={1} max={100} style={{ width: '100%' }} addonAfter="%" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              name="dateRange" label="Thời gian cần người"
              extra={planWindow.of
                ? `Phải nằm trong thời gian của ${planWindow.of}: ${planWindow.lo ? dayjs(planWindow.lo).format('DD/MM/YYYY') : '—'} → ${planWindow.hi ? dayjs(planWindow.hi).format('DD/MM/YYYY') : '—'}`
                : 'Chọn dự án/task để hệ thống giới hạn theo timeline đã lên kế hoạch.'}
              rules={[{ required: true, message: 'Chọn khoảng thời gian' }]}
            >
              <RangePicker style={{ width: '100%' }} format="DD/MM/YYYY" disabledDate={disabledDate} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="assignedTlStaffId"
              label={isEdit ? 'Team Lead phụ trách' : 'TL phụ trách (mặc định cho mọi vị trí)'}
              tooltip="Chỉ Team Lead được chỉ định mới nhìn thấy và chọn thành viên cho yêu cầu này. Để trống = mọi TL đều thấy."
            >
              <Select allowClear showSearch placeholder="Để trống = mọi TL đều thấy"
                optionFilterProp="label" options={tlOptions} />
            </Form.Item>
          </Col>
        </Row>

        {isEdit ? (
          <>
            <Divider orientation="left" orientationMargin={0}>Yêu cầu nhân sự</Divider>
            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item name="jobPositionId" label="Vị trí">
                  <Select allowClear showSearch placeholder="Chọn vị trí" optionFilterProp="label"
                    options={positions.map((p) => ({ value: p.id, label: p.name }))} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="jobLevelId" label="Cấp bậc">
                  <Select allowClear showSearch placeholder="Chọn cấp bậc" optionFilterProp="label"
                    options={levels.map((l) => ({ value: l.id, label: l.name }))} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="skillIds" label="Kỹ năng yêu cầu">
                  <Select mode="multiple" allowClear placeholder="Chọn kỹ năng" optionFilterProp="label"
                    options={skills.map((s) => ({ value: s.id, label: s.name }))} />
                </Form.Item>
              </Col>
            </Row>
          </>
        ) : (
          <>
            <Divider orientation="left" orientationMargin={0}>
              <Space><TeamOutlined />Các vị trí cần tuyển</Space>
            </Divider>
            <Alert type="info" showIcon style={{ marginBottom: 12 }}
              message="Mỗi dòng là MỘT vị trí riêng. Cần 3 người ở 3 vị trí khác nhau thì thêm 3 dòng; cần 3 người cùng một vị trí thì để số lượng = 3. Mỗi dòng có thể giao cho một TL khác nhau." />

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
                            style={{ marginBottom: 8 }}>
                            <Select allowClear showSearch placeholder="Vị trí" optionFilterProp="label"
                              options={positions.map((p) => ({ value: p.id, label: p.name }))} />
                          </Form.Item>
                        </Col>
                        <Col xs={24} md={6}>
                          <Form.Item {...rest} name={[name, 'jobLevelId']} label="Cấp bậc"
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
                          <Form.Item {...rest} name={[name, 'effortPercent']} label="Effort riêng (%)"
                            style={{ marginBottom: 8 }}>
                            <InputNumber min={1} max={100} style={{ width: '100%' }} addonAfter="%"
                              placeholder="theo mặc định" />
                          </Form.Item>
                        </Col>
                      </Row>
                      <Row gutter={16}>
                        <Col xs={24} md={12}>
                          <Form.Item {...rest} name={[name, 'skillIds']} label="Kỹ năng yêu cầu"
                            style={{ marginBottom: 0 }}>
                            <Select mode="multiple" allowClear showSearch
                              placeholder="Theo kỹ năng chung nếu để trống"
                              optionFilterProp="label"
                              options={skills.map((s) => ({ value: s.id, label: s.name }))} />
                          </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                          <Form.Item {...rest} name={[name, 'assignedTlStaffId']} label="TL phụ trách riêng"
                            style={{ marginBottom: 0 }}>
                            <Select allowClear showSearch placeholder="Theo TL mặc định nếu để trống"
                              optionFilterProp="label" options={tlOptions} />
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
        )}

        <Divider orientation="left" orientationMargin={0}>Ghi chú</Divider>
        <Form.Item name="requestNote" label="Ghi chú" style={{ marginBottom: 0 }}>
          <TextArea rows={3} placeholder="Mô tả nhu cầu, ràng buộc thời gian, kỹ năng ưu tiên..." />
        </Form.Item>
      </Form>
    </FormPageShell>
  );
}
