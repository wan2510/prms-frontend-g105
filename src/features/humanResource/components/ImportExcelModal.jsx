import { useState } from 'react';
import { Modal, Button, Upload, Table, Tag, Alert, Space, Steps, Statistic, Row, Col, message } from 'antd';
import {
  DownloadOutlined, InboxOutlined, FileExcelOutlined,
} from '@ant-design/icons';
import {
  downloadImportTemplate, importStaff, saveBlob,
} from '../services/hrStaffService';

const { Dragger } = Upload;

/**
 * UC-14 (Import List Staff) — thin client.
 *
 * Toàn bộ parse/validate/duplicate-check/dictionary-check nằm ở Backend:
 *   1. Tải template:            GET  /hr/staff/import/template
 *   2. Upload file gốc (preview): POST /hr/staff/import?dryRun=true  (multipart)
 *   3. Backend trả preview + lỗi từng dòng + thống kê -> FE chỉ hiển thị
 *   4. Người dùng xác nhận:      POST /hr/staff/import?dryRun=false
 *
 * FE không còn chứa bất kỳ business rule import nào.
 */
function ImportExcelModal({ open, onClose, onImported }) {
  const [step, setStep] = useState(0); // 0: upload, 1: preview, 2: done
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null); // StaffImportResultDto (dryRun)
  const [result, setResult] = useState(null);   // StaffImportResultDto (confirmed)

  const reset = () => {
    setStep(0);
    setBusy(false);
    setFile(null);
    setPreview(null);
    setResult(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleDownloadTemplate = async () => {
    try {
      const blob = await downloadImportTemplate();
      saveBlob(blob, 'staff-import-template.csv');
    } catch {
      message.error('Không tải được file mẫu từ hệ thống.');
    }
  };

  // Bước preview: Backend validate toàn bộ, KHÔNG lưu gì (dryRun=true)
  const handleFile = async (selected) => {
    setBusy(true);
    try {
      const res = await importStaff(selected, true);
      setFile(selected);
      setPreview(res);
      setStep(1);
    } catch (err) {
      message.error(err?.response?.data?.message || 'File không hợp lệ. Vui lòng dùng đúng file mẫu.');
    } finally {
      setBusy(false);
    }
    return false; // chặn antd Upload tự gửi request riêng
  };

  // Bước xác nhận: Backend lưu các dòng hợp lệ (dryRun=false, per-row atomic)
  const handleConfirmImport = async () => {
    setBusy(true);
    try {
      const res = await importStaff(file, false);
      setResult(res);
      setStep(2);
      onImported?.();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Import thất bại, vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  };

  const errorColumns = [
    { title: 'Dòng', dataIndex: 'row', width: 70 },
    { title: 'Mã NV', dataIndex: 'employeeCode', width: 110, render: (v) => v || '—' },
    {
      title: 'Lỗi (Backend trả về)', dataIndex: 'error',
      render: (v) => <span style={{ color: '#ff4d4f', fontSize: 12 }}>{v}</span>,
    },
  ];

  const renderStats = (data, isPreview) => (
    <>
      <Row gutter={16} style={{ marginBottom: 12 }}>
        <Col span={6}><Statistic title="Tổng dòng" value={data.totalRows} /></Col>
        <Col span={6}><Statistic title={isPreview ? 'Sẽ tạo mới' : 'Đã tạo mới'} value={data.createdCount} valueStyle={{ color: '#52c41a' }} /></Col>
        <Col span={6}><Statistic title={isPreview ? 'Sẽ cập nhật' : 'Đã cập nhật'} value={data.updatedCount} valueStyle={{ color: '#1677ff' }} /></Col>
        <Col span={6}><Statistic title={isPreview ? 'Dòng lỗi (bỏ qua)' : 'Dòng lỗi (đã bỏ qua)'} value={data.failedCount} valueStyle={{ color: data.failedCount ? '#ff4d4f' : undefined }} /></Col>
      </Row>
      {data.failedCount > 0 && (
        <>
          <Alert
            style={{ marginBottom: 12 }}
            type="warning"
            showIcon
            message={isPreview
              ? 'Các dòng lỗi sẽ bị bỏ qua khi xác nhận import'
              : 'Các dòng lỗi đã bị bỏ qua'}
            description="Sửa các dòng bên dưới trong file Excel/CSV rồi import lại nếu cần bổ sung."
          />
          <Table
            dataSource={data.errors}
            columns={errorColumns}
            rowKey="row"
            size="small"
            pagination={{ pageSize: 8 }}
            scroll={{ y: 260 }}
          />
        </>
      )}
    </>
  );

  const okRows = preview ? preview.createdCount + preview.updatedCount : 0;

  return (
    <Modal
      title={<><FileExcelOutlined style={{ color: '#13c2c2', marginRight: 8 }} />Import nhân viên từ Excel/CSV</>}
      open={open}
      onCancel={handleClose}
      width={step === 0 ? 560 : 800}
      footer={
        step === 0
          ? [<Button key="cancel" onClick={handleClose}>Đóng</Button>]
          : step === 1
            ? [
                <Button key="back" onClick={reset} disabled={busy}>Chọn lại file</Button>,
                <Button key="cancel" onClick={handleClose} disabled={busy}>Hủy</Button>,
                <Button
                  key="confirm" type="primary" loading={busy} disabled={okRows === 0}
                  onClick={handleConfirmImport}
                >
                  Xác nhận Import ({okRows} dòng hợp lệ)
                </Button>,
              ]
            : [<Button key="done" type="primary" onClick={handleClose}>Đóng</Button>]
      }
      destroyOnClose
    >
      <Steps
        size="small"
        current={step}
        items={[{ title: 'Tải file' }, { title: 'Kiểm tra (Backend)' }, { title: 'Kết quả' }]}
        style={{ marginBottom: 20 }}
      />

      {step === 0 && (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Alert
            type="info"
            showIcon
            message="Quy trình import"
            description="Tải file mẫu → điền thông tin nhân viên → upload lại. Hệ thống (Backend) sẽ kiểm tra toàn bộ dữ liệu và hiển thị kết quả trước khi bạn xác nhận."
          />
          <Button icon={<DownloadOutlined />} onClick={handleDownloadTemplate} block>
            Tải mẫu import (từ hệ thống)
          </Button>
          <Dragger
            accept=".xlsx,.csv"
            multiple={false}
            showUploadList={false}
            beforeUpload={handleFile}
            disabled={busy}
          >
            <p className="ant-upload-drag-icon"><InboxOutlined /></p>
            <p className="ant-upload-text">
              {busy ? 'Đang gửi file lên hệ thống kiểm tra...' : 'Kéo thả file vào đây, hoặc bấm để chọn file'}
            </p>
            <p className="ant-upload-hint" style={{ fontSize: 12, color: '#999' }}>
              Chấp nhận .xlsx / .csv theo đúng file mẫu
            </p>
          </Dragger>
        </Space>
      )}

      {step === 1 && preview && (
        <>
          <Space style={{ marginBottom: 12 }} wrap>
            <Tag color="default">{file?.name}</Tag>
            <Tag color="processing">Kết quả kiểm tra từ Backend — chưa có dữ liệu nào được lưu</Tag>
          </Space>
          {renderStats(preview, true)}
        </>
      )}

      {step === 2 && result && (
        <>
          <Alert
            style={{ marginBottom: 12 }}
            type={result.failedCount === 0 ? 'success' : 'warning'}
            showIcon
            message={`Import hoàn tất: ${result.createdCount} tạo mới, ${result.updatedCount} cập nhật${result.failedCount ? `, ${result.failedCount} dòng bị bỏ qua` : ''}.`}
            description="Tài khoản mới được tạo với mật khẩu tạm sinh ngẫu nhiên — dùng chức năng “Xuất tài khoản nhân viên mới” để bàn giao danh sách."
          />
          {renderStats(result, false)}
        </>
      )}
    </Modal>
  );
}

export default ImportExcelModal;
