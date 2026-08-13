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
  const location = useLocation();
  const isEdit = Boolean(id);
  // Khi mở từ nút "Yêu cầu nguồn lực" ở màn Planning, projectId được truyền sẵn
  // qua router state để chọn trước dự án (chỉ áp dụng lúc TẠO mới).
  const prefillProjectId = location.state?.projectId ?? null;

  const [form] = Form.useForm();
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [teamLeads, setTeamLeads] = useState([]);
  const [positions, setPositions] = useState([]);
  const [levels, setLevels] = useState([]);
  const [skills, setSkills] = useState([]);
  const [target, setTarget] = useState(null); // bản ghi đang sửa
  // Khối "Các vị trí cần tuyển" mặc định ĐÓNG: mỗi vị trí là một thẻ 6 trường, để
  // mở sẵn thì phần "Phạm vi & thời gian" bị đẩy xuống và PM phải cuộn mới nắm
  // được yêu cầu mình đang tạo. Tiêu đề mang sẵn tóm tắt nên đóng vẫn đọc được.
  const [positionsOpen, setPositionsOpen] = useState(false);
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
          // Điền lại SỐ GIỜ (BE suy ngược từ effortPercent + khoảng ngày), không
          // điền phần trăm — phần trăm là kết quả, không phải thứ người dùng sửa.
          plannedHours: found.plannedHours != null ? Number(found.plannedHours) : undefined,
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
        form.setFieldsValue({ lines: [{ quantity: 1 }], projectId: prefillProjectId ?? undefined });
        // Prefill từ Planning: nạp sẵn danh sách task của dự án để ô "Task" dùng được ngay.
        if (prefillProjectId) {
          getTasks(prefillProjectId)
            .then((t) => setTasks(Array.isArray(t) ? t : (t?.content ?? [])))
            .catch(() => {});
        }
      }
    } catch (err) {
      message.error(errMsg(err, 'Không tải được dữ liệu cho form.'));
    } finally {
      setLoading(false);
    }
  }, [id, isEdit, form, navigate, prefillProjectId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const watchProjectId = Form.useWatch('projectId', form);
  const watchTaskId = Form.useWatch('taskId', form);
  // Ô nhập giờ cần biết khoảng ngày để hỏi BE ra %effort tương ứng.
  const watchRange = Form.useWatch('dateRange', form);
  const rangeFrom = watchRange?.[0] ? watchRange[0].format('YYYY-MM-DD') : null;
  const rangeTo = watchRange?.[1] ? watchRange[1].format('YYYY-MM-DD') : null;
  const watchLines = Form.useWatch('lines', form);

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

  /**
   * Chặn ngày ngoài timeline ngay trên lịch — BE vẫn kiểm tra lại (400).
   * Chặn cả Thứ Bảy/Chủ Nhật: cùng luật cố định với WorkingDayService bên
   * backend (không phải ngày công), nên để chọn được rồi mới báo %effort bị
   * đội lên chỉ gây khó hiểu — chặn ngay từ lịch cho khỏi chọn nhầm.
   */
  const disabledDate = useCallback((d) => {
    if (!d) return false;
    if (planWindow.lo && d.isBefore(dayjs(planWindow.lo), 'day')) return true;
    if (planWindow.hi && d.isAfter(dayjs(planWindow.hi), 'day')) return true;
    const dow = d.day();
    if (dow === 0 || dow === 6) return true;
    return false;
  }, [planWindow]);

  // Một task chỉ giao cho một người, nên yêu cầu gắn task chỉ được xin 1 người.
  // Backend chặn cứng luật này; ở đây ép form về đúng hình dạng hợp lệ để PM không
  // khai một đằng rồi bị từ chối một nẻo lúc bấm gửi.
  const taskScoped = Boolean(watchTaskId);

  const onTaskChange = (taskId) => {
    if (!taskId) return;
    const lines = form.getFieldValue('lines') || [];
    const first = lines[0] || {};
    form.setFieldsValue({ lines: [{ ...first, quantity: 1 }] });
    setPositionsOpen(true);
  };

  const onProjectChange = (projectId) => {
    form.setFieldsValue({ taskId: undefined });
    setTasks([]);
    if (!projectId) return;
    getTasks(projectId)
      .then((t) => setTasks(Array.isArray(t) ? t : (t?.content ?? [])))
      .catch(() => {});
  };

  /** Tóm tắt hiện ngay trên thanh tiêu đề để không phải mở ra mới biết đã khai gì. */
  const positionSummary = useMemo(() => {
    const lines = (watchLines || []).filter(Boolean);
    if (!lines.length) return <Tag color="warning">chưa khai vị trí nào</Tag>;
    const people = lines.reduce((sum, l) => sum + (l?.quantity ?? 1), 0);
    return (
      <Tag color={watchTaskId ? 'gold' : 'blue'}>
        {watchTaskId ? '1 vị trí · 1 người (gắn task)' : `${lines.length} vị trí · ${people} người`}
      </Tag>
    );
  }, [watchLines, watchTaskId]);

  const handleSubmit = () => {
    // Mở khối vị trí ra trước khi validate: nếu lỗi nằm trong đó mà panel đang
    // đóng thì người dùng chỉ thấy nút submit không ăn, không thấy ô nào đỏ.
    setPositionsOpen(true);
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
            taskId: vals.taskId ?? null,
            assignedTlStaffId: vals.assignedTlStaffId ?? null,
            plannedHours: vals.plannedHours,
            startDate: vals.dateRange[0].format('YYYY-MM-DD'),
            endDate: vals.dateRange[1].format('YYYY-MM-DD'),
            requestNote: vals.requestNote ?? null,
            // Mỗi dòng = 1 vị trí riêng. BE tách mỗi dòng thành `quantity` yêu cầu
            // con (mỗi yêu cầu 1 người).
            lines: lines.map((l) => ({
              jobPositionId: l.jobPositionId ?? null,
              jobLevelId: l.jobLevelId ?? null,
              quantity: l.quantity ?? 1,
              plannedHours: l.plannedHours ?? null,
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
    });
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
            <Form.Item
              name="taskId" label="Task (tuỳ chọn)"
              tooltip="Gắn vào task = xin người cho đúng công việc đó, và chỉ được 1 người. Để trống = xin ở phạm vi dự án, số lượng tuỳ ý."
            >
              <Select allowClear showSearch placeholder="Gắn yêu cầu vào một task cụ thể"
                optionFilterProp="label" options={taskOptions} onChange={onTaskChange} />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="plannedHours"
              label={isEdit ? 'Số giờ kế hoạch' : 'Số giờ kế hoạch'}
              tooltip={isEdit
                ? 'Hệ thống quy đổi số giờ này ra %effort; bạn không nhập phần trăm trực tiếp.'
                : 'Số giờ cần của TỪNG người, không phải tổng của cả yêu cầu. %effort bên dưới do hệ thống tính ra. Mỗi vị trí có thể ghi đè số giờ riêng.'}
              rules={[{ required: true, message: 'Nhập số giờ kế hoạch' }]}
            >
              <PlannedHoursField from={rangeFrom} to={rangeTo} />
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
              type={taskScoped ? 'warning' : 'info'} showIcon style={{ marginBottom: 12 }}
              message={taskScoped
                ? 'Yêu cầu này đang gắn với một task nên chỉ xin được ĐÚNG 1 NGƯỜI — một task chỉ giao cho một người, nếu hai người cùng gánh thì không chia được giờ kế hoạch và %effort mất nghĩa. Cần nhiều người thì bỏ chọn Task ở trên để xin ở phạm vi dự án.'
                : 'Mỗi dòng là MỘT vị trí riêng. Cần 3 người ở 3 vị trí khác nhau thì thêm 3 dòng; cần 3 người cùng một vị trí thì để số lượng = 3. Mỗi dòng có thể giao cho một TL khác nhau.'} />

            <Form.List name="lines">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name, ...rest }) => (
                    <Card key={key} size="small" style={{ marginBottom: 12 }}
                      title={`Vị trí #${name + 1}`}
                      extra={fields.length > 1 && !taskScoped && (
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
                            tooltip={taskScoped ? 'Yêu cầu gắn với task luôn là 1 người.' : undefined}
                            rules={[{ required: true, message: 'Nhập số lượng' }]}
                            style={{ marginBottom: 8 }}>
                            <InputNumber min={1} max={taskScoped ? 1 : 99} disabled={taskScoped}
                              style={{ width: '100%' }} />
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
                  {!taskScoped && (
                    <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add({ quantity: 1 })}>
                      Thêm vị trí
                    </Button>
                  )}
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