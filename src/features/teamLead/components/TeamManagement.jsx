import { useState } from 'react';
import { Table, Button, Input, Card, Row, Col, Statistic, Tag } from 'antd';
import { EyeOutlined, SearchOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import StaffProfileModal from './StaffProfileModal'; // Đảm bảo đường dẫn import tương đối chính xác

const MOCK_TEAM_STAFF = [
    { id: 1, name: "Nguyễn Văn A", email: "a.nguyen@prms.com", NoProject: "1", status: "Active" },
    { id: 2, name: "Trần Thị B", email: "b.tran@prms.com", NoProject: "2", status: "Active" },
    { id: 3, name: "Lê Văn C", email: "c.le@prms.com", NoProject: "0", status: "Inactive" },
];

const TeamManagement = () => {
    const [searchText, setSearchText] = useState('');
    const [selectedStaff, setSelectedStaff] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const columns = [
        { title: 'STT', dataIndex: 'id', key: 'id', width: 80 },
        { title: 'Họ và tên', dataIndex: 'name', key: 'name' },
        { title: 'Email', dataIndex: 'email', key: 'email' },
        { title: 'Project tham gia', dataIndex: 'NoProject', key: 'NoProject' },
        { title: 'Trạng thái', dataIndex: 'status', key: 'status', render: (s) => <Tag color={s === 'Active' ? 'green' : 'red'}>{s}</Tag> },
        { title: 'Hành động', key: 'action', render: (_, r) => <Button type="text" icon={<EyeOutlined />} onClick={() => { setSelectedStaff(r); setIsModalOpen(true); }}>Xem hồ sơ</Button> }
    ];

    const filteredData = MOCK_TEAM_STAFF.filter(s => 
        s.name.toLowerCase().includes(searchText.toLowerCase()) || 
        s.email.toLowerCase().includes(searchText.toLowerCase())
    );

    return (
        <div>
            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={8}>
                    <Card bordered={false} style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                        <Statistic title="Tổng số thành viên" value={MOCK_TEAM_STAFF.length} />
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
                        prefix={<SearchOutlined style={{ color: 'var(--prms-disabled)' }} />}
                        style={{ width: 300 }}
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                    />
                </div>

                <Table columns={columns} dataSource={filteredData} rowKey="id" pagination={false} size="small" />
            </Card>

            {selectedStaff && (
                <StaffProfileModal 
                    staff={selectedStaff} 
                    open={isModalOpen} 
                    onCancel={() => { setIsModalOpen(false); setSelectedStaff(null); }} 
                />
            )}
        </div>
    );
};

export default TeamManagement;