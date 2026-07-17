import { useState } from 'react';
import {
  Card, DatePicker, Button, Row, Col, Statistic, Table, Alert, message, Space,
} from 'antd';
import { DownloadOutlined, FileSearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import { getHrReport, exportHrReport, saveBlob } from '../services/hrStaffService';

const { RangePicker } = DatePicker;

// FT-57: "On-demand HR report: staffing changes, recruitment, resignations, training."
// HR tự chọn khoảng thời gian rồi tạo báo cáo ngay (khác báo cáo tuần cần nộp/duyệt của TL/RM/PM).
function HRReportsPage() {
  const [range, setRange] = useState([dayjs().startOf('month'), dayjs().endOf('month')]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    if (!range || range.length !== 2) {
      message.warning('Vui lòng chọn khoảng thời gian.');
      return;
    }
    setLoading(true);
    try {
      const res = await getHrReport(range[0].format('YYYY-MM-DD'), range[1].format('YYYY-MM-DD'));
      setReport(res);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tạo được báo cáo.');
    } finally {
      setLoading(false);
    }
  };

  // UC-40 step 5 — file Excel do Backend sinh (GET /hr/reports/export), FE chỉ tải Blob.
  const handleExport = async () => {
    if (!report) return;
    try {
      const blob = await exportHrReport(report.fromDate, report.toDate);
      saveBlob(blob, `HR_Report_${report.fromDate}_${report.toDate}.xlsx`);
    } catch {
      message.error('Xuất file thất bại, vui lòng thử lại.');
    }
  };

  const changeColumns = (dateLabel) => [
    { title: 'Họ tên', dataIndex: 'fullName', key: 'fullName' },
    { title: 'Team', dataIndex: 'team', key: 'team', render: (v) => v || '—' },
    { title: dateLabel, dataIndex: 'date', key: 'date' },
  ];

  return (
    <div>
      <DashboardHeader role="HR" description="Báo cáo nhân sự (theo yêu cầu)" />
      <Card
        title="Tạo báo cáo HR"
        extra={
          <Space>
            <RangePicker value={range} onChange={setRange} format="DD/MM/YYYY" />
            <Button type="primary" icon={<FileSearchOutlined />} loading={loading} onClick={generate}>
              Tạo báo cáo
            </Button>
            {report && (
              <Button icon={<DownloadOutlined />} onClick={handleExport}>Xuất Excel</Button>
            )}
          </Space>
        }
      >
        {!report ? (
          <Alert type="info" showIcon message="Chọn khoảng thời gian và bấm “Tạo báo cáo” để xem số liệu." />
        ) : (
          <>
            <Row gutter={16} style={{ marginBottom: 24 }}>
              <Col span={8}><Statistic title="Nhân viên mới" value={report.newHiresCount} /></Col>
              <Col span={8}><Statistic title="Nghỉ việc" value={report.resignationsCount} /></Col>
              <Col span={8}>
                <Statistic
                  title="Yêu cầu tuyển dụng (tổng)"
                  value={Object.values(report.recruitmentByStatus || {}).reduce((a, b) => a + b, 0)}
                />
              </Col>
            </Row>

            <Alert
              type="warning" showIcon style={{ marginBottom: 24 }}
              message="Đào tạo (Training)"
              description={report.trainingNote}
            />

            <Row gutter={16}>
              <Col span={12}>
                <Card size="small" title="Danh sách nhân viên mới" style={{ marginBottom: 16 }}>
                  <Table
                    rowKey="staffId" size="small" pagination={false}
                    dataSource={report.newHires} columns={changeColumns('Ngày bắt đầu')}
                  />
                </Card>
              </Col>
              <Col span={12}>
                <Card size="small" title="Danh sách nghỉ việc" style={{ marginBottom: 16 }}>
                  <Table
                    rowKey="staffId" size="small" pagination={false}
                    dataSource={report.resignations} columns={changeColumns('Ngày kết thúc')}
                  />
                </Card>
              </Col>
            </Row>

            <Card size="small" title="Yêu cầu tuyển dụng theo trạng thái">
              <Table
                rowKey="status" size="small" pagination={false}
                dataSource={Object.entries(report.recruitmentByStatus || {}).map(([status, count]) => ({ status, count }))}
                columns={[
                  { title: 'Trạng thái', dataIndex: 'status', key: 'status' },
                  { title: 'Số lượng', dataIndex: 'count', key: 'count' },
                ]}
              />
            </Card>
          </>
        )}
      </Card>
    </div>
  );
}

export default HRReportsPage;
