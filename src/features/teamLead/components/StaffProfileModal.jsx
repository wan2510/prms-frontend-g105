import React from 'react';
import { Modal, Descriptions, Tag, Button } from 'antd';

const StaffProfileModal = ({ staff, open, onClose }) => {
    if (!staff) return null;

    return (
        <Modal
            title="👤 Thông Tin Chi Tiết Nhân Viên"
            open={open}
            onCancel={onClose}
            footer={[
                <Button key="close" onClick={onClose}>
                    Đóng
                </Button>
            ]}
            width={600}
        >
            <Descriptions bordered column={1} size="small" style={{ marginTop: 16 }}>
                <Descriptions.Item label="Mã nhân viên"><strong>#{staff.id}</strong></Descriptions.Item>
                <Descriptions.Item label="Họ và tên">{staff.name}</Descriptions.Item>
                <Descriptions.Item label="Email">{staff.email}</Descriptions.Item>
                <Descriptions.Item label="Vị trí">{staff.position}</Descriptions.Item>
                <Descriptions.Item label="Trạng thái">
                    <Tag color={staff.status === 'Active' ? 'green' : 'red'}>
                        {staff.status.toUpperCase()}
                    </Tag>
                </Descriptions.Item>
            </Descriptions>
        </Modal>
    );
};

export default StaffProfileModal;