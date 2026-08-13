import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card, Table, Tag, Button, message, Popconfirm, Space,
} from 'antd';
import { PlusOutlined, StopOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import DashboardHeader from '../../../components/layout/common/DashboardHeader.jsx';
import { getProjects } from '../services/rmService';
import {
  listHiringRequirements, cancelHiringRequirement, HIRING_STATUS_LABEL,
} from '../../shared/services/hiringRequirementService';

// FT-15: RM lập phiếu xin tuyển thêm nhân sự gửi Director.
// FT-17: RM xem danh sách yêu cầu tuyển dụng.
// Phase 5: bấm một dòng để mở trang chi tiết (thay Modal "Lịch sử" trước đây);
// bảng chỉ giữ các cột chính, chi tiết đầy đủ (skill, lý do...) nằm ở trang chi tiết.
function HiringRequestsPage() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  // `projects` vẫn cần: dùng để đổi "Dự án: #<id>" trong `reason` thành mã + tên
  // dự án ở trang chi tiết; giữ nguyên nguồn dữ liệu để truyền qua state.
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [cancelLoadingId, setCancelLoadingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, projRes] = await Promise.all([
        listHiringRequirements(), getProjects(),
      ]);
      setItems(reqRes);
      setProjects(Array.isArray(projRes) ? projRes : (projRes?.content ?? []));
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không tải được danh sách yêu cầu tuyển dụng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      if (!mounted) return;
      await load();
    };
    run();
    return () => { mounted = false; };
  }, [load]);

  const openDetail = (record) => {
    navigate(`/rm/hiring-requests/${record.id}`, { state: { record } });
  };

  const handleCancel = async (record) => {
    setCancelLoadingId(record.id);
    try {
      await cancelHiringRequirement(record.id);
      message.success('Đã hủy yêu cầu tuyển dụng.');
      load();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không hủy được yêu cầu.');
    } finally {
      setCancelLoadingId(null);
    }
  };

  const columns = [
    { title: 'Vị trí', dataIndex: 'jobPositionName', key: 'jobPositionName', render: (v) => v || '—' },
    { title: 'Cấp bậc', dataIndex: 'jobLevelName', key: 'jobLevelName', render: (v) => v || '—' },
    { title: 'Số lượng', dataIndex: 'quantity', key: 'quantity', width: 90, align: 'center' },
    { title: 'Người tạo', dataIndex: 'requestedByName', key: 'requestedByName', render: (v) => v || '—' },
    {
      title: 'Trạng thái', dataIndex: 'status', key: 'status', width: 160,
      render: (s) => <Tag color={HIRING_STATUS_LABEL[s]?.color}>{HIRING_STATUS_LABEL[s]?.text || s}</Tag>,
    },
    { title: 'Ngày gửi', dataIndex: 'createdAt', key: 'createdAt', width: 120, render: (v) => dayjs(v).format('DD/MM/YYYY') },
    {
      title: 'Hành động', key: 'action', width: 100, fixed: 'right',
      // stopPropagation: bấm "Huỷ" không được kích hoạt row-click mở trang chi tiết.
      render: (_, r) => (
        <Space onClick={(e) => e.stopPropagation()}>
          {r.status === 'PENDING' && (
            <Popconfirm
              title="Hủy yêu cầu tuyển dụng này?"
              onConfirm={() => handleCancel(r)}
              okText="Hủy yêu cầu" cancelText="Đóng" okButtonProps={{ danger: true }}
            >
              <Button type="text" size="small" danger icon={<StopOutlined />} loading={cancelLoadingId === r.id}>
                Huỷ
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <DashboardHeader role="RESOURCE_MANAGER" description="Yêu cầu tuyển dụng" />
      <Card
        title="Danh sách yêu cầu tuyển dụng"
        extra={(
          <Button type="primary" icon={<PlusOutlined />}
            onClick={() => navigate('/rm/hiring-requests/new')}>
            Lập phiếu xin tuyển
          </Button>
        )}
      >
        <Table
          rowKey="id" dataSource={items} columns={columns} loading={loading} size="small"
          scroll={{ x: 900 }}
          onRow={(r) => ({ onClick: () => openDetail(r), style: { cursor: 'pointer' } })}
        />
      </Card>
    </div>
  );
}

export default HiringRequestsPage;
