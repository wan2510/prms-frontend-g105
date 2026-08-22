import { useState, useEffect, useCallback } from 'react';
import { Card, Table, Tag, Button, Modal, Form, Select, Input, Radio, message } from 'antd';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import { getJobLevels } from '../services/hrStaffService';
import {
  listSkillRequests, decideSkillRequest,
  SKILL_REQUEST_STATUS_LABEL, RECOMMENDATION_LABEL,
} from '../../shared/services/skillRequestService';

const { Option } = Select;

// UC-16: HR quyết định áp dụng/không áp dụng cập nhật kỹ năng (Backend cập nhật hồ sơ).
// UC-52/SCR-13: HR xem toàn bộ yêu cầu (Backend tự lọc theo role).
function HRSkillRequestsPage() {
  const [items, setItems] = useState([]);
  const [jobLevels, setJobLevels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [target, setTarget] = useState(null);
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, levelRes] = await Promise.all([listSkillRequests(), getJobLevels()]);
      setItems(reqRes);
      setJobLevels(levelRes || []);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được danh sách yêu cầu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDecide = () => {
    form.validateFields().then(async (values) => {
      try {
        const res = await decideSkillRequest(target.id, values);
        message.success(res.status === 'PASSED'
          ? 'Đã cập nhật kỹ năng vào hồ sơ nhân viên.'
          : 'Đã từ chối yêu cầu — hồ sơ không thay đổi.');
        setTarget(null);
        form.resetFields();
        load();
      } catch (err) {
        message.error(err?.response?.data?.message || 'Có lỗi xảy ra.');
      }
    }).catch(() => { /* lỗi validate đã hiển thị ngay dưới từng ô */ });
  };

  const columns = [
    { title: 'Nhân viên', dataIndex: 'staffName', key: 'staffName' },
    { title: 'Nhóm', dataIndex: 'teamName', key: 'teamName', render: (v) => v || '—' },
    { title: 'Kỹ năng', dataIndex: 'skillName', key: 'skillName' },
    { title: 'Level hiện tại', dataIndex: 'currentLevelName', key: 'currentLevelName', render: (v) => v || '—' },
    { title: 'Level mong muốn', dataIndex: 'requestedLevelName', key: 'requestedLevelName', render: (v) => v || '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status',
      render: (s) => <Tag color={SKILL_REQUEST_STATUS_LABEL[s]?.color}>{SKILL_REQUEST_STATUS_LABEL[s]?.text || s}</Tag>,
    },
    {
      title: 'Kết quả đánh giá (TL)', key: 'evaluation',
      render: (_, r) => r.recommendation ? (
        <span>
          <Tag color={RECOMMENDATION_LABEL[r.recommendation]?.color}>
            {RECOMMENDATION_LABEL[r.recommendation]?.text || r.recommendation}
          </Tag>
          {r.assessedLevelName ? <Tag>{r.assessedLevelName}</Tag> : null}
          {r.tlComment ? <div style={{ fontSize: 12, color: 'var(--prms-text-secondary)' }}>{r.tlComment}</div> : null}
        </span>
      ) : <span style={{ color: 'var(--prms-disabled)' }}>—</span>,
    },
    { title: 'TL đánh giá', dataIndex: 'assessedByName', key: 'assessedByName', render: (v) => v || '—' },
    { title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', render: (v) => dayjs(v).format('DD/MM/YYYY') },
    {
      title: 'Thao tác', key: 'action',
      // UC-16: HR quyết định được yêu cầu PENDING (trực tiếp) hoặc đã có kết quả TL
      // (status TESTING + assessedAt — tương ứng REVIEWED cũ; DB chk_sur_status không có REVIEWED).
      render: (_, r) => (r.status === 'PENDING' || (r.status === 'TESTING' && !!r.assessedAt)) ? (
        <Button size="small" type="primary" onClick={() => setTarget(r)}>Quyết định</Button>
      ) : null,
    },
  ];

  return (
    <div>
      <DashboardHeader role="HR" description="Yêu cầu cập nhật kỹ năng" />
      <Card title="Danh sách yêu cầu cập nhật kỹ năng">
        <Table rowKey="id" dataSource={items} columns={columns} loading={loading} scroll={{ x: 1100 }} />
      </Card>

      <Modal
        title="Quyết định cập nhật kỹ năng"
        open={!!target}
        onOk={handleDecide}
        onCancel={() => { setTarget(null); form.resetFields(); }}
        okText="Xác nhận"
      >
        {target && (
          <>
            <p>
              <b>{target.staffName}</b> — kỹ năng <b>{target.skillName}</b>
              {target.requestedLevelName ? <> — level mong muốn <b>{target.requestedLevelName}</b></> : null}
            </p>
            {target.recommendation && (
              <p style={{ color: 'var(--prms-text-secondary)', fontSize: 13 }}>
                TL khuyến nghị: {RECOMMENDATION_LABEL[target.recommendation]?.text || target.recommendation}
                {target.assessedLevelName ? ` (level ${target.assessedLevelName})` : ''}
              </p>
            )}
            <Form form={form} layout="vertical" initialValues={{ decision: 'APPROVE' }}>
              <Form.Item name="decision" label="Quyết định" rules={[{ required: true }]}>
                <Radio.Group>
                  <Radio value="APPROVE">Duyệt và áp dụng vào hồ sơ</Radio>
                  <Radio value="REJECT">Từ chối</Radio>
                </Radio.Group>
              </Form.Item>
              <Form.Item name="newLevelId" label="Áp dụng level mới (tùy chọn — mặc định theo đánh giá của TL)">
                <Select placeholder="Chọn level" allowClear>
                  {jobLevels.map((l) => <Option key={l.id} value={l.id}>{l.name}</Option>)}
                </Select>
              </Form.Item>
              <Form.Item name="hrComment" label="Nhận xét của HR" rules={[{ max: 300, message: 'Tối đa 300 ký tự' }]}>
                <Input.TextArea rows={2} />
              </Form.Item>
            </Form>
          </>
        )}
      </Modal>
    </div>
  );
}

export default HRSkillRequestsPage;
