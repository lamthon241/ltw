import React, { useState, useEffect } from 'react';
import { Card, Tabs, Button, Table, Modal, Form, Input, InputNumber, Select, DatePicker, Popconfirm, message, Space, Tag, Progress, Row, Col } from 'antd';
import { PageContainer } from '@ant-design/pro-components';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Option } = Select;
const { TextArea } = Input;


interface Subject { id: string; name: string; }
interface StudyLog { id: string; subjectId: string; date: string; duration: number; content: string; note: string; }
interface Goal { id: string; month: string; subjectId: string; targetMinutes: number; }


const defaultSubjects: Subject[] = [
  { id: '1', name: 'Toán' }, { id: '2', name: 'Văn' }, { id: '3', name: 'Anh' },
  { id: '4', name: 'Khoa học' }, { id: '5', name: 'Công nghệ' }
];

const StudyTracker: React.FC = () => {
 
  const [subjects, setSubjects] = useState<Subject[]>(() => {
    const saved = localStorage.getItem('subjects');
    return saved ? JSON.parse(saved) : defaultSubjects;
  });
  const [logs, setLogs] = useState<StudyLog[]>(() => {
    const saved = localStorage.getItem('logs');
    return saved ? JSON.parse(saved) : [];
  });
  const [goals, setGoals] = useState<Goal[]>(() => {
    const saved = localStorage.getItem('goals');
    return saved ? JSON.parse(saved) : [];
  });

  const [activeTab, setActiveTab] = useState('1');
  const [selectedMonth, setSelectedMonth] = useState<string>(dayjs().format('YYYY-MM'));

  
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [subForm] = Form.useForm();
  const [logForm] = Form.useForm();
  const [goalForm] = Form.useForm();

  useEffect(() => { localStorage.setItem('subjects', JSON.stringify(subjects)); }, [subjects]);
  useEffect(() => { localStorage.setItem('logs', JSON.stringify(logs)); }, [logs]);
  useEffect(() => { localStorage.setItem('goals', JSON.stringify(goals)); }, [goals]);

  const handleSaveSubject = (values: any) => {
    if (editingId) {
      setSubjects(subjects.map(s => s.id === editingId ? { ...s, ...values } : s));
      message.success('Cập nhật môn học thành công!');
    } else {
      setSubjects([...subjects, { id: Date.now().toString(), ...values }]);
      message.success('Thêm môn học thành công!');
    }
    setIsSubModalOpen(false);
    subForm.resetFields();
  };

  const handleDeleteSubject = (id: string) => {
    setSubjects(subjects.filter(s => s.id !== id));
    message.success('Đã xóa môn học');
  };

 
  const handleSaveLog = (values: any) => {
    const newLog = {
      id: editingId || Date.now().toString(),
      subjectId: values.subjectId,
      date: values.date.format('YYYY-MM-DD HH:mm'),
      duration: values.duration,
      content: values.content,
      note: values.note || '',
    };
    if (editingId) {
      setLogs(logs.map(l => l.id === editingId ? newLog : l));
      message.success('Cập nhật tiến độ thành công!');
    } else {
      setLogs([...logs, newLog]);
      message.success('Đã lưu tiến độ học tập!');
    }
    setIsLogModalOpen(false);
    logForm.resetFields();
  };

  const handleDeleteLog = (id: string) => {
    setLogs(logs.filter(l => l.id !== id));
    message.success('Đã xóa lịch học');
  };


  const handleSaveGoal = (values: any) => {
    const newGoal = {
      id: editingId || Date.now().toString(),
      month: values.month.format('YYYY-MM'),
      subjectId: values.subjectId,
      targetMinutes: values.targetMinutes,
    };
    if (editingId) {
      setGoals(goals.map(g => g.id === editingId ? newGoal : g));
      message.success('Cập nhật mục tiêu thành công!');
    } else {
      setGoals([...goals, newGoal]);
      message.success('Đã thiết lập mục tiêu!');
    }
    setIsGoalModalOpen(false);
    goalForm.resetFields();
  };

  
  const goalsWithProgress = goals.filter(g => g.month === selectedMonth).map(goal => {
    const actualMinutes = logs.reduce((total, log) => {
      const isSameMonth = log.date.startsWith(selectedMonth);
      const isTargetSubject = goal.subjectId === 'ALL' || log.subjectId === goal.subjectId;
      return (isSameMonth && isTargetSubject) ? total + log.duration : total;
    }, 0);
    const progress = Math.min(Math.round((actualMinutes / goal.targetMinutes) * 100), 100);
    return { ...goal, actualMinutes, progress };
  });


  const subjectColumns = [
    { title: 'STT', render: (_: any, __: any, idx: number) => idx + 1, width: 60, align: 'center' as const },
    { title: 'Tên môn học', dataIndex: 'name' },
    { title: 'Thao tác', width: 200, align: 'center' as const, render: (_: any, record: Subject) => (
      <Space>
        <Button type="primary" ghost icon={<EditOutlined />} onClick={() => { setEditingId(record.id); subForm.setFieldsValue(record); setIsSubModalOpen(true); }}>Sửa</Button>
        <Popconfirm title="Bạn có chắc muốn xóa môn này?" onConfirm={() => handleDeleteSubject(record.id)} okText="Có" cancelText="Không">
          <Button danger icon={<DeleteOutlined />}>Xóa</Button>
        </Popconfirm>
      </Space>
    )}
  ];

  const logColumns = [
    { title: 'Ngày học', dataIndex: 'date' },
    { title: 'Môn học', render: (_: any, r: StudyLog) => subjects.find(s => s.id === r.subjectId)?.name || 'Môn đã xóa' },
    { title: 'Thời lượng', render: (_: any, r: StudyLog) => `${r.duration} phút`, align: 'center' as const },
    { title: 'Nội dung', dataIndex: 'content' },
    { title: 'Ghi chú', dataIndex: 'note' },
    { title: 'Thao tác', width: 200, align: 'center' as const, render: (_: any, record: StudyLog) => (
      <Space>
        <Button type="primary" ghost icon={<EditOutlined />} onClick={() => { setEditingId(record.id); logForm.setFieldsValue({...record, date: dayjs(record.date)}); setIsLogModalOpen(true); }}>Sửa</Button>
        <Popconfirm title="Xóa lịch học này?" onConfirm={() => handleDeleteLog(record.id)} okText="Có" cancelText="Không">
          <Button danger icon={<DeleteOutlined />}>Xóa</Button>
        </Popconfirm>
      </Space>
    )}
  ];


  const goalColumns = [
    { title: 'Phạm vi', render: (_: any, r: Goal) => r.subjectId === 'ALL' ? <Tag color="blue">Tổng tất cả môn</Tag> : subjects.find(s => s.id === r.subjectId)?.name || 'N/A' },
    { title: 'Mục tiêu', render: (_: any, r: Goal) => `${r.targetMinutes} phút` },
    { title: 'Đã học', render: (_: any, r: any) => `${r.actualMinutes} phút` },
    { title: 'Tiến độ', render: (_: any, r: any) => (
        <Progress percent={r.progress} status={r.progress >= 100 ? 'success' : 'active'} format={(p) => `${p}%`} />
    )},
    { title: 'Trạng thái', render: (_: any, r: any) => (
        r.progress >= 100 ? <Tag color="success">Đạt</Tag> : <Tag color="warning">Chưa đạt</Tag>
    )}
  ];

  return (
    <PageContainer title="Quản lý Tiến độ Học tập">
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          
          <Tabs.TabPane tab="Danh mục môn học" key="1">
            <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); subForm.resetFields(); setIsSubModalOpen(true); }} style={{ marginBottom: 16 }}>
              Thêm môn học
            </Button>
            <Table dataSource={subjects} rowKey="id" pagination={{ pageSize: 5 }} columns={subjectColumns} bordered />
          </Tabs.TabPane>

          <Tabs.TabPane tab="Tiến độ học tập" key="2">
            <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); logForm.resetFields(); setIsLogModalOpen(true); }} style={{ marginBottom: 16 }}>
              Ghi nhận tiến độ
            </Button>
            <Table dataSource={logs} rowKey="id" pagination={{ pageSize: 5 }} columns={logColumns} bordered />
          </Tabs.TabPane>

          <Tabs.TabPane tab="Mục tiêu hàng tháng" key="3">
            <Row justify="space-between" style={{ marginBottom: 16 }}>
              <Col>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); goalForm.resetFields(); setIsGoalModalOpen(true); }}>
                  Đặt mục tiêu mới
                </Button>
              </Col>
              <Col>
                <DatePicker picker="month" value={dayjs(selectedMonth)} onChange={(d) => setSelectedMonth(d ? d.format('YYYY-MM') : dayjs().format('YYYY-MM'))} allowClear={false} />
              </Col>
            </Row>
            <Table dataSource={goalsWithProgress} rowKey="id" columns={goalColumns} bordered />
          </Tabs.TabPane>

        </Tabs>
      </Card>

      {/* --- CÁC BẢNG NHẬP DỮ LIỆU --- */}
      <Modal title={editingId ? "Sửa môn học" : "Thêm môn học"} open={isSubModalOpen} visible={isSubModalOpen} onOk={() => subForm.submit()} onCancel={() => setIsSubModalOpen(false)}>
        <Form form={subForm} layout="vertical" onFinish={handleSaveSubject}>
          <Form.Item name="name" label="Tên môn học" rules={[{ required: true, message: 'Vui lòng nhập tên môn' }]}><Input placeholder="Nhập tên môn học..." /></Form.Item>
        </Form>
      </Modal>

      <Modal title={editingId ? "Sửa tiến độ" : "Ghi nhận tiến độ"} open={isLogModalOpen} visible={isLogModalOpen} onOk={() => logForm.submit()} onCancel={() => setIsLogModalOpen(false)}>
        <Form form={logForm} layout="vertical" onFinish={handleSaveLog}>
          <Form.Item name="subjectId" label="Môn học" rules={[{ required: true, message: 'Vui lòng chọn môn' }]}>
            <Select placeholder="Chọn môn học">{subjects.map(s => <Option key={s.id} value={s.id}>{s.name}</Option>)}</Select>
          </Form.Item>
          <Form.Item name="date" label="Thời gian học" rules={[{ required: true, message: 'Chọn thời gian' }]}>
            <DatePicker showTime style={{ width: '100%' }} format="YYYY-MM-DD HH:mm" placeholder="Chọn ngày giờ" />
          </Form.Item>
          <Form.Item name="duration" label="Thời lượng (Phút)" rules={[{ required: true, type: 'number', min: 1, message: 'Nhập thời lượng > 0' }]}>
            <InputNumber style={{ width: '100%' }} placeholder="VD: 60" />
          </Form.Item>
          <Form.Item name="content" label="Nội dung đã học" rules={[{ required: true, message: 'Nhập nội dung' }]}><Input placeholder="Nhập tóm tắt..." /></Form.Item>
          <Form.Item name="note" label="Ghi chú"><TextArea rows={2} placeholder="Ghi chú thêm..." /></Form.Item>
        </Form>
      </Modal>

      <Modal title="Thiết lập mục tiêu" open={isGoalModalOpen} visible={isGoalModalOpen} onOk={() => goalForm.submit()} onCancel={() => setIsGoalModalOpen(false)}>
        <Form form={goalForm} layout="vertical" onFinish={handleSaveGoal} initialValues={{ month: dayjs(selectedMonth) }}>
          <Form.Item name="month" label="Tháng áp dụng" rules={[{ required: true }]}><DatePicker picker="month" style={{ width: '100%' }} format="YYYY-MM" /></Form.Item>
          <Form.Item name="subjectId" label="Áp dụng cho" rules={[{ required: true, message: 'Chọn đối tượng' }]}>
            <Select placeholder="Chọn môn học hoặc tất cả">
              <Option value="ALL" style={{ fontWeight: 'bold', color: 'blue' }}>Tất cả các môn (Tổng thời lượng)</Option>
              {subjects.map(s => <Option key={s.id} value={s.id}>{s.name}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="targetMinutes" label="Mục tiêu (Phút)" rules={[{ required: true, type: 'number', min: 1, message: 'Nhập mục tiêu' }]}><InputNumber style={{ width: '100%' }} placeholder="VD: 1200 phút = 20 tiếng" /></Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  );
};

export default StudyTracker;