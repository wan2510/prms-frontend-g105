import { useState, useEffect, useCallback } from 'react';
import {
  Card, Row, Col, Form, Input, InputNumber, Button, Table, Tag, Space,
  Alert, message, Statistic, Tooltip, Typography, Divider,
} from 'antd';
import {
  CloudOutlined, ApiOutlined, SaveOutlined, SyncOutlined,
  CheckCircleOutlined, CloseCircleOutlined, LinkOutlined, ReloadOutlined,
  ThunderboltOutlined, WarningOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { systemConfigService } from '../../../services/adminService';

const { Text } = Typography;

// SCR-53 — System Config (UC-30/UC-47, FT-32/33/63). Admin only.
// FDS: API config form (org URL, PAT masked, sync interval) + Test Connection
// + Project mapping list (read-only) + Sync status cards + Synced data table
// + Manual Sync.
const SYNC_STATUS_CONFIG = {
  SUCCESS: { color: 'success', label: 'Thành công' },
  PARTIAL: { color: 'warning', label: 'Một phần lỗi' },
  FAILED:  { color: 'error',   label: 'Thất bại' },
};

const AZURE_SYNC_TAG = {
  SYNCED:     { color: 'success', label: 'Đã đồng bộ' },
  NOT_SYNCED: { color: 'default', label: 'Chưa đồng bộ' },
  FAILED:     { color: 'error',   label: 'Lỗi đồng bộ' },
};

export default function SystemConfigPage() {
  const [config,   setConfig]   = useState(null);
  const [mappings, setMappings] = useState([]);
  const [synced,   setSynced]   = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [testing,  setTesting]  = useState(false);
  const [syncing,  setSyncing]  = useState(false);
  const [testResult, setTestResult] = useState(null); // { type, message }
  const [form] = Form.useForm();

  // Tham số mô hình tính effort — lưu cùng bảng cấu hình nhưng là biểu mẫu riêng.
  const [effort, setEffort] = useState(null);
  const [effortSaving, setEffortSaving] = useState(false);
  const [effortForm] = Form.useForm();

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cfg, maps, items, eff] = await Promise.allSettled([
        systemConfigService.get(),
        systemConfigService.getProjectMappings(),
        systemConfigService.getSyncedItems(),
        systemConfigService.getEffort(),
      ]);
      if (eff.status === 'fulfilled' && eff.value) {
        setEffort(eff.value);
        effortForm.setFieldsValue({
          standardHoursPerDay: eff.value.standardHoursPerDay,
          overAllocationThreshold: eff.value.overAllocationThreshold,
          planningHorizonDays: eff.value.planningHorizonDays,
        });
      }
      if (cfg.status === 'fulfilled') {
        setConfig(cfg.value);
        form.setFieldsValue({
          organization: cfg.value?.organization,
          apiVersion: cfg.value?.apiVersion,
          syncIntervalMinutes: cfg.value?.syncIntervalMinutes,
          pat: undefined, // không bao giờ prefill PAT
        });
      }
      setMappings(maps.status === 'fulfilled' && Array.isArray(maps.value) ? maps.value : []);
      setSynced(items.status === 'fulfilled' && Array.isArray(items.value) ? items.value : []);
    } finally {
      setLoading(false);
    }
  }, [form, effortForm]);

  // Hoãn sang microtask thay vì gọi setState ngay trong thân effect (React cảnh
  // báo set-state-in-effect); cờ isMounted chặn setState sau khi rời trang.
  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(() => { if (isMounted) fetchAll(); });
    return () => { isMounted = false; };
  }, [fetchAll]);

  // ── save config ───────────────────────────────────────────────
  const submitSave = async (vals) => {
    setSaving(true);
    try {
      const cfg = await systemConfigService.save({
        organization: vals.organization,
        pat: vals.pat || undefined, // trống = giữ token cũ
        apiVersion: vals.apiVersion || undefined,
        syncIntervalMinutes: vals.syncIntervalMinutes ?? undefined,
      });
      setConfig(cfg);
      form.setFieldsValue({ pat: undefined });
      message.success('Đã lưu cấu hình Azure DevOps.');
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lưu cấu hình thất bại.');
    } finally {
      setSaving(false);
    }
  };

  // ── lưu tham số mô hình effort ────────────────────────────────
  const submitEffort = async (vals) => {
    setEffortSaving(true);
    try {
      const res = await systemConfigService.saveEffort({
        standardHoursPerDay: vals.standardHoursPerDay,
        overAllocationThreshold: vals.overAllocationThreshold,
        planningHorizonDays: vals.planningHorizonDays,
      });
      setEffort(res);
      message.success('Đã lưu. Mọi %effort trong hệ thống tính lại theo tham số mới ngay lập tức.');
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lưu tham số thất bại.');
    } finally {
      setEffortSaving(false);
    }
  };

  /** Trả ba ô về đúng mặc định của bản triển khai (chưa lưu, người dùng vẫn phải bấm Lưu). */
  const resetEffortToDefault = () => {
    if (!effort) return;
    effortForm.setFieldsValue({
      standardHoursPerDay: effort.defaultStandardHours,
      overAllocationThreshold: effort.defaultThreshold,
      planningHorizonDays: effort.defaultHorizonDays,
    });
  };

  // ── test connection (dùng giá trị đang nhập trên form) ────────
  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const vals = form.getFieldsValue();
      const res = await systemConfigService.testConnection({
        organization: vals.organization || undefined,
        pat: vals.pat || undefined, // trống = test bằng PAT đã lưu
      });
      setTestResult({ type: 'success', message: res?.message || 'Kết nối thành công.' });
    } catch (err) {
      setTestResult({
        type: 'error',
        message: err?.response?.data?.message || 'Kết nối Azure DevOps thất bại.',
      });
    } finally {
      setTesting(false);
    }
  };

  // ── manual sync ───────────────────────────────────────────────
  const handleSync = async () => {
    setSyncing(true);
    try {
      const cfg = await systemConfigService.manualSync();
      setConfig(cfg);
      message.success(cfg?.lastSyncMessage || 'Đã chạy đồng bộ.');
      const items = await systemConfigService.getSyncedItems().catch(() => []);
      setSynced(Array.isArray(items) ? items : []);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Đồng bộ thất bại.');
    } finally {
      setSyncing(false);
    }
  };

  const syncCfg = SYNC_STATUS_CONFIG[config?.lastSyncStatus] ?? null;

  const mappingColumns = [
    { title: 'Dự án PRMS', dataIndex: 'projectName', key: 'projectName',
      render: (v) => <Text strong>{v}</Text> },
    { title: 'PM phụ trách', dataIndex: 'ownerPmName', key: 'ownerPmName', render: (v) => v || '—' },
    {
      title: 'Azure Project Id', dataIndex: 'azureDevopsProjectId', key: 'azure',
      render: (v) => v
        ? <Space size={4}><LinkOutlined style={{ color: '#0078d4' }} /><Text code style={{ fontSize: 11 }}>{v}</Text></Space>
        : <Tag color="default">Chưa liên kết</Tag>,
    },
  ];

  const syncedColumns = [
    { title: 'Công việc', dataIndex: 'title', key: 'title', render: (v) => <Text strong>{v}</Text> },
    { title: 'Dự án', dataIndex: 'projectName', key: 'projectName', width: 170 },
    {
      title: 'Azure WI', dataIndex: 'azureWorkItemId', key: 'azureWorkItemId', width: 100,
      render: (v) => <Text code>#{v}</Text>,
    },
    {
      title: 'Trạng thái sync', dataIndex: 'azureSyncStatus', key: 'azureSyncStatus', width: 130,
      render: (s) => {
        const cfg = AZURE_SYNC_TAG[s] ?? { color: 'default', label: s };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      },
    },
    {
      title: 'Cập nhật', dataIndex: 'updatedAt', key: 'updatedAt', width: 150,
      render: (v) => v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—',
    },
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
          <CloudOutlined style={{ marginRight: 8, color: '#0078d4' }} />
          Cấu hình hệ thống
        </h2>
        <p style={{ margin: '4px 0 0', color: 'var(--prms-text-secondary)', fontSize: 13 }}>
          Tham số của mô hình tính effort và cấu hình tích hợp Azure DevOps.
        </p>
      </div>

      {/* ── Tham số mô hình tính effort ──────────────────────────────────
          Đặt LÊN TRÊN khối Azure vì ba con số này chi phối mọi màn hình tải việc
          của cả bảy vai trò, còn Azure chỉ là tích hợp tuỳ chọn. */}
      <Card
        style={{ marginBottom: 16 }}
        title={
          <span>
            <ThunderboltOutlined style={{ marginRight: 8, color: '#185FA5' }} />
            Tham số mô hình tính effort
          </span>
        }
        extra={effort && (
          <Tag color={effort.fromDatabase ? 'blue' : 'default'}>
            {effort.fromDatabase ? 'Đang dùng cấu hình của Admin' : 'Đang dùng mặc định hệ thống'}
          </Tag>
        )}
        loading={loading}
      >
        <Alert
          type="info" showIcon style={{ marginBottom: 16 }}
          message="Công thức: %effort = số giờ kế hoạch ÷ (số ngày công × số giờ chuẩn một ngày) × 100"
          description="Số giờ chuẩn chính là MẪU SỐ của công thức. Đổi giá trị này sẽ làm mọi %effort đang có trong hệ thống thay đổi theo ngay lập tức — hạ từ 8 xuống 4 sẽ nhân đôi phần trăm của mọi công việc và có thể đẩy hàng loạt nhân sự sang trạng thái quá tải."
        />

        <Form form={effortForm} layout="vertical" onFinish={submitEffort}>
          <Row gutter={16}>
            <Col xs={24} md={8}>
              <Form.Item
                name="standardHoursPerDay"
                label="Số giờ chuẩn một ngày công"
                tooltip="Số 8 trong công thức. Cho phép số lẻ: 7,5 hay 8,75 giờ/ngày."
                extra={effort ? `Mặc định hệ thống: ${effort.defaultStandardHours} giờ` : undefined}
                rules={[
                  { required: true, message: 'Nhập số giờ chuẩn' },
                  { type: 'number', min: 1, max: 24, message: 'Từ 1 đến 24 giờ' },
                ]}
              >
                {/* step 0.25 + decimalSeparator "," để nhập được 8,5 / 8,75 giờ/ngày. */}
                <InputNumber min={1} max={24} step={0.25} precision={2} decimalSeparator=","
                  style={{ width: '100%' }} addonAfter="giờ/ngày" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                name="overAllocationThreshold"
                label="Ngưỡng quá tải"
                tooltip="Vượt ngưỡng này thì hệ thống coi là quá tải và sinh xung đột phân bổ."
                extra={effort ? `Mặc định hệ thống: ${effort.defaultThreshold}%` : undefined}
                rules={[
                  { required: true, message: 'Nhập ngưỡng quá tải' },
                  { type: 'number', min: 50, max: 200, message: 'Từ 50% đến 200%' },
                ]}
              >
                <InputNumber min={50} max={200} style={{ width: '100%' }} addonAfter="%" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                name="planningHorizonDays"
                label="Cửa sổ lập kế hoạch"
                tooltip="Đỉnh tải được tính trong khoảng từ hôm nay đến bấy nhiêu ngày tới."
                extra={effort ? `Mặc định hệ thống: ${effort.defaultHorizonDays} ngày` : undefined}
                rules={[
                  { required: true, message: 'Nhập độ dài cửa sổ' },
                  { type: 'number', min: 7, max: 730, message: 'Từ 7 đến 730 ngày' },
                ]}
              >
                <InputNumber min={7} max={730} style={{ width: '100%' }} addonAfter="ngày" />
              </Form.Item>
            </Col>
          </Row>

          <Space>
            <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={effortSaving}>
              Lưu tham số
            </Button>
            <Button icon={<ReloadOutlined />} onClick={resetEffortToDefault} disabled={!effort}>
              Điền lại giá trị mặc định
            </Button>
            <Text type="secondary" style={{ fontSize: 12 }}>
              <WarningOutlined /> Có hiệu lực ngay, không cần khởi động lại máy chủ.
            </Text>
          </Space>
        </Form>
      </Card>

      {/* Sync status cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic
              title="Kết nối"
              value={config?.configured ? 'Connected' : 'Chưa cấu hình'}
              prefix={config?.configured
                ? <CheckCircleOutlined style={{ color: '#52c41a' }} />
                : <CloseCircleOutlined style={{ color: '#ff4d4f' }} />}
              valueStyle={{ fontSize: 18, color: config?.configured ? '#52c41a' : '#ff4d4f' }}
            />
            <Text type="secondary" style={{ fontSize: 11 }}>
              Nguồn: {config?.configSource === 'DATABASE' ? 'DB (Admin cấu hình)'
                : config?.configSource === 'PROPERTIES' ? 'application.properties' : '—'}
            </Text>
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic
              title="Lần sync gần nhất"
              value={config?.lastSyncAt ? dayjs(config.lastSyncAt).format('DD/MM HH:mm') : '—'}
              prefix={<SyncOutlined />}
              valueStyle={{ fontSize: 18 }}
            />
            {syncCfg && <Tag color={syncCfg.color}>{syncCfg.label}</Tag>}
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic
              title="Project đã liên kết"
              value={mappings.filter((m) => m.azureDevopsProjectId).length}
              suffix={`/ ${mappings.length}`}
              prefix={<LinkOutlined />}
              valueStyle={{ fontSize: 18 }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic
              title="Work item đã đồng bộ"
              value={synced.length}
              prefix={<ApiOutlined />}
              valueStyle={{ fontSize: 18 }}
            />
          </Card>
        </Col>
      </Row>

      {config?.lastSyncMessage && (
        <Alert
          type={config?.lastSyncStatus === 'SUCCESS' ? 'success'
            : config?.lastSyncStatus === 'PARTIAL' ? 'warning' : 'error'}
          message={config.lastSyncMessage}
          showIcon style={{ marginBottom: 16 }}
        />
      )}

      <Row gutter={[16, 16]}>
        {/* API config form */}
        <Col xs={24} lg={10}>
          <Card
            size="small" title={<Space><ApiOutlined />Cấu hình API</Space>}
            extra={config?.updatedBy && (
              <Text type="secondary" style={{ fontSize: 11 }}>
                Sửa bởi {config.updatedBy}{config.updatedAt ? ` — ${dayjs(config.updatedAt).format('DD/MM/YYYY HH:mm')}` : ''}
              </Text>
            )}
          >
            <Form form={form} layout="vertical" onFinish={submitSave}>
              <Form.Item
                name="organization" label="Tổ chức"
                rules={[{ required: true, message: 'Nhập tên organization' }, { max: 200 }]}
                extra="Phần sau https://dev.azure.com/ — VD: g105-prms"
              >
                <Input placeholder="VD: g105-prms" />
              </Form.Item>
              <Form.Item
                name="pat"
                label={
                  <Space>
                    Personal Access Token
                    {config?.patSet && (
                      <Tooltip title="PAT đã lưu — chỉ hiển thị dạng ẩn, không xem lại được">
                        <Tag color="green" style={{ marginLeft: 4 }}>Đã lưu: {config.patMasked}</Tag>
                      </Tooltip>
                    )}
                  </Space>
                }
                rules={[{ max: 512 }]}
                extra="Để trống nếu muốn giữ nguyên token đã lưu."
              >
                <Input.Password placeholder={config?.patSet ? '•••••••• (giữ nguyên nếu bỏ trống)' : 'Nhập PAT'} autoComplete="new-password" />
              </Form.Item>
              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item name="apiVersion" label="Phiên bản API" rules={[{ max: 20 }]}>
                    <Input placeholder="7.1" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="syncIntervalMinutes" label="Sync interval (phút)"
                    extra="Dành cho scheduled sync"
                  >
                    <InputNumber min={5} max={1440} style={{ width: '100%' }} placeholder="60" />
                  </Form.Item>
                </Col>
              </Row>

              {testResult && (
                <Alert type={testResult.type} message={testResult.message} showIcon style={{ marginBottom: 12 }} />
              )}

              <Space>
                <Button icon={<ApiOutlined />} onClick={handleTest} loading={testing}>
                  Kiểm tra kết nối
                </Button>
                <Button type="primary" icon={<SaveOutlined />} htmlType="submit" loading={saving}>
                  Lưu cấu hình
                </Button>
              </Space>
            </Form>
          </Card>

          <Card size="small" title={<Space><LinkOutlined />Project mapping (PRMS ↔ Azure)</Space>} style={{ marginTop: 16 }}>
            <Alert
              type="info" showIcon style={{ marginBottom: 8 }}
              message="Liên kết được PM tự đặt ở màn 'Projects của tôi' (Azure Project Id) — bảng này chỉ để đối chiếu."
            />
            <Table
              rowKey="projectId" columns={mappingColumns} dataSource={mappings}
              size="small" loading={loading} pagination={{ pageSize: 5 }}
              locale={{ emptyText: 'Chưa có dự án nào' }}
            />
          </Card>
        </Col>

        {/* Synced data table */}
        <Col xs={24} lg={14}>
          <Card
            size="small"
            title={<Space><SyncOutlined />Dữ liệu đã đồng bộ từ Azure DevOps</Space>}
            extra={
              <Space>
                <Button icon={<ReloadOutlined />} onClick={fetchAll} loading={loading}>Làm mới</Button>
                <Button
                  type="primary" icon={<SyncOutlined />} onClick={handleSync}
                  loading={syncing} disabled={!config?.configured}
                >
                  Đồng bộ thủ công
                </Button>
              </Space>
            }
          >
            <Table
              rowKey="taskId" columns={syncedColumns} dataSource={synced}
              size="small" loading={loading}
              pagination={{ pageSize: 10, showTotal: (t) => `${t} work item` }}
              rowClassName={(r) => r.azureSyncStatus === 'FAILED' ? 'row-sync-failed' : ''}
              locale={{ emptyText: 'Chưa có dữ liệu đồng bộ — bấm Manual Sync sau khi cấu hình' }}
            />
            <Divider style={{ margin: '8px 0' }} />
            <Text type="secondary" style={{ fontSize: 11 }}>
              Dòng lỗi được tô đỏ để điều tra (FDS SCR-53); lỗi sync được ghi vào System Log (SCR-46).
            </Text>
          </Card>
        </Col>
      </Row>

      <style>{`
        .row-sync-failed td { background: #fff1f0 !important; }
      `}</style>
    </div>
  );
}
