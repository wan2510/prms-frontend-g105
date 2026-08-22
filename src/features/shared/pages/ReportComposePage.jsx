import { useState, useEffect, useCallback } from 'react';
import {
  Card, Select, DatePicker, Input, Button, Upload, Space, Alert, Row, Col,
  Table, Tag, Typography, message, Divider, Empty, Tabs,
} from 'antd';
import {
  InboxOutlined, DownloadOutlined, EyeOutlined, SendOutlined, ReloadOutlined,
  PaperClipOutlined, DeleteOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import mammoth from 'mammoth/mammoth.browser';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import ReportPreviewModal from '../components/ReportPreviewModal.jsx';
import {
  getReportRouting, getReportTypes, downloadReportTemplate, submitReport, listReports,
  REPORT_STATUS_CONFIG,
} from '../services/reportService';

const { Text } = Typography;
const { Dragger } = Upload;

/**
 * "Báo cáo" — MỘT trang duy nhất cho mọi role tham gia báo cáo:
 *   • Tạo & gửi báo cáo (chọn nơi nhận + tải template + upload + xem trước + gửi)
 *     — cả 3 phần hiển thị cùng lúc, KHÔNG bắt đi theo từng bước.
 *   • Xem "Báo cáo gửi đến tôi" và "Báo cáo tôi đã gửi".
 *
 * props: role (mã role, tô header), description
 */
export default function ReportComposePage({ role, description }) {
  const me = JSON.parse(localStorage.getItem('user') || '{}');
  const myRole = me.role;
  const myStaffId = me.staffId ? Number(me.staffId) : null;

  // ── Form tạo báo cáo ──
  const [routes, setRoutes] = useState([]);
  const [reportTypes, setReportTypes] = useState([]); // [{ reportTypeId, code, name }]
  const [recipientRole, setRecipientRole] = useState(undefined);
  const [reportTypeId, setReportTypeId] = useState(undefined);
  const [period, setPeriod] = useState(dayjs());
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [file, setFile] = useState(null);
  const [previewHtml, setPreviewHtml] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // ── Danh sách báo cáo ──
  const [all, setAll] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [previewId, setPreviewId] = useState(null);

  const periodStr = period ? period.format('YYYY-MM') : '';
  const selectedRoute = routes.find((r) => r.recipientRole === recipientRole);
  const canSend = routes.length > 0;

  const incoming = all.filter((r) => r.recipientRole && r.recipientRole === myRole);
  const sent = myStaffId ? all.filter((r) => Number(r.senderStaffId) === myStaffId) : [];

  const loadRouting = useCallback(async () => {
    try {
      const data = await getReportRouting();
      setRoutes(Array.isArray(data) ? data : []);
    } catch { /* role không gửi được thì để trống, vẫn xem list bình thường */ }
  }, []);

  const loadTypes = useCallback(async () => {
    try {
      const data = await getReportTypes();
      setReportTypes(Array.isArray(data) ? data : []);
    } catch { /* không lấy được danh mục thì để trống, dropdown loại sẽ rỗng */ }
  }, []);

  // Khi đổi nơi nhận: gợi ý sẵn loại báo cáo khớp tuyến định tuyến (theo typeCode),
  // nhưng người gửi vẫn đổi được sang loại khác trong danh mục Admin cấu hình.
  const onChangeRecipient = (value) => {
    setRecipientRole(value);
    const route = routes.find((r) => r.recipientRole === value);
    const match = route && reportTypes.find((t) => t.code === route.typeCode);
    if (match) setReportTypeId(match.reportTypeId);
  };

  const loadList = useCallback(async () => {
    setLoadingList(true);
    try {
      const data = await listReports();
      setAll(Array.isArray(data) ? data : (data?.content ?? []));
    } catch {
      message.error('Không tải được danh sách báo cáo.');
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => { loadRouting(); loadTypes(); loadList(); }, [loadRouting, loadTypes, loadList]);

  const handleDownloadTemplate = async () => {
    if (!recipientRole) { message.warning('Chọn nơi nhận báo cáo trước.'); return; }
    setDownloading(true);
    try {
      await downloadReportTemplate(recipientRole, periodStr);
      message.success('Đã tải template. Mở bằng Word, điền nhận định rồi tải lên bên phải.');
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tạo được template.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePreview = async () => {
    if (!file) { message.warning('Chọn file .docx đã điền để xem trước.'); return; }
    setRendering(true);
    try {
      const buf = await file.arrayBuffer();
      const res = await mammoth.convertToHtml({ arrayBuffer: buf });
      setPreviewHtml(res.value || '<p><i>(Báo cáo trống)</i></p>');
    } catch {
      message.error('Không đọc được file. Hãy chắc chắn đây là file Word (.docx).');
    } finally {
      setRendering(false);
    }
  };

  const handleSubmit = async () => {
    if (!recipientRole) { message.warning('Chọn nơi nhận báo cáo.'); return; }
    if (reportTypes.length > 0 && !reportTypeId) { message.warning('Chọn loại báo cáo.'); return; }
    if (!file) { message.warning('Tải lên file .docx đã điền.'); return; }
    setSubmitting(true);
    try {
      await submitReport({ recipientRole, period: periodStr, title, note, reportTypeId, file });
      message.success('Đã gửi báo cáo. Trạng thái: Chờ Director duyệt.');
      setRecipientRole(undefined); setReportTypeId(undefined); setTitle(''); setNote('');
      setFile(null); setPreviewHtml(''); setPeriod(dayjs());
      loadList();
    } catch (err) {
      message.error(err?.response?.data?.message
        || 'Gửi báo cáo thất bại — kiểm tra lại nội dung file.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Cột bảng ──
  const baseCols = [
    { title: 'Tiêu đề', dataIndex: 'title', key: 'title', ellipsis: true,
      render: (v, r) => v || r.typeName || '—' },
    { title: 'Loại', dataIndex: 'typeName', key: 'typeName', width: 200, ellipsis: true,
      render: (v) => v || '—' },
    { title: 'Kỳ', dataIndex: 'reportPeriod', key: 'reportPeriod', width: 90, align: 'center',
      render: (v) => v || '—' },
    { title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 120, align: 'center',
      render: (s) => {
        const c = REPORT_STATUS_CONFIG[s] || { color: 'default', label: s };
        return <Tag color={c.color}>{c.label}</Tag>;
      } },
    { title: 'Ngày', dataIndex: 'createdAt', key: 'createdAt', width: 110, align: 'center',
      render: (v) => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    { title: '', key: 'action', width: 80, align: 'center', fixed: 'right',
      render: (_, r) => r.fileAvailable
        ? <Button size="small" icon={<EyeOutlined />} onClick={() => setPreviewId(r.reportId)}>Xem</Button>
        : <Text type="secondary">—</Text> },
  ];
  const incomingCols = [
    baseCols[0],
    { title: 'Người gửi', dataIndex: 'senderName', key: 'senderName', width: 150, ellipsis: true,
      render: (v) => v || '—' },
    ...baseCols.slice(1),
  ];
  const sentCols = [
    baseCols[0],
    { title: 'Gửi cho', dataIndex: 'recipientRoleName', key: 'recipientRoleName', width: 150,
      align: 'center', render: (v) => v || '—' },
    ...baseCols.slice(1),
  ];

  return (
    <div>
      <DashboardHeader role={role || myRole} description={description || 'Xem và gửi báo cáo định kỳ'} />

      {/* ── TẠO BÁO CÁO — cả 3 phần trên cùng một trang ── */}
      <Card title="Tạo & gửi báo cáo" style={{ marginBottom: 16 }}>
        {!canSend ? (
          <Alert type="info" showIcon
            message="Vai trò của bạn hiện không cấu hình gửi báo cáo — bạn vẫn xem được các báo cáo bên dưới." />
        ) : (
          <>
            <Row gutter={24}>
              <Col xs={24} md={8}>
                <Text strong>1. Gửi báo cáo cho</Text>
                <Select
                  style={{ width: '100%', marginTop: 6 }}
                  placeholder="Chọn vai trò nhận…"
                  value={recipientRole}
                  onChange={onChangeRecipient}
                  options={routes.map((r) => ({ value: r.recipientRole, label: r.recipientRoleName }))}
                />
                <div style={{ marginTop: 10 }}>
                  <Text strong>Loại báo cáo</Text>
                  <Select
                    style={{ width: '100%', marginTop: 6 }}
                    placeholder={reportTypes.length ? 'Chọn loại báo cáo…' : 'Chưa có loại báo cáo nào'}
                    value={reportTypeId}
                    onChange={setReportTypeId}
                    disabled={reportTypes.length === 0}
                    showSearch
                    optionFilterProp="label"
                    options={reportTypes.map((t) => ({ value: t.reportTypeId, label: t.name }))}
                  />
                  <Text type="secondary" style={{ display: 'block', marginTop: 4, fontSize: 12 }}>
                    Danh mục loại báo cáo do Admin cấu hình.
                  </Text>
                </div>
                <div style={{ marginTop: 10 }}>
                  <Text strong>Kỳ báo cáo</Text>
                  <DatePicker picker="month" value={period} onChange={setPeriod}
                    style={{ width: '100%', marginTop: 6 }} format="MM/YYYY" allowClear={false} />
                </div>
                <div style={{ marginTop: 10 }}>
                  <Text strong>Tiêu đề (tuỳ chọn)</Text>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)}
                    placeholder={selectedRoute?.typeName || 'Tiêu đề báo cáo'} style={{ marginTop: 6 }} />
                </div>
                {selectedRoute && (
                  <Alert style={{ marginTop: 10 }} type="info" showIcon
                    message={<>Loại: <Text strong>{selectedRoute.typeName}</Text></>} />
                )}
                <Button type="default" icon={<DownloadOutlined />} loading={downloading}
                  disabled={!recipientRole} onClick={handleDownloadTemplate}
                  style={{ marginTop: 12, width: '100%' }}>
                  Tải template (.docx)
                </Button>
              </Col>

              <Col xs={24} md={8}>
                <Text strong>2. Tải lên file đã điền</Text>
                <div style={{ marginTop: 6, height: 150 }}>
                  <Dragger
                    accept=".docx" maxCount={1} multiple={false}
                    showUploadList={false}
                    beforeUpload={(f) => { setFile(f); setPreviewHtml(''); return false; }}
                  >
                    <p className="ant-upload-drag-icon" style={{ marginBottom: 4 }}><InboxOutlined /></p>
                    <p className="ant-upload-text">Kéo thả / chọn file .docx</p>
                  </Dragger>
                </div>
                {file && (
                  <div style={{
                    marginTop: 10, display: 'flex', alignItems: 'center', gap: 8,
                    border: '1px solid var(--prms-border)', borderRadius: 6, padding: '6px 10px',
                  }}>
                    <PaperClipOutlined style={{ color: '#1677ff' }} />
                    <Text ellipsis style={{ flex: 1 }} title={file.name}>{file.name}</Text>
                    <Button size="small" type="primary" ghost icon={<EyeOutlined />}
                      loading={rendering} onClick={handlePreview}>Xem trước</Button>
                    <Button size="small" danger type="text" icon={<DeleteOutlined />}
                      onClick={() => { setFile(null); setPreviewHtml(''); }} />
                  </div>
                )}
              </Col>

              <Col xs={24} md={8}>
                <Text strong>3. Ghi chú & Gửi</Text>
                <Input.TextArea rows={4} value={note} onChange={(e) => setNote(e.target.value)}
                  placeholder="Ghi chú ngắn gửi kèm cho người duyệt (tuỳ chọn)…"
                  style={{ marginTop: 6 }} />
                <Button type="primary" icon={<SendOutlined />} loading={submitting}
                  disabled={!recipientRole || !file}
                  onClick={handleSubmit} style={{ marginTop: 12, width: '100%' }}>
                  Gửi báo cáo
                </Button>
                <Text type="secondary" style={{ display: 'block', marginTop: 6, fontSize: 12 }}>
                  Nên bấm “Xem trước” để kiểm tra nội dung trước khi gửi.
                </Text>
              </Col>
            </Row>

            {previewHtml && (
              <>
                <Divider>Xem trước nội dung</Divider>
                <div
                  style={{
                    maxHeight: '46vh', overflowY: 'auto', padding: '16px 20px',
                    border: '1px solid var(--prms-border-light)', borderRadius: 8, background: 'var(--prms-surface)', lineHeight: 1.6,
                  }}
                  dangerouslySetInnerHTML={{ __html: previewHtml }}
                />
              </>
            )}
          </>
        )}
      </Card>

      {/* ── XEM BÁO CÁO ── */}
      <Card
        title="Báo cáo"
        extra={<Button icon={<ReloadOutlined />} onClick={loadList} loading={loadingList}>Làm mới</Button>}
      >
        <Tabs
          defaultActiveKey="incoming"
          items={[
            {
              key: 'incoming',
              label: `Gửi đến tôi (${incoming.length})`,
              children: (
                <Table rowKey="reportId" size="small" columns={incomingCols} dataSource={incoming}
                  loading={loadingList} scroll={{ x: 900 }}
                  locale={{ emptyText: <Empty description="Chưa có báo cáo gửi đến bạn" /> }} />
              ),
            },
            {
              key: 'sent',
              label: `Tôi đã gửi (${sent.length})`,
              children: (
                <Table rowKey="reportId" size="small" columns={sentCols} dataSource={sent}
                  loading={loadingList} scroll={{ x: 900 }}
                  locale={{ emptyText: <Empty description="Bạn chưa gửi báo cáo nào" /> }} />
              ),
            },
          ]}
        />
      </Card>

      <ReportPreviewModal
        open={previewId != null}
        reportId={previewId}
        onClose={() => setPreviewId(null)}
      />
    </div>
  );
}
