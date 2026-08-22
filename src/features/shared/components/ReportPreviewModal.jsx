import { useState, useEffect } from 'react';
import { Modal, Spin, Alert, Button, Space } from 'antd';
import mammoth from 'mammoth/mammoth.browser';
import {
  getReportPreviewPdf, getReportFile, triggerDownload,
} from '../services/reportService';

/**
 * Xem trước một báo cáo ĐÃ NỘP. Ưu tiên bản PDF do server sinh (đúng bố cục Word);
 * nếu môi trường backend không có LibreOffice (endpoint /preview trả 404) thì tự
 * fallback render file .docx ngay trong trình duyệt bằng mammoth (docx → HTML).
 *
 * props: open, reportId, title, onClose
 */
export default function ReportPreviewModal({ open, reportId, title, onClose }) {
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState(null);   // 'pdf' | 'html' | 'error'
  const [pdfUrl, setPdfUrl] = useState(null);
  const [html, setHtml] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!open || reportId == null) return;
    let revoked = null;
    setLoading(true); setMode(null); setErr(''); setHtml(''); setPdfUrl(null);

    (async () => {
      // 1) Thử PDF preview do server sinh.
      try {
        const pdf = await getReportPreviewPdf(reportId);
        const url = URL.createObjectURL(pdf);
        revoked = url;
        setPdfUrl(url); setMode('pdf');
        return;
      } catch {
        /* 404 = không có PDF → fallback docx */
      }
      // 2) Fallback: tải .docx và render bằng mammoth.
      try {
        const docx = await getReportFile(reportId);
        const buf = await docx.arrayBuffer();
        const res = await mammoth.convertToHtml({ arrayBuffer: buf });
        setHtml(res.value || '<p><i>(Báo cáo trống)</i></p>'); setMode('html');
      } catch {
        setErr('Không tải được nội dung báo cáo.'); setMode('error');
      }
    })().finally(() => setLoading(false));

    return () => { if (revoked) URL.revokeObjectURL(revoked); };
  }, [open, reportId]);

  const downloadDocx = async () => {
    try {
      const docx = await getReportFile(reportId);
      triggerDownload(docx, `report_${reportId}.docx`);
    } catch { /* nút phụ, im lặng nếu lỗi */ }
  };

  return (
    <Modal
      open={open}
      title={title || 'Xem trước báo cáo'}
      onCancel={onClose}
      width={860}
      footer={
        <Space>
          <Button onClick={downloadDocx}>Tải file .docx</Button>
          <Button type="primary" onClick={onClose}>Đóng</Button>
        </Space>
      }
    >
      {loading && <div style={{ textAlign: 'center', padding: 48 }}><Spin /></div>}
      {!loading && mode === 'error' && <Alert type="error" showIcon message={err} />}
      {!loading && mode === 'pdf' && (
        <iframe title="report-pdf" src={pdfUrl} style={{ width: '100%', height: '70vh', border: 'none' }} />
      )}
      {!loading && mode === 'html' && (
        <div
          style={{
            maxHeight: '70vh', overflowY: 'auto', padding: '16px 20px',
            border: '1px solid var(--prms-border-light)', borderRadius: 8, background: 'var(--prms-surface)',
            lineHeight: 1.6,
          }}
          // Nội dung do mammoth sinh từ file .docx của chính người dùng (không phải HTML tuỳ ý bên ngoài).
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}
    </Modal>
  );
}
