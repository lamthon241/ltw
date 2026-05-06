import React, { useState, useEffect, useMemo } from 'react';
import { Card, Tabs, Button, Table, Modal, Form, Input, Select, DatePicker, Popconfirm, message, Space, Tag, Typography, Row, Col, Statistic } from 'antd';
import { PageContainer } from '@ant-design/pro-components';
import { PlusOutlined, EditOutlined, DeleteOutlined, CheckCircleOutlined, ClockCircleOutlined, ProfileOutlined, SearchOutlined } from '@ant-design/icons';
import { DragDropContext, Droppable, Draggable, DropResult } from 'react-beautiful-dnd';
import dayjs from 'dayjs';

const { Option } = Select;
const { Text, Title, Paragraph } = Typography;


interface Task {
  id: string;
  title: string;
  description: string;
  deadline: string;
  priority: 'Cao' | 'Trung bình' | 'Thấp';
  tags: string[];
  status: 'Cần làm' | 'Đang làm' | 'Hoàn thành';
}


const defaultTasks: Task[] = [
  { id: 't1', title: 'Thiết kế Database', description: 'Vẽ ERD cho dự án cuối kỳ', deadline: dayjs().add(2, 'day').format('YYYY-MM-DD'), priority: 'Cao', tags: ['DB', 'Design'], status: 'Cần làm' },
  { id: 't2', title: 'Code giao diện React', description: 'Làm form đăng nhập', deadline: dayjs().subtract(1, 'day').format('YYYY-MM-DD'), priority: 'Trung bình', tags: ['Frontend'], status: 'Đang làm' },
  { id: 't3', title: 'Nộp báo cáo', description: 'Viết file Word nộp thầy', deadline: dayjs().format('YYYY-MM-DD'), priority: 'Cao', tags: ['Report'], status: 'Hoàn thành' },
];

const TH09: React.FC = () => {
  
  const [tasks, setTasks] = useState<Task[]>(() => JSON.parse(localStorage.getItem('kb_tasks') || JSON.stringify(defaultTasks)));
  const [activeTab, setActiveTab] = useState('1');
  

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => { setIsMounted(true); }, []);


  useEffect(() => { localStorage.setItem('kb_tasks', JSON.stringify(tasks)); }, [tasks]);


  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm();
  

  const [searchText, setSearchText] = useState('');

 
  const dashStats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'Hoàn thành').length;
    const overdue = tasks.filter(t => t.status !== 'Hoàn thành' && dayjs(t.deadline).isBefore(dayjs(), 'day')).length;
    return { total, completed, overdue };
  }, [tasks]);


  const onDragEnd = (result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination) return; 
    if (destination.droppableId === source.droppableId && destination.index === source.index) return; // Kéo về chỗ cũ

    const newTasks = [...tasks];
    const draggedTaskIndex = newTasks.findIndex(t => t.id === draggableId);
    
  
    if (destination.droppableId !== source.droppableId) {
      newTasks[draggedTaskIndex].status = destination.droppableId as 'Cần làm' | 'Đang làm' | 'Hoàn thành';
    }
    
    
    const [draggedTask] = newTasks.splice(draggedTaskIndex, 1);
    
    newTasks.push(draggedTask); 
    
    setTasks(newTasks);
    message.success('Đã cập nhật trạng thái Task!');
  };

  const getTasksByStatus = (status: string) => tasks.filter(t => t.status === status);


  const handleSaveTask = (values: any) => {
    const newTask: Task = {
      id: editingId || Date.now().toString(),
      ...values,
      deadline: values.deadline.format('YYYY-MM-DD'),
    };

    if (editingId) setTasks(tasks.map(t => t.id === editingId ? newTask : t));
    else setTasks([...tasks, newTask]);

    setIsModalVisible(false); form.resetFields(); message.success('Lưu Task thành công!');
  };

  const getPriorityColor = (p: string) => p === 'Cao' ? 'red' : p === 'Trung bình' ? 'orange' : 'green';

  
  if (!isMounted) return null; 

  return (
    <PageContainer title="Ứng dụng Theo dõi Công việc (Kanban Board)">
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          
          {/* TAB 1: DASHBOARD */}
          <Tabs.TabPane tab={<span><ProfileOutlined />Dashboard</span>} key="1">
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
              <Col xs={24} md={8}>
                <Card bordered={false} style={{ background: '#e6f7ff' }}>
                  <Statistic title="Tổng số Task" value={dashStats.total} prefix={<ProfileOutlined style={{color:'#1890ff'}}/>} />
                </Card>
              </Col>
              <Col xs={24} md={8}>
                <Card bordered={false} style={{ background: '#f6ffed' }}>
                  <Statistic title="Đã hoàn thành" value={dashStats.completed} prefix={<CheckCircleOutlined style={{color:'#52c41a'}}/>} />
                </Card>
              </Col>
              <Col xs={24} md={8}>
                <Card bordered={false} style={{ background: '#fff1f0' }}>
                  <Statistic title="Quá hạn (Overdue)" value={dashStats.overdue} prefix={<ClockCircleOutlined style={{color:'#ff4d4f'}}/>} valueStyle={{ color: '#cf1322' }} />
                </Card>
              </Col>
            </Row>
          </Tabs.TabPane>

          {/* TAB 2: KANBAN BOARD */}
          <Tabs.TabPane tab={<span><ProfileOutlined />Kanban Board</span>} key="2">
            <Button type="primary" icon={<PlusOutlined />} onClick={() => {setEditingId(null); form.resetFields(); form.setFieldsValue({ status: 'Cần làm' }); setIsModalVisible(true);}} style={{ marginBottom: 20 }}>
              Thêm Task Mới
            </Button>
            
            <DragDropContext onDragEnd={onDragEnd}>
              <Row gutter={16}>
                {['Cần làm', 'Đang làm', 'Hoàn thành'].map(colStatus => (
                  <Col xs={24} md={8} key={colStatus}>
                    <div style={{ background: '#f5f5f5', padding: 16, borderRadius: 8, minHeight: 500 }}>
                      <Title level={4} style={{ textAlign: 'center' }}>{colStatus} ({getTasksByStatus(colStatus).length})</Title>
                      <Droppable droppableId={colStatus}>
                        {(provided) => (
                          <div {...provided.droppableProps} ref={provided.innerRef} style={{ minHeight: 400 }}>
                            {getTasksByStatus(colStatus).map((t, index) => (
                              <Draggable key={t.id} draggableId={t.id} index={index}>
                                {(provided) => (
                                  <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} style={{ userSelect: 'none', marginBottom: 12, ...provided.draggableProps.style }}>
                                    <Card size="small" hoverable actions={[
                                        <EditOutlined onClick={()=>{setEditingId(t.id); form.setFieldsValue({...t, deadline: dayjs(t.deadline)}); setIsModalVisible(true);}} />,
                                        <Popconfirm title="Xóa?" onConfirm={()=>setTasks(tasks.filter(x=>x.id!==t.id))}><DeleteOutlined style={{color:'red'}}/></Popconfirm>
                                      ]}>
                                      <Row justify="space-between" style={{ marginBottom: 8 }}>
                                        <Text strong>{t.title}</Text>
                                        <Tag color={getPriorityColor(t.priority)}>{t.priority}</Tag>
                                      </Row>
                                      <Paragraph type="secondary" ellipsis={{ rows: 2 }} style={{ fontSize: 12, marginBottom: 8 }}>{t.description}</Paragraph>
                                      <Row justify="space-between">
                                        <Text style={{ fontSize: 12 }} type={dayjs(t.deadline).isBefore(dayjs(), 'day') && t.status !== 'Hoàn thành' ? 'danger' : 'secondary'}><ClockCircleOutlined /> {dayjs(t.deadline).format('DD/MM/YYYY')}</Text>
                                      </Row>
                                    </Card>
                                  </div>
                                )}
                              </Draggable>
                            ))}
                            {provided.placeholder}
                          </div>
                        )}
                      </Droppable>
                    </div>
                  </Col>
                ))}
              </Row>
            </DragDropContext>
          </Tabs.TabPane>

          {/* TAB 3: DANH SÁCH TASK (TABLE) */}
          <Tabs.TabPane tab="Danh sách Task" key="3">
            <Row justify="space-between" style={{ marginBottom: 16 }}>
              <Col><Button type="primary" onClick={() => {setEditingId(null); form.resetFields(); form.setFieldsValue({ status: 'Cần làm' }); setIsModalVisible(true);}}>Tạo Task</Button></Col>
              <Col><Input prefix={<SearchOutlined />} placeholder="Tìm tên task..." value={searchText} onChange={e => setSearchText(e.target.value)} style={{ width: 250 }} allowClear/></Col>
            </Row>
            <Table dataSource={tasks.filter(t => t.title.toLowerCase().includes(searchText.toLowerCase()))} rowKey="id" columns={[
              { title: 'Tên công việc', dataIndex: 'title', render: (txt) => <Text strong>{txt}</Text> },
              { title: 'Ưu tiên', dataIndex: 'priority', render: (p) => <Tag color={getPriorityColor(p)}>{p}</Tag> },
              { title: 'Deadline', dataIndex: 'deadline', sorter: (a, b) => dayjs(a.deadline).unix() - dayjs(b.deadline).unix(), render: (d, r) => ( <Text type={dayjs(d).isBefore(dayjs(), 'day') && r.status !== 'Hoàn thành' ? 'danger' : undefined}>{dayjs(d).format('DD/MM/YYYY')}</Text> ) },
              { title: 'Trạng thái', dataIndex: 'status', filters: [{text: 'Cần làm', value: 'Cần làm'}, {text: 'Đang làm', value: 'Đang làm'}, {text: 'Hoàn thành', value: 'Hoàn thành'}], onFilter: (v: any, r) => r.status === v, render: (s) => <Tag color={s==='Hoàn thành'?'green':s==='Đang làm'?'blue':'default'}>{s}</Tag> },
              { title: 'Tags', dataIndex: 'tags', render: (tags: string[]) => <>{tags?.map(t => <Tag key={t}>{t}</Tag>)}</> },
              { title: 'Thao tác', render: (_, r) => <Space>
                  <Button size="small" icon={<EditOutlined/>} onClick={()=>{setEditingId(r.id); form.setFieldsValue({...r, deadline: dayjs(r.deadline)}); setIsModalVisible(true);}}/>
                  <Popconfirm title="Xóa task này?" onConfirm={()=>setTasks(tasks.filter(t=>t.id!==r.id))}><Button danger size="small" icon={<DeleteOutlined/>}/></Popconfirm>
                </Space> }
            ]} pagination={{ pageSize: 5 }} />
          </Tabs.TabPane>

        </Tabs>
      </Card>

      {/* --- MODAL THÊM / SỬA TASK --- */}
      <Modal title={editingId ? "Chỉnh sửa Công việc" : "Thêm Công việc mới"} visible={isModalVisible} onOk={() => form.submit()} onCancel={() => setIsModalVisible(false)} width={600}>
        <Form form={form} layout="vertical" onFinish={handleSaveTask}>
          <Form.Item name="title" label="Tên công việc" rules={[{ required: true, message: 'Nhập tên công việc' }]}><Input /></Form.Item>
          <Form.Item name="description" label="Mô tả"><Input.TextArea rows={3} /></Form.Item>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="deadline" label="Ngày hết hạn (Deadline)" rules={[{ required: true }]}><DatePicker style={{width:'100%'}} format="YYYY-MM-DD" /></Form.Item></Col>
            <Col span={12}><Form.Item name="priority" label="Mức độ ưu tiên" rules={[{ required: true }]}><Select><Option value="Cao">Cao</Option><Option value="Trung bình">Trung bình</Option><Option value="Thấp">Thấp</Option></Select></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}><Select><Option value="Cần làm">Cần làm</Option><Option value="Đang làm">Đang làm</Option><Option value="Hoàn thành">Hoàn thành</Option></Select></Form.Item></Col>
            <Col span={12}><Form.Item name="tags" label="Tags (Nhãn)"><Select mode="tags" placeholder="Gõ để tạo tag mới" /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>

    </PageContainer>
  );
};

export default TH09;