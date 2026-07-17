import { useState, useEffect } from "react";
import { Row, Col, Card, Table, Tag, Badge, Spin, Alert, Typography } from "antd";
import {
  ProjectOutlined, TeamOutlined, BarChartOutlined, WarningOutlined,
  FileTextOutlined, SolutionOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import DashboardHeader from "../../../components/layout/common/DashboardHeader.jsx";
import StatCard from "../../../components/layout/common/StatCard.jsx";
import { getDashboard, HIRING_STATUS_LABEL } from "../services/directorService";

const { Text } = Typography;

const REPORT_TYPE_CONFIG = {
  PROGRESS: { color: "blue", label: "Tiến độ" },
  RESOURCE_REQUEST: { color: "purple", label: "Yêu cầu nhân sự" },
  ISSUE: { color: "red", label: "Vấn đề / rủi ro" },
};

export default function DirectorDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);
    getDashboard()
      .then((res) => { if (isMounted) setData(res); })
      .catch(() => { if (isMounted) setError("Không thể kết nối máy chủ để đồng bộ số liệu Dashboard quản trị."); })
      .finally(() => { if (isMounted) setLoading(false); });
    return () => { isMounted = false; };
  }, []);

  const stats = {
    projectsCount: data?.projectsCount ?? 0,
    resourcesCount: data?.resourcesCount ?? 0,
    avgUtilization: data?.avgUtilization ?? 0,
    escalationsCount: data?.escalationsCount ?? 0,
  };
  const recentReports = data?.recentReports ?? [];
  const pendingHiringRequests = data?.pendingHiringRequests ?? [];

  const reportColumns = [
    {
      title: "Dự án", dataIndex: "projectName", key: "projectName",
      render: (v) => <Text strong>{v || "Chung"}</Text>,
    },
    {
      title: "Phân loại", dataIndex: "type", key: "type",
      render: (type) => {
        const cfg = REPORT_TYPE_CONFIG[type] || { color: "default", label: type };
        return <Tag color={cfg.color}>{cfg.label}</Tag>;
      },
    },
    { title: "Người gửi báo cáo", dataIndex: "senderName", key: "senderName" },
    {
      title: "Ngày nộp", dataIndex: "createdAt", key: "createdAt",
      render: (date) => (date ? dayjs(date).format("DD/MM/YYYY HH:mm") : "—"),
    },
  ];

  const hiringColumns = [
    {
      title: "Vị trí", dataIndex: "jobPositionName", key: "jobPositionName",
      render: (v) => <Text strong>{v || "—"}</Text>,
    },
    {
      title: "Số lượng", dataIndex: "quantity", key: "quantity", align: "center",
      render: (v) => <Tag color="blue">{v} người</Tag>,
    },
    {
      title: "Trạng thái", dataIndex: "status", key: "status",
      render: (s) => (
        <Tag color={HIRING_STATUS_LABEL[s]?.color}>{HIRING_STATUS_LABEL[s]?.text || s}</Tag>
      ),
    },
    {
      title: "Ngày gửi", dataIndex: "createdAt", key: "createdAt",
      render: (date) => (date ? dayjs(date).format("DD/MM/YYYY") : "—"),
    },
  ];

  return (
    <Spin spinning={loading} size="large">
      <div style={{ padding: "4px" }}>
        <DashboardHeader
          role="DIRECTOR"
          description="Hệ thống báo cáo chỉ số quản trị chiến lược và phán quyết điều phối toàn trung tâm"
        />

        {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}

        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}>
            <StatCard title="Tổng số dự án" value={stats.projectsCount} icon={<ProjectOutlined />} color="#1677ff" />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <StatCard title="Tổng nhân sự quản lý" value={stats.resourcesCount} icon={<TeamOutlined />} color="#722ed1" />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <StatCard title="Utilization trung bình" value={stats.avgUtilization} suffix="%" icon={<BarChartOutlined />} color="#52c41a" />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <StatCard
              title="Hồ sơ leo thang chờ phán quyết"
              value={stats.escalationsCount}
              icon={<WarningOutlined />}
              color={stats.escalationsCount > 0 ? "#ff4d4f" : "#d9d9d9"}
            />
          </Col>
        </Row>

        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          <Col xs={24} lg={13}>
            <Card
              title={<span><FileTextOutlined style={{ marginRight: 8, color: "#1677ff" }} />Báo cáo gần đây (xem — không duyệt tại đây)</span>}
              size="small" bodyStyle={{ padding: 0 }}
              extra={<a href="/director/reports">Xem tất cả →</a>}
            >
              <Table
                dataSource={recentReports} columns={reportColumns}
                rowKey={(r) => r.reportId} pagination={false} size="small"
                locale={{ emptyText: "Chưa có báo cáo nào" }}
              />
            </Card>
          </Col>

          <Col xs={24} lg={11}>
            <Card
              title={
                <span>
                  <SolutionOutlined style={{ marginRight: 8, color: "#722ed1" }} />
                  Yêu cầu tuyển dụng chờ duyệt{" "}
                  <Badge count={pendingHiringRequests.length} style={{ marginLeft: 8, backgroundColor: "#722ed1" }} />
                </span>
              }
              size="small" bodyStyle={{ padding: 0 }}
              extra={<a href="/director/hr-requests">Xem tất cả →</a>}
            >
              <Table
                dataSource={pendingHiringRequests} columns={hiringColumns}
                rowKey={(r) => r.id} pagination={{ pageSize: 5 }} size="small"
                locale={{ emptyText: "Không có yêu cầu nào đang chờ" }}
              />
            </Card>
          </Col>
        </Row>
      </div>
    </Spin>
  );
}
