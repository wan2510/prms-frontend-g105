import { useState } from 'react';
import {
  Card, DatePicker, Button, Row, Col, Statistic, Table, Alert, message, Space,
} from 'antd';
import { DownloadOutlined, FileSearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import * as XLSX from 'xlsx';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import axiosClient from '../../../services/axiosClient';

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
      const res = await axiosClient.get('/hr/reports', {
        params: { from: range[0].format('YYYY-MM-DD'), to: range[1].format('YYYY-MM-DD') },
      });
      setReport(res.data);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tạo được báo cáo.');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    if (!report) return;
    const wb = XLSX.utils.book_new();

    const summarySheet = XLSX.utils.json_to_sheet([
      { 'Chỉ số': 'Từ ngày', 'Giá trị': report.fromDate },
      { 'Chỉ số': 'Đến ngày', 'Giá trị': report.toDate },
      { 'Chỉ số': 'Số nhân viên mới', 'Giá trị': report.newHiresCount },
      { 'Chỉ số': 'Số nhân viên nghỉ việc', 'Giá trị': report.resignationsCount },
      ...Object.entries(report.recruitmentByStatus || {}).map(([status, count]) => (
        { 'Chỉ số': `Yêu cầu tuyển dụng - ${status}`, 'Giá trị': count }
      )),
      { 'Chỉ số': 'Đào tạo', 'Giá trị': report.trainingNote },
    ]);
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Tong_Quan');

    if (report.newHires?.length) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(
        report.newHires.map((h) => ({ 'Họ tên': h.fullName, 'Team': h.team || '', 'Ngày bắt đầu': h.date }))
      ), 'Nhan_Vien_Moi');
    }
    if (report.resignations?.length) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(
        report.resignations.map((h) => ({ 'Họ tên': h.fullName, 'Team': h.team || '', 'Ngày kết thúc': h.date }))
      ), 'Nghi_Viec');
    }

    XLSX.writeFile(wb, `HR_Report_${report.fromDate}_${report.toDate}.xlsx`);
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
