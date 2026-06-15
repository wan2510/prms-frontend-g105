import { Tabs } from 'antd';
import {
  ToolOutlined, TrophyOutlined, IdcardOutlined,
  ProjectOutlined, FileTextOutlined,
} from '@ant-design/icons';
import DictionaryTab from '../components/DictionaryTab';

const TABS = [
  {
    key: 'skillset',
    label: <span><ToolOutlined />Skillset</span>,
    columns: ['Tên Skill', 'Mô tả'],
    fields: [
      { name: 'name',        label: 'Tên Skill',  required: true },
      { name: 'description', label: 'Mô tả',      required: false },
    ],
    initialData: [
      { id: 1, name: 'Java',         description: 'Backend development',        status: 'active' },
      { id: 2, name: 'ReactJS',      description: 'Frontend development',       status: 'active' },
      { id: 3, name: 'Spring Boot',  description: 'Java framework',             status: 'active' },
      { id: 4, name: 'SQL Server',   description: 'Database management',        status: 'active' },
      { id: 5, name: 'Figma',        description: 'UI/UX design tool',          status: 'inactive' },
    ],
  },
  {
    key: 'job-level',
    label: <span><TrophyOutlined />Job Level</span>,
    fields: [
      { name: 'name',        label: 'Tên Level',  required: true },
      { name: 'description', label: 'Mô tả',      required: false },
    ],
    initialData: [
      { id: 1, name: 'Intern',    description: 'Sinh viên thực tập',           status: 'active' },
      { id: 2, name: 'Junior',    description: '0-2 năm kinh nghiệm',          status: 'active' },
      { id: 3, name: 'Middle',    description: '2-4 năm kinh nghiệm',          status: 'active' },
      { id: 4, name: 'Senior',    description: '4+ năm kinh nghiệm',           status: 'active' },
      { id: 5, name: 'Lead',      description: 'Tech lead / Team lead',         status: 'active' },
    ],
  },
  {
    key: 'job-position',
    label: <span><IdcardOutlined />Job Position</span>,
    fields: [
      { name: 'name',        label: 'Tên Position',  required: true },
      { name: 'description', label: 'Mô tả',         required: false },
    ],
    initialData: [
      { id: 1, name: 'Backend Developer',   description: 'Phát triển BE',         status: 'active' },
      { id: 2, name: 'Frontend Developer',  description: 'Phát triển FE',         status: 'active' },
      { id: 3, name: 'Business Analyst',    description: 'Phân tích nghiệp vụ',   status: 'active' },
      { id: 4, name: 'QA Engineer',         description: 'Kiểm thử phần mềm',     status: 'active' },
      { id: 5, name: 'DevOps Engineer',     description: 'Hạ tầng & CI/CD',       status: 'inactive' },
    ],
  },
  {
    key: 'project-type',
    label: <span><ProjectOutlined />Project Types</span>,
    fields: [
      { name: 'name',        label: 'Loại Project',  required: true },
      { name: 'description', label: 'Mô tả',         required: false },
    ],
    initialData: [
      { id: 1, name: 'Fixed Price',     description: 'Dự án cố định giá',          status: 'active' },
      { id: 2, name: 'Time & Material', description: 'Tính theo thời gian & nhân lực', status: 'active' },
      { id: 3, name: 'Internal',        description: 'Dự án nội bộ',               status: 'active' },
      { id: 4, name: 'Outsourcing',     description: 'Thuê ngoài',                  status: 'active' },
    ],
  },
  {
    key: 'report-type',
    label: <span><FileTextOutlined />Report Types</span>,
    fields: [
      { name: 'name',        label: 'Loại Report',  required: true },
      { name: 'description', label: 'Mô tả',        required: false },
    ],
    initialData: [
      { id: 1, name: 'Weekly Team Report',    description: 'Báo cáo team hàng tuần',          status: 'active' },
      { id: 2, name: 'Project Report',        description: 'Báo cáo tiến độ dự án',           status: 'active' },
      { id: 3, name: 'Resource Report',       description: 'Báo cáo nguồn lực',               status: 'active' },
      { id: 4, name: 'HR Report',             description: 'Báo cáo nhân sự',                 status: 'active' },
      { id: 5, name: 'Allocation Report',     description: 'Báo cáo phân bổ nguồn lực',       status: 'active' },
    ],
  },
];

function DictionaryPage() {
  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Dictionary Management</h2>
        <p style={{ margin: '4px 0 0', color: '#888', fontSize: 13 }}>
          Quản lý danh mục hệ thống — Skillset, Job Level, Job Position, Project Types, Report Types
        </p>
      </div>

      <Tabs
        type="card"
        items={TABS.map((tab) => ({
          key:      tab.key,
          label:    tab.label,
          children: (
            <DictionaryTab
              tabKey={tab.key}
              fields={tab.fields}
              initialData={tab.initialData}
            />
          ),
        }))}
      />
    </div>
  );
}

export default DictionaryPage;