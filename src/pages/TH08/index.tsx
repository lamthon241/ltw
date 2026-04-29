import React, { useState, useEffect, useMemo } from 'react';
import { Card, Tabs, Button, Table, Modal, Drawer, Form, Input, InputNumber, Select, Popconfirm, message, Space, Tag, Typography, Row, Col, Divider, Timeline, Progress, Segmented, DatePicker, Statistic } from 'antd';
import { PageContainer } from '@ant-design/pro-components';
import { PlusOutlined, EditOutlined, DeleteOutlined, FireOutlined, CalendarOutlined, TrophyOutlined, HeartOutlined, CheckCircleOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Option } = Select;
const { Text, Title, Paragraph } = Typography;

// --- Interfaces ---
interface Workout { id: string; date: string; type: string; duration: number; calories: number; note: string; status: 'Hoàn thành' | 'Bỏ lỡ'; }
interface HealthMetric { id: string; date: string; weight: number; height: number; heartRate: number; sleepHours: number; }
interface Goal { id: string; name: string; type: string; target: number; current: number; deadline: string; status: 'Đang thực hiện' | 'Đã đạt' | 'Đã hủy'; }
interface Exercise { id: string; name: string; muscle: string; difficulty: 'Dễ' | 'Trung bình' | 'Khó'; desc: string; detail: string; calPerHour: number; }

// --- Dữ liệu Mặc định ---
const defaultWorkouts: Workout[] = [
  { id: 'w1', date: dayjs().subtract(1, 'day').format('YYYY-MM-DD'), type: 'Cardio', duration: 30, calories: 300, note: 'Chạy bộ công viên', status: 'Hoàn thành' },
  { id: 'w2', date: dayjs().subtract(2, 'day').format('YYYY-MM-DD'), type: 'Strength', duration: 45, calories: 400, note: 'Tập ngực', status: 'Hoàn thành' },
];
const defaultMetrics: HealthMetric[] = [
  { id: 'm1', date: dayjs().subtract(7, 'day').format('YYYY-MM-DD'), weight: 70, height: 175, heartRate: 72, sleepHours: 7 },
  { id: 'm2', date: dayjs().format('YYYY-MM-DD'), weight: 69.5, height: 175, heartRate: 70, sleepHours: 8 },
];
const defaultGoals: Goal[] = [
  { id: 'g1', name: 'Giảm 5kg mỡ', type: 'Giảm cân', target: 5, current: 2, deadline: dayjs().add(30, 'day').format('YYYY-MM-DD'), status: 'Đang thực hiện' },
];
const defaultExercises: Exercise[] = [
  { id: 'e1', name: 'Chống đẩy (Push-up)', muscle: 'Chest', difficulty: 'Trung bình', desc: 'Bài tập cơ bản phát triển ngực và tay sau.', detail: '1. Nằm sấp...\n2. Đẩy người lên...', calPerHour: 400 },
  { id: 'e2', name: 'Squat', muscle: 'Legs', difficulty: 'Dễ', desc: 'Tập đùi và mông hiệu quả.', detail: '1. Đứng rộng bằng vai...\n2. Hạ mông xuống...', calPerHour: 500 },
];

// ĐÃ ĐỔI TÊN COMPONENT THÀNH TH08
const TH08: React.FC = () => {
  // --- States ---
  const [workouts, setWorkouts] = useState<Workout[]>(() => JSON.parse(localStorage.getItem('fit_workouts') || JSON.stringify(defaultWorkouts)));
  const [metrics, setMetrics] = useState<HealthMetric[]>(() => JSON.parse(localStorage.getItem('fit_metrics') || JSON.stringify(defaultMetrics)));
  const [goals, setGoals] = useState<Goal[]>(() => JSON.parse(localStorage.getItem('fit_goals') || JSON.stringify(defaultGoals)));
  const [exercises, setExercises] = useState<Exercise[]>(() => JSON.parse(localStorage.getItem('fit_exercises') || JSON.stringify(defaultExercises)));

  // UI States
  const [activeTab, setActiveTab] = useState('1');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewExercise, setViewExercise] = useState<Exercise | null>(null);
  
  // Filters
  const [workoutSearch, setWorkoutSearch] = useState('');
  const [goalStatus, setGoalStatus] = useState<string | number>('Đang thực hiện');
  const [exSearch, setExSearch] = useState('');
  const [exMuscle, setExMuscle] = useState<string | null>(null);

  // Modals & Drawers
  const [isWkModal, setIsWkModal] = useState(false);
  const [isMetModal, setIsMetModal] = useState(false);
  const [isGoalDrawer, setIsGoalDrawer] = useState(false);
  const [isExModal, setIsExModal] = useState(false);

  const [formWk] = Form.useForm();
  const [formMet] = Form.useForm();
  const [formGoal] = Form.useForm();
  const [formEx] = Form.useForm();

  // Sync LocalStorage
  useEffect(() => { localStorage.setItem('fit_workouts', JSON.stringify(workouts)); }, [workouts]);
  useEffect(() => { localStorage.setItem('fit_metrics', JSON.stringify(metrics)); }, [metrics]);
  useEffect(() => { localStorage.setItem('fit_goals', JSON.stringify(goals)); }, [goals]);
  useEffect(() => { localStorage.setItem('fit_exercises', JSON.stringify(exercises)); }, [exercises]);

  // --- BMI Calculator ---
  const calcBMI = (weight: number, height: number) => {
    if (!weight || !height) return { value: 0, tag: 'Bình thường', color: 'green' };
    const h = height / 100;
    const bmi = weight / (h * h);
    let tag = 'Bình thường', color = 'green';
    if (bmi < 18.5) { tag = 'Thiếu cân'; color = 'blue'; }
    else if (bmi >= 25 && bmi <= 29.9) { tag = 'Thừa cân'; color = 'orange'; }
    else if (bmi >= 30) { tag = 'Béo phì'; color = 'red'; }
    return { value: bmi.toFixed(1), tag, color };
  };

  // --- Dashboard Logic ---
  const dashStats = useMemo(() => {
    const thisMonth = dayjs().format('YYYY-MM');
    const monthWk = workouts.filter(w => w.date.startsWith(thisMonth) && w.status === 'Hoàn thành');
    const totalCal = monthWk.reduce((s, w) => s + w.calories, 0);
    
    let streak = 0;
    let checkDate = dayjs();
    const completedDates = new Set(workouts.filter(w => w.status === 'Hoàn thành').map(w => w.date));
    while (completedDates.has(checkDate.format('YYYY-MM-DD'))) { streak++; checkDate = checkDate.subtract(1, 'day'); }
    
    const goalProgress = goals.length ? Math.round((goals.filter(g => g.status === 'Đã đạt').length / goals.length) * 100) : 0;
    
    const weeks = [0, 0, 0, 0];
    monthWk.forEach(w => {
      const day = dayjs(w.date).date();
      if (day <= 7) weeks[0]++; else if (day <= 14) weeks[1]++; else if (day <= 21) weeks[2]++; else weeks[3]++;
    });

    const sortedMetrics = [...metrics].sort((a, b) => dayjs(a.date).unix() - dayjs(b.date).unix()).slice(-10);

    return { monthTotal: monthWk.length, totalCal, streak, goalProgress, weeks, sortedMetrics };
  }, [workouts, metrics, goals]);

  // --- Handlers ---
  const handleSaveWk = (v: any) => {
    const d = { ...v, date: v.date.format('YYYY-MM-DD') };
    if (editingId) setWorkouts(workouts.map(w => w.id === editingId ? { ...w, ...d } : w));
    else setWorkouts([{ id: Date.now().toString(), ...d }, ...workouts]);
    setIsWkModal(false); formWk.resetFields(); message.success('Lưu nhật ký thành công!');
  };

  const handleSaveMet = (v: any) => {
    const d = { ...v, date: v.date.format('YYYY-MM-DD') };
    if (editingId) setMetrics(metrics.map(m => m.id === editingId ? { ...m, ...d } : m));
    else setMetrics([{ id: Date.now().toString(), ...d }, ...metrics]);
    setIsMetModal(false); formMet.resetFields(); message.success('Lưu chỉ số thành công!');
  };

  const handleSaveGoal = (v: any) => {
    const d = { ...v, current: 0, status: 'Đang thực hiện', deadline: v.deadline.format('YYYY-MM-DD') };
    if (editingId) setGoals(goals.map(g => g.id === editingId ? { ...g, ...v, deadline: v.deadline.format('YYYY-MM-DD') } : g));
    else setGoals([...goals, { id: Date.now().toString(), ...d }]);
    setIsGoalDrawer(false); formGoal.resetFields(); message.success('Tạo mục tiêu thành công!');
  };

  const handleUpdateGoalCurrent = (id: string, val: number | null) => {
    if (val === null) return;
    setGoals(goals.map(g => {
      if (g.id !== id) return g;
      const newStatus = val >= g.target ? 'Đã đạt' : g.status;
      if (newStatus === 'Đã đạt' && g.status !== 'Đã đạt') message.success(`Chúc mừng! Bạn đã đạt mục tiêu: ${g.name}`);
      return { ...g, current: val, status: newStatus as any };
    }));
  };

  const handleSaveEx = (v: any) => {
    if (editingId) setExercises(exercises.map(e => e.id === editingId ? { ...e, ...v } : e));
    else setExercises([{ id: Date.now().toString(), ...v }, ...exercises]);
    setIsExModal(false); formEx.resetFields(); message.success('Lưu bài tập thành công!');
  };

  return (
    <PageContainer title="Ứng dụng Theo dõi Sức khỏe & Thể dục">
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          
          <Tabs.TabPane tab={<span><TrophyOutlined />Dashboard</span>} key="1">
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
              <Col xs={12} md={6}><Card><Statistic title="Buổi tập tháng này" value={dashStats.monthTotal} prefix={<CheckCircleOutlined style={{color:'#52c41a'}}/>} /></Card></Col>
              <Col xs={12} md={6}><Card><Statistic title="Calo đã đốt" value={dashStats.totalCal} prefix={<FireOutlined style={{color:'#ff4d4f'}}/>} suffix="kcal" /></Card></Col>
              <Col xs={12} md={6}><Card><Statistic title="Streak (Ngày liên tiếp)" value={dashStats.streak} prefix={<CalendarOutlined style={{color:'#1890ff'}}/>} /></Card></Col>
              <Col xs={12} md={6}><Card><Statistic title="Mục tiêu hoàn thành" value={dashStats.goalProgress} suffix="%" /></Card></Col>
            </Row>

            <Row gutter={24}>
              <Col xs={24} lg={16}>
                <Card title="Biểu đồ tập luyện (Tuần trong tháng)" style={{ marginBottom: 24 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-end', height: 200, gap: '2%', justifyContent: 'space-around', borderBottom: '1px solid #f0f0f0', paddingBottom: 10 }}>
                    {dashStats.weeks.map((val, idx) => (
                      <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '20%' }}>
                        <div style={{ height: `${(val / (Math.max(...dashStats.weeks) || 1)) * 100}%`, width: '100%', background: '#1890ff', borderRadius: '4px 4px 0 0', transition: 'height 0.3s' }}></div>
                        <Text style={{ marginTop: 8 }}>Tuần {idx + 1}</Text>
                        <Text strong>{val} buổi</Text>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card title="Sự thay đổi Cân nặng (kg)">
                  {dashStats.sortedMetrics.length > 1 ? (
                    <div style={{ height: 200, width: '100%', position: 'relative' }}>
                      <svg viewBox="0 0 100 50" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                        <polyline 
                          points={dashStats.sortedMetrics.map((m, i) => `${(i / (dashStats.sortedMetrics.length - 1)) * 100},${50 - ((m.weight - 40) / 60) * 50}`).join(' ')} 
                          fill="none" stroke="#52c41a" strokeWidth="2" 
                        />
                        {dashStats.sortedMetrics.map((m, i) => (
                          <circle key={i} cx={(i / (dashStats.sortedMetrics.length - 1)) * 100} cy={50 - ((m.weight - 40) / 60) * 50} r="1.5" fill="#1890ff" />
                        ))}
                      </svg>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10 }}>
                        {dashStats.sortedMetrics.map(m => <Text type="secondary" style={{fontSize: 10}} key={m.id}>{dayjs(m.date).format('DD/MM')}</Text>)}
                      </div>
                    </div>
                  ) : <Text type="secondary">Chưa đủ dữ liệu để vẽ biểu đồ.</Text>}
                </Card>
              </Col>
              <Col xs={24} lg={8}>
                <Card title="5 Buổi tập gần nhất">
                  <Timeline>
                    {workouts.slice(0, 5).map(w => (
                      <Timeline.Item key={w.id} color={w.status === 'Hoàn thành' ? 'green' : 'red'}>
                        <Text strong>{w.type}</Text> - {dayjs(w.date).format('DD/MM/YYYY')} <br/>
                        <Text type="secondary">{w.duration} phút | Đốt {w.calories} kcal</Text>
                      </Timeline.Item>
                    ))}
                  </Timeline>
                </Card>
              </Col>
            </Row>
          </Tabs.TabPane>

          <Tabs.TabPane tab="Nhật ký Tập luyện" key="2">
            <Row justify="space-between" style={{ marginBottom: 16 }}>
              <Col><Button type="primary" icon={<PlusOutlined />} onClick={() => {setEditingId(null); formWk.resetFields(); formWk.setFieldsValue({ status: 'Hoàn thành', date: dayjs() }); setIsWkModal(true);}}>Thêm buổi tập</Button></Col>
              <Col><Input prefix={<SearchOutlined />} placeholder="Tìm loại bài tập..." value={workoutSearch} onChange={e => setWorkoutSearch(e.target.value)} style={{ width: 250 }} allowClear/></Col>
            </Row>
            <Table dataSource={workouts.filter(w => w.type.toLowerCase().includes(workoutSearch.toLowerCase()))} rowKey="id" columns={[
              { title: 'Ngày', dataIndex: 'date', sorter: (a,b) => dayjs(a.date).unix() - dayjs(b.date).unix() },
              { title: 'Loại bài', dataIndex: 'type', render: (t) => <Tag color="blue">{t}</Tag> },
              { title: 'Thời lượng', dataIndex: 'duration', render: (v) => `${v} phút` },
              { title: 'Calo', dataIndex: 'calories', render: (v) => <Text type="danger">{v} kcal</Text> },
              { title: 'Trạng thái', dataIndex: 'status', render: (s) => <Tag color={s==='Hoàn thành'?'green':'red'}>{s}</Tag> },
              { title: 'Ghi chú', dataIndex: 'note' },
              { title: 'Thao tác', render: (_, r) => <Space>
                  <Button size="small" icon={<EditOutlined/>} onClick={()=>{setEditingId(r.id); formWk.setFieldsValue({...r, date: dayjs(r.date)}); setIsWkModal(true);}}/>
                  <Popconfirm title="Xóa buổi tập này?" onConfirm={()=>setWorkouts(workouts.filter(w=>w.id!==r.id))}><Button danger size="small" icon={<DeleteOutlined/>}/></Popconfirm>
                </Space> }
            ]} pagination={{ pageSize: 5 }} />
          </Tabs.TabPane>

          <Tabs.TabPane tab={<span><HeartOutlined />Chỉ số Sức khỏe</span>} key="3">
            <Button type="primary" icon={<PlusOutlined />} onClick={() => {setEditingId(null); formMet.resetFields(); formMet.setFieldsValue({ date: dayjs() }); setIsMetModal(true);}} style={{ marginBottom: 16 }}>Ghi nhận chỉ số</Button>
            <Table dataSource={metrics} rowKey="id" columns={[
              { title: 'Ngày', dataIndex: 'date' },
              { title: 'Cân nặng', dataIndex: 'weight', render: (v) => <b>{v} kg</b> },
              { title: 'Chiều cao', dataIndex: 'height', render: (v) => `${v} cm` },
              { title: 'Nhịp tim nghỉ', dataIndex: 'heartRate', render: (v) => `${v} bpm` },
              { title: 'Giờ ngủ', dataIndex: 'sleepHours', render: (v) => `${v}h` },
              { title: 'BMI', align: 'center' as const, render: (_, r) => {
                  const bmi = calcBMI(r.weight, r.height);
                  return <Tag color={bmi.color}>{bmi.value} ({bmi.tag})</Tag>;
                } 
              },
              { title: 'Thao tác', render: (_, r) => <Space>
                  <Button size="small" icon={<EditOutlined/>} onClick={()=>{setEditingId(r.id); formMet.setFieldsValue({...r, date: dayjs(r.date)}); setIsMetModal(true);}}/>
                  <Popconfirm title="Xóa?" onConfirm={()=>setMetrics(metrics.filter(m=>m.id!==r.id))}><Button danger size="small" icon={<DeleteOutlined/>}/></Popconfirm>
                </Space> }
            ]} pagination={{ pageSize: 5 }} />
          </Tabs.TabPane>

          <Tabs.TabPane tab="Quản lý Mục tiêu" key="4">
            <Row justify="space-between" style={{ marginBottom: 20 }}>
              <Col><Button type="primary" onClick={() => {setEditingId(null); formGoal.resetFields(); setIsGoalDrawer(true);}}>Tạo Mục tiêu</Button></Col>
              <Col>
                <Segmented options={['Tất cả', 'Đang thực hiện', 'Đã đạt', 'Đã hủy']} value={goalStatus} onChange={setGoalStatus} />
              </Col>
            </Row>
            <Row gutter={[16, 16]}>
              {goals.filter(g => goalStatus === 'Tất cả' || g.status === goalStatus).map(g => (
                <Col xs={24} md={12} lg={8} key={g.id}>
                  <Card actions={[
                    <Popconfirm title="Bạn muốn xóa mục tiêu này?" onConfirm={()=>setGoals(goals.filter(x=>x.id!==g.id))}><Button danger type="text">Xóa</Button></Popconfirm>,
                    <Button type="link" onClick={()=>{setEditingId(g.id); formGoal.setFieldsValue({...g, deadline: dayjs(g.deadline)}); setIsGoalDrawer(true);}}>Sửa form</Button>
                  ]}>
                    <Row justify="space-between"><Title level={5}>{g.name}</Title><Tag color={g.status==='Đã đạt'?'green':g.status==='Đã hủy'?'red':'blue'}>{g.status}</Tag></Row>
                    <Text type="secondary">{g.type} - Deadline: {dayjs(g.deadline).format('DD/MM/YYYY')}</Text>
                    <div style={{ marginTop: 16, marginBottom: 8 }}>
                      <Text strong>Cập nhật hiện tại: </Text>
                      <InputNumber size="small" min={0} value={g.current} onChange={(v) => handleUpdateGoalCurrent(g.id, v)} /> / {g.target}
                    </div>
                    <Progress percent={Math.min(100, Math.round((g.current / g.target) * 100))} status={g.status === 'Đã đạt' ? 'success' : 'active'} />
                  </Card>
                </Col>
              ))}
            </Row>
          </Tabs.TabPane>

          <Tabs.TabPane tab="Thư viện Bài tập" key="5">
            <Row gutter={16} style={{ marginBottom: 20 }}>
              <Col><Button type="primary" onClick={() => {setEditingId(null); formEx.resetFields(); setIsExModal(true);}}>Thêm Bài tập</Button></Col>
              <Col><Input placeholder="Tìm tên bài..." value={exSearch} onChange={e=>setExSearch(e.target.value)} allowClear /></Col>
              <Col>
                <Select placeholder="Lọc nhóm cơ" allowClear style={{ width: 150 }} onChange={setExMuscle}>
                  <Option value="Chest">Ngực (Chest)</Option><Option value="Legs">Chân (Legs)</Option><Option value="Back">Lưng (Back)</Option>
                  <Option value="Arms">Tay (Arms)</Option><Option value="Core">Bụng (Core)</Option>
                </Select>
              </Col>
            </Row>
            <Row gutter={[16, 16]}>
              {exercises.filter(e => e.name.toLowerCase().includes(exSearch.toLowerCase()) && (!exMuscle || e.muscle === exMuscle)).map(e => (
                <Col xs={24} sm={12} md={8} key={e.id}>
                  <Card hoverable actions={[
                    <Button type="link" onClick={() => setViewExercise(e)}>Xem chi tiết</Button>,
                    <EditOutlined onClick={()=>{setEditingId(e.id); formEx.setFieldsValue(e); setIsExModal(true);}} />,
                    <Popconfirm title="Xóa?" onConfirm={()=>setExercises(exercises.filter(x=>x.id!==e.id))}><DeleteOutlined style={{color:'red'}}/></Popconfirm>
                  ]}>
                    <Card.Meta 
                      title={e.name} 
                      description={
                        <>
                          <Space style={{ marginBottom: 8 }}><Tag color="purple">{e.muscle}</Tag><Tag color={e.difficulty==='Khó'?'red':e.difficulty==='Dễ'?'green':'orange'}>{e.difficulty}</Tag></Space><br/>
                          <Text type="secondary" ellipsis>{e.desc}</Text><br/>
                          <Text type="danger" style={{ fontSize: 12 }}><FireOutlined /> ~{e.calPerHour} kcal/giờ</Text>
                        </>
                      } 
                    />
                  </Card>
                </Col>
              ))}
            </Row>
          </Tabs.TabPane>

        </Tabs>
      </Card>

      <Modal title={editingId ? "Sửa Nhật ký" : "Thêm Buổi tập"} visible={isWkModal} onOk={() => formWk.submit()} onCancel={() => setIsWkModal(false)}>
        <Form form={formWk} layout="vertical" onFinish={handleSaveWk}>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="date" label="Ngày tập" rules={[{ required: true }]}><DatePicker style={{width:'100%'}} format="YYYY-MM-DD" /></Form.Item></Col>
            <Col span={12}><Form.Item name="type" label="Loại bài tập" rules={[{ required: true }]}><Select><Option value="Cardio">Cardio</Option><Option value="Strength">Sức mạnh (Strength)</Option><Option value="Yoga">Yoga</Option><Option value="HIIT">HIIT</Option><Option value="Other">Khác</Option></Select></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="duration" label="Thời lượng (Phút)" rules={[{ required: true }]}><InputNumber min={1} style={{width:'100%'}} /></Form.Item></Col>
            <Col span={12}><Form.Item name="calories" label="Calo đốt (kcal)" rules={[{ required: true }]}><InputNumber min={0} style={{width:'100%'}} /></Form.Item></Col>
          </Row>
          <Form.Item name="note" label="Ghi chú"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="status" label="Trạng thái"><Select><Option value="Hoàn thành">Hoàn thành</Option><Option value="Bỏ lỡ">Bỏ lỡ</Option></Select></Form.Item>
        </Form>
      </Modal>

      <Modal title="Cập nhật Chỉ số Sức khỏe" visible={isMetModal} onOk={() => formMet.submit()} onCancel={() => setIsMetModal(false)}>
        <Form form={formMet} layout="vertical" onFinish={handleSaveMet}>
          <Form.Item name="date" label="Ngày" rules={[{ required: true }]}><DatePicker style={{width:'100%'}} format="YYYY-MM-DD" /></Form.Item>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="weight" label="Cân nặng (kg)" rules={[{ required: true }]}><InputNumber style={{width:'100%'}} /></Form.Item></Col>
            <Col span={12}><Form.Item name="height" label="Chiều cao (cm)" rules={[{ required: true }]}><InputNumber style={{width:'100%'}} /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="heartRate" label="Nhịp tim nghỉ (bpm)"><InputNumber style={{width:'100%'}} /></Form.Item></Col>
            <Col span={12}><Form.Item name="sleepHours" label="Giờ ngủ (tiếng)"><InputNumber style={{width:'100%'}} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>

      <Drawer title={editingId ? "Sửa Mục tiêu" : "Tạo Mục tiêu Mới"} width={400} visible={isGoalDrawer} onClose={() => setIsGoalDrawer(false)} extra={<Space><Button onClick={() => setIsGoalDrawer(false)}>Hủy</Button><Button type="primary" onClick={() => formGoal.submit()}>Lưu</Button></Space>}>
        <Form form={formGoal} layout="vertical" onFinish={handleSaveGoal}>
          <Form.Item name="name" label="Tên mục tiêu" rules={[{ required: true }]}><Input placeholder="VD: Chạy 50km, Giảm 3kg..." /></Form.Item>
          <Form.Item name="type" label="Loại mục tiêu" rules={[{ required: true }]}><Select><Option value="Giảm cân">Giảm cân</Option><Option value="Tăng cơ">Tăng cơ</Option><Option value="Cải thiện sức bền">Sức bền</Option><Option value="Khác">Khác</Option></Select></Form.Item>
          <Form.Item name="target" label="Giá trị muốn đạt tới (Target)" rules={[{ required: true }]}><InputNumber style={{width:'100%'}} /></Form.Item>
          <Form.Item name="deadline" label="Ngày hoàn thành (Deadline)" rules={[{ required: true }]}><DatePicker style={{width:'100%'}} format="YYYY-MM-DD" /></Form.Item>
        </Form>
      </Drawer>

      <Modal title={editingId ? "Sửa Bài tập" : "Thêm Bài tập"} visible={isExModal} onOk={() => formEx.submit()} onCancel={() => setIsExModal(false)}>
        <Form form={formEx} layout="vertical" onFinish={handleSaveEx}>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="name" label="Tên bài tập" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="muscle" label="Nhóm cơ" rules={[{ required: true }]}><Select><Option value="Chest">Ngực</Option><Option value="Back">Lưng</Option><Option value="Legs">Chân</Option><Option value="Shoulders">Vai</Option><Option value="Arms">Tay</Option><Option value="Core">Bụng</Option><Option value="Full Body">Toàn thân</Option></Select></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="difficulty" label="Mức độ" rules={[{ required: true }]}><Select><Option value="Dễ">Dễ</Option><Option value="Trung bình">Trung bình</Option><Option value="Khó">Khó</Option></Select></Form.Item></Col>
            <Col span={12}><Form.Item name="calPerHour" label="Calo đốt/giờ" rules={[{ required: true }]}><InputNumber min={0} style={{width:'100%'}} /></Form.Item></Col>
          </Row>
          <Form.Item name="desc" label="Mô tả ngắn"><Input /></Form.Item>
          <Form.Item name="detail" label="Hướng dẫn chi tiết"><Input.TextArea rows={4} /></Form.Item>
        </Form>
      </Modal>

      <Modal title={`Hướng dẫn: ${viewExercise?.name}`} visible={!!viewExercise} onCancel={() => setViewExercise(null)} footer={[<Button key="close" onClick={() => setViewExercise(null)}>Đóng</Button>]}>
        {viewExercise && (
          <div>
            <Space style={{ marginBottom: 16 }}><Tag color="blue">{viewExercise.muscle}</Tag><Tag color="orange">{viewExercise.difficulty}</Tag><Tag color="red"><FireOutlined/> {viewExercise.calPerHour} kcal/h</Tag></Space>
            <Paragraph strong>{viewExercise.desc}</Paragraph>
            <Divider>Các bước thực hiện</Divider>
            <Paragraph style={{ whiteSpace: 'pre-wrap' }}>{viewExercise.detail}</Paragraph>
          </div>
        )}
      </Modal>

    </PageContainer>
  );
};


export default TH08;