import { useState, useEffect, useCallback } from 'react';
import {
  Card, Row, Col, Form, Input, InputNumber, Button, Table, Tag, Space,
  Alert, message, Statistic, Tooltip, Typography, Divider,
} from 'antd';
import {
  CloudOutlined, ApiOutlined, SaveOutlined, SyncOutlined,
  CheckCircleOutlined, CloseCircleOutlined, LinkOutlined, ReloadOutlined,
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

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cfg, maps, items] = await Promise.allSettled([
        systemConfigService.get(),
        systemConfigService.getProjectMappings(),
        systemConfigService.getSyncedItems(),
      ]);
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
  }, [form]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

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
          System Config — Azure DevOps
        </h2>
        <p style={{ margin: '4px 0 0', color: '#888', fontSize: 13 }}>
          Cấu hình tích hợp Azure DevOps và giám sát đồng bộ dữ liệu dự án (SCR-53).
        </p>
      </div>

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
                rules={[{ required: true, whitespace: true, message: 'Nhập tên organization' }, { max: 200 }]}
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
