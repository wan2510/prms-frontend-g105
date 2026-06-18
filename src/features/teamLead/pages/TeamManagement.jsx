import React, { useState } from 'react';
import { Table, Button, Input, Card, Row, Col, Statistic } from 'antd';
import { EyeOutlined, SearchOutlined, TeamOutlined, UserOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import StaffProfileModal from '../components/StaffProfileModal';

const MOCK_TEAM_STAFF = [
    { id: 1, name: "Nguyễn Văn A", email: "a.nguyen@prms.com", NoProject: "1", status: "Active" },
    { id: 2, name: "Trần Thị B", email: "b.tran@prms.com", NoProject: "2", status: "Active" },
    { id: 3, name: "Lê Văn C", email: "c.le@prms.com", NoProject: "0", status: "Inactive" },
];

const TeamManagementPage = () => {
    const [searchText, setSearchText] = useState('');
    const [selectedStaff, setSelectedStaff] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const columns = [
        { title: 'STT', dataIndex: 'id', key: 'id', width: 80 },
        { title: 'Họ và tên', dataIndex: 'name', key: 'name' },
        { title: 'Email', dataIndex: 'email', key: 'email' },
        { title: 'Project tham gia', dataIndex: 'NoProject', key: 'NoProject' },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (status) => (
                <span style={{ color: status === 'Active' ? '#52c41a' : '#f5222d' }}>
          ● {status}
        </span>
            )
        },
        {
            title: 'Thao tác',
            key: 'action',
            width: 120,
            render: (_, record) => (
                <Button
                    type="text"
                    icon={<EyeOutlined style={{ color: '#1890ff' }} />}
                    // Khi click, bay thẳng sang trang profile nhân viên để xem
                    onClick={() => navigate('/staff/profile')}
                />
            ),
        },
    ];

    return (
        <div>
            {/* Khớp tiêu đề và icon trùng với Sidebar: TeamOutlined + "Team của tôi" */}
            <div style={{ marginBottom: 24 }}>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
                    <TeamOutlined /> Team của tôi
                </h2>
                <p style={{ margin: '4px 0 0', color: '#888', fontSize: 13 }}>
                    Quản lý tài khoản thành viên trong nhóm, theo dõi trạng thái và thông tin chi tiết.
                </p>
            </div>

            <Row gutter={16} style={{ marginBottom: 24 }}>
                <Col span={8}>
                    <Card bordered={false} style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                        <Statistic title="Tổng thành viên" value={MOCK_TEAM_STAFF.length} prefix={<UserOutlined style={{ color: '#722ed1' }} />} />
                    </Card>
                </Col>
                <Col span={8}>
                    <Card bordered={false} style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                        <Statistic title="Active" value={MOCK_TEAM_STAFF.filter(s => s.status === 'Active').length} prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />} />
                    </Card>
                </Col>
                <Col span={8}>
                    <Card bordered={false} style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                        <Statistic title="Inactive" value={MOCK_TEAM_STAFF.filter(s => s.status === 'Inactive').length} prefix={<CloseCircleOutlined style={{ color: '#f5222d' }} />} />
                    </Card>
                </Col>
            </Row>

            <Card bordered={false} style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                <div style={{ marginBottom: 16 }}>
                    <Input
                        placeholder="Tìm username, tên, email..."
                        prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                        style={{ width: 300 }}
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                    />
                </div>

                <Table columns={columns} dataSource={MOCK_TEAM_STAFF} rowKey="id" pagination={false} />
            </Card>

            <StaffProfileModal staff={selectedStaff} open={isModalOpen} onClose={() => setIsModalOpen(false)} />
        </div>
    );
};

export default TeamManagementPage;