import { Tabs } from 'antd';
import {
  ToolOutlined, TrophyOutlined, IdcardOutlined,
  ProjectOutlined, FileTextOutlined,
} from '@ant-design/icons';
import DictionaryTab from '../components/DictionaryTab';

// KHÔNG còn initialData — DictionaryTab tự fetch từ API theo tabKey
// `max` lấy đúng theo @Size của DictionaryRequest bên Backend (code 50 / name 150).
const TABS = [
  {
    key: 'skillset',
    label: <span><ToolOutlined /> Skillset</span>,
    fields: [
      { name: 'code',        label: 'Mã Skill',   required: true, max: 50 },
      { name: 'name',        label: 'Tên Skill',  required: true, max: 150 },
      { name: 'description', label: 'Mô tả',      required: false },
    ],
  },
  {
    key: 'job-level',
    label: <span><TrophyOutlined /> Job Level</span>,
    fields: [
      { name: 'code',        label: 'Mã Level',   required: true, max: 50 },
      { name: 'name',        label: 'Tên Level',  required: true, max: 150 },
      { name: 'description', label: 'Mô tả',      required: false },
      { name: 'sortOrder',   label: 'Thứ tự',     required: false },
    ],
  },
  {
    key: 'job-position',
    label: <span><IdcardOutlined /> Job Position</span>,
    fields: [
      { name: 'code',        label: 'Mã Position',  required: true, max: 50 },
      { name: 'name',        label: 'Tên Position', required: true, max: 150 },
      { name: 'description', label: 'Mô tả',        required: false },
    ],
  },
  {
    key: 'project-type',
    label: <span><ProjectOutlined /> Project Types</span>,
    fields: [
      { name: 'code',        label: 'Mã loại',    required: true, max: 50 },
      { name: 'name',        label: 'Tên loại',   required: true, max: 150 },
      { name: 'description', label: 'Mô tả',      required: false },
    ],
  },
  {
    key: 'report-type',
    label: <span><FileTextOutlined /> Report Types</span>,
    fields: [
      { name: 'code',        label: 'Mã loại',    required: true, max: 50 },
      { name: 'name',        label: 'Tên loại',   required: true, max: 150 },
      { name: 'description', label: 'Mô tả',      required: false },
    ],
  },
];

function DictionaryPage() {
  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Dictionary Management</h2>
        <p style={{ margin: '4px 0 0', color: 'var(--prms-text-secondary)', fontSize: 13 }}>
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
            />
          ),
        }))}
      />
    </div>
  );
}

export default DictionaryPage;
