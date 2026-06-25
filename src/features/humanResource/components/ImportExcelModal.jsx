import { useState } from 'react';
import { Modal, Button, Upload, Table, Tag, Alert, Space, Steps, Empty, message } from 'antd';
import {
  DownloadOutlined, InboxOutlined, FileExcelOutlined,
  CheckCircleOutlined, CloseCircleOutlined,
} from '@ant-design/icons';
import {
  downloadStaffTemplate,
  parseStaffExcelFile,
  validateStaffRow,
} from '../utils/staffExcelTemplate';

const { Dragger } = Upload;

const STATUS_TAG = {
  valid:     <Tag icon={<CheckCircleOutlined />} color="success">Hợp lệ</Tag>,
  duplicate: <Tag color="warning">Trùng lặp</Tag>,
  error:     <Tag icon={<CloseCircleOutlined />} color="error">Lỗi</Tag>,
};

function ImportExcelModal({ open, onClose, existingEmployees, onImport }) {
  const [step, setStep] = useState(0); // 0: upload, 1: preview
  const [parsing, setParsing] = useState(false);
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState([]); // { ...parsedRow, status, errors }

  const reset = () => {
    setStep(0);
    setParsing(false);
    setFileName('');
    setRows([]);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFile = async (file) => {
    setParsing(true);
    setFileName(file.name);
    try {
      const parsed = await parseStaffExcelFile(file);
      if (parsed.length === 0) {
        message.warning('File không có dữ liệu nào ở các dòng bên dưới tiêu đề.');
        setParsing(false);
        return false;
      }
      const validated = parsed.map((row) => {
        const { status, errors } = validateStaffRow(row, existingEmployees);
        return { ...row, status, errors };
      });
      setRows(validated);
      setStep(1);
    } catch (err) {
      message.error(err.message || 'Không đọc được file Excel.');
    } finally {
      setParsing(false);
    }
    return false; // ngăn antd Upload tự động gửi request lên server
  };

  const validCount = rows.filter((r) => r.status === 'valid').length;
  const duplicateCount = rows.filter((r) => r.status === 'duplicate').length;
  const errorCount = rows.filter((r) => r.status === 'error').length;

  const handleConfirmImport = () => {
    const validRows = rows.filter((r) => r.status === 'valid');
    onImport(validRows);
    message.success(`Đã import ${validRows.length} nhân viên vào hệ thống.`);
    handleClose();
  };

  const previewColumns = [
    { title: 'Dòng', dataIndex: 'rowIndex', width: 60 },
    { title: 'Họ và tên', dataIndex: 'fullName', width: 150 },
    { title: 'Email', dataIndex: 'email', width: 180 },
    { title: 'Username', dataIndex: 'username', width: 120 },
    { title: 'Team', dataIndex: 'team', width: 110 },
    { title: 'Vai trò HT', dataIndex: 'systemRole', width: 110 },
    {
      title: 'Trạng thái', dataIndex: 'status', width: 110,
      render: (s) => STATUS_TAG[s],
    },
    {
      title: 'Ghi chú', dataIndex: 'errors', width: 220,
      render: (errs) => errs?.length ? (
        <span style={{ color: '#ff4d4f', fontSize: 12 }}>{errs.join('; ')}</span>
      ) : '—',
    },
  ];

  return (
    <Modal
      title={<><FileExcelOutlined style={{ color: '#13c2c2', marginRight: 8 }} />Import nhân viên từ Excel</>}
      open={open}
      onCancel={handleClose}
      width={step === 1 ? 900 : 560}
      footer={
        step === 0
          ? [<Button key="cancel" onClick={handleClose}>Đóng</Button>]
          : [
              <Button key="back" onClick={reset}>Chọn lại file</Button>,
              <Button key="cancel" onClick={handleClose}>Hủy</Button>,
              <Button
                key="confirm" type="primary" disabled={validCount === 0}
                onClick={handleConfirmImport}
              >
                Xác nhận Import ({validCount} bản ghi hợp lệ)
              </Button>,
            ]
      }
      destroyOnClose
    >
      <Steps
        size="small"
        current={step}
        items={[{ title: 'Tải file' }, { title: 'Kiểm tra & Import' }]}
        style={{ marginBottom: 20 }}
      />

      {step === 0 && (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Alert
            type="info"
            showIcon
            message="Quy trình import"
            description="Tải file mẫu → điền thông tin nhân viên theo đúng định dạng → upload lại file đã điền để hệ thống kiểm tra và import."
          />
          <Button icon={<DownloadOutlined />} onClick={downloadStaffTemplate} block>
            Tải mẫu Excel (Download Template)
          </Button>
          <Dragger
            accept=".xlsx,.xls"
            multiple={false}
            showUploadList={false}
            beforeUpload={handleFile}
            disabled={parsing}
          >
            <p className="ant-upload-drag-icon"><InboxOutlined /></p>
            <p className="ant-upload-text">
              {parsing ? 'Đang xử lý file...' : 'Kéo thả file Excel vào đây, hoặc bấm để chọn file'}
            </p>
            <p className="ant-upload-hint" style={{ fontSize: 12, color: '#999' }}>
              Chỉ chấp nhận file .xlsx / .xls theo đúng mẫu đã tải ở trên
            </p>
          </Dragger>
        </Space>
      )}

      {step === 1 && (
        <>
          <Space style={{ marginBottom: 12 }} wrap>
            <Tag color="default">{fileName}</Tag>
            <Tag color="success">{validCount} hợp lệ</Tag>
            <Tag color="warning">{duplicateCount} trùng lặp</Tag>
            <Tag color="error">{errorCount} lỗi</Tag>
          </Space>

          {(duplicateCount > 0 || errorCount > 0) && (
            <Alert
              style={{ marginBottom: 12 }}
              type="warning"
              showIcon
              message="Một số dòng sẽ không được import"
              description="Dòng 'Trùng lặp' (cùng họ tên + team với nhân viên có sẵn) và dòng 'Lỗi' sẽ bị bỏ qua. Sửa lại trong file Excel và import lại nếu cần thêm các dòng này."
            />
          )}

          {rows.length === 0 ? (
            <Empty description="Không có dữ liệu" />
          ) : (
            <Table
              dataSource={rows}
              columns={previewColumns}
              rowKey="rowIndex"
              size="small"
              scroll={{ x: 900, y: 320 }}
              pagination={{ pageSize: 10 }}
              rowClassName={(r) => r.status !== 'valid' ? 'import-row-flagged' : ''}
            />
          )}
        </>
      )}

      <style>{`
        .import-row-flagged td { background: #fffbe6; }
      `}</style>
    </Modal>
  );
}

export default ImportExcelModal;
