import React, { useState, useEffect, useMemo } from 'react';
import { Card, Tabs, Button, Table, Modal, Form, Input, InputNumber, Select, DatePicker, TimePicker, Popconfirm, message, Space, Tag, Row, Col, Statistic, Rate, Typography } from 'antd';
import { PageContainer } from '@ant-design/pro-components';
import { PlusOutlined, EditOutlined, DeleteOutlined, CheckCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';

dayjs.extend(isSameOrBefore);
dayjs.extend(isSameOrAfter);

const { Option } = Select;
const { TextArea } = Input;
const { Text } = Typography;

// --- Định nghĩa Kiểu dữ liệu ---
interface Employee { id: string; name: string; maxCustomers: number; schedule: string; }
interface Service { id: string; name: string; price: number; duration: number; }
interface Review { rating: number; comment: string; reply?: string; }
interface Appointment { 
  id: string; customerName: string; phone: string; serviceId: string; employeeId: string; 
  date: string; time: string; status: 'Chờ duyệt' | 'Xác nhận' | 'Hoàn thành' | 'Hủy'; review?: Review; 
}

// --- Dữ liệu Mặc định ---
const defaultEmployees = [
  { id: 'e1', name: 'Hoàng Quốc Vượng(Thợ chính)', maxCustomers: 5, schedule: '09:00 - 17:00' },
  { id: 'e2', name: 'Trần Hà Linh (Spa)', maxCustomers: 3, schedule: '10:00 - 18:00' }
];
const defaultServices = [
  { id: 's1', name: 'Cắt tóc nam', price: 100000, duration: 30 },
  { id: 's2', name: 'Chăm sóc da mặt (Spa)', price: 300000, duration: 60 }
];

const AppointmentBooking: React.FC = () => {
  // --- States (Lưu LocalStorage) ---
  const [employees, setEmployees] = useState<Employee[]>(() => {
    const saved = localStorage.getItem('employees');
    return saved ? JSON.parse(saved) : defaultEmployees;
  });
  const [services, setServices] = useState<Service[]>(() => {
    const saved = localStorage.getItem('services');
    return saved ? JSON.parse(saved) : defaultServices;
  });
  const [appointments, setAppointments] = useState<Appointment[]>(() => {
    const saved = localStorage.getItem('appointments');
    return saved ? JSON.parse(saved) : [];
  });

  // --- UI States ---
  const [activeTab, setActiveTab] = useState('1');
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // State lọc tháng cho Thống kê
  const [statMonth, setStatMonth] = useState<string>(dayjs().format('YYYY-MM'));
  
  // Modals
  const [isEmpModal, setIsEmpModal] = useState(false);
  const [isSvcModal, setIsSvcModal] = useState(false);
  const [isApptModal, setIsApptModal] = useState(false);
  const [isReviewModal, setIsReviewModal] = useState(false);
  const [isReplyModal, setIsReplyModal] = useState(false);

  // Forms
  const [formEmp] = Form.useForm();
  const [formSvc] = Form.useForm();
  const [formAppt] = Form.useForm();
  const [formReview] = Form.useForm();
  const [formReply] = Form.useForm();

  // Sync to LocalStorage
  useEffect(() => { localStorage.setItem('employees', JSON.stringify(employees)); }, [employees]);
  useEffect(() => { localStorage.setItem('services', JSON.stringify(services)); }, [services]);
  useEffect(() => { localStorage.setItem('appointments', JSON.stringify(appointments)); }, [appointments]);

  // --- Helpers ---
  const formatMoney = (val: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);

  // --- Logic: Nhân viên & Dịch vụ ---
  const handleSaveEmp = (v: any) => {
    if (editingId) setEmployees(employees.map(e => e.id === editingId ? { ...e, ...v } : e));
    else setEmployees([...employees, { id: Date.now().toString(), ...v }]);
    setIsEmpModal(false); formEmp.resetFields(); message.success('Lưu nhân viên thành công');
  };

  const handleSaveSvc = (v: any) => {
    if (editingId) setServices(services.map(s => s.id === editingId ? { ...s, ...v } : s));
    else setServices([...services, { id: Date.now().toString(), ...v }]);
    setIsSvcModal(false); formSvc.resetFields(); message.success('Lưu dịch vụ thành công');
  };

  // --- Logic: Đặt Lịch & Validation Trùng ---
  const handleSaveAppt = (v: any) => {
    const selectedDate = v.date.format('YYYY-MM-DD');
    const selectedTime = v.time.format('HH:mm');
    const svc = services.find(s => s.id === v.serviceId);
    const emp = employees.find(e => e.id === v.employeeId);
    
    if (!svc || !emp) return;

    // 1. Kiểm tra giới hạn khách/ngày
    const empApptsToday = appointments.filter(a => a.employeeId === emp.id && a.date === selectedDate && a.status !== 'Hủy' && a.id !== editingId);
    if (empApptsToday.length >= emp.maxCustomers) {
      message.error(`Nhân viên ${emp.name} đã nhận đủ tối đa ${emp.maxCustomers} khách trong ngày ${selectedDate}!`);
      return;
    }

    // 2. Kiểm tra trùng lịch
    const newStart = dayjs(`${selectedDate} ${selectedTime}`);
    const newEnd = newStart.add(svc.duration, 'minute');

    const isOverlap = empApptsToday.some(a => {
      const aSvc = services.find(s => s.id === a.serviceId);
      if (!aSvc) return false;
      const existStart = dayjs(`${a.date} ${a.time}`);
      const existEnd = existStart.add(aSvc.duration, 'minute');
      return (newStart.isBefore(existEnd) && newEnd.isAfter(existStart));
    });

    if (isOverlap) {
      message.error(`Khung giờ này nhân viên ${emp.name} đã có lịch bận. Vui lòng chọn giờ khác!`);
      return;
    }

    const newAppt = {
      id: editingId || Date.now().toString(),
      customerName: v.customerName,
      phone: v.phone,
      serviceId: v.serviceId,
      employeeId: v.employeeId,
      date: selectedDate,
      time: selectedTime,
      status: editingId ? (appointments.find(a=>a.id===editingId)?.status || 'Chờ duyệt') : 'Chờ duyệt' as any,
    };

    if (editingId) setAppointments(appointments.map(a => a.id === editingId ? { ...a, ...newAppt } : a));
    else setAppointments([...appointments, newAppt]);
    
    setIsApptModal(false); formAppt.resetFields(); message.success('Lưu lịch hẹn thành công');
  };

  const updateApptStatus = (id: string, status: any) => {
    setAppointments(appointments.map(a => a.id === id ? { ...a, status } : a));
    message.success(`Đã cập nhật trạng thái: ${status}`);
  };

  // --- Logic: Đánh giá ---
  const handleSubmitReview = (v: any) => {
    setAppointments(appointments.map(a => a.id === editingId ? { ...a, review: { rating: v.rating, comment: v.comment } } : a));
    setIsReviewModal(false); formReview.resetFields(); message.success('Cảm ơn bạn đã đánh giá!');
  };

  const handleSubmitReply = (v: any) => {
    setAppointments(appointments.map(a => a.id === editingId && a.review ? { ...a, review: { ...a.review, reply: v.reply } } : a));
    setIsReplyModal(false); formReply.resetFields(); message.success('Đã gửi phản hồi!');
  };

  // --- THỐNG KÊ CHI TIẾT 
  const empRatings = employees.map(emp => {
    const empApps = appointments.filter(a => a.employeeId === emp.id && a.review);
    const avg = empApps.length ? empApps.reduce((s, a) => s + (a.review?.rating || 0), 0) / empApps.length : 0;
    return { ...emp, avgRating: avg.toFixed(1), reviewCount: empApps.length };
  });

  // 1. Lọc lịch hẹn theo Tháng được chọn
  const monthlyAppointments = appointments.filter(a => a.date.startsWith(statMonth));
  const completedMonthlyApps = monthlyAppointments.filter(a => a.status === 'Hoàn thành');
  
  // 2. Doanh thu theo Nhân viên 
  const revenueByEmployee = employees.map(emp => {
    const apps = completedMonthlyApps.filter(a => a.employeeId === emp.id);
    const rev = apps.reduce((sum, a) => sum + (services.find(s => s.id === a.serviceId)?.price || 0), 0);
    return { id: emp.id, name: emp.name, count: apps.length, revenue: rev };
  });

  // 3. Doanh thu theo Dịch vụ 
  const revenueByService = services.map(svc => {
    const apps = completedMonthlyApps.filter(a => a.serviceId === svc.id);
    const rev = apps.length * svc.price;
    return { id: svc.id, name: svc.name, count: apps.length, revenue: rev };
  });

  // Tổng quan tháng
  const totalMonthlyRevenue = completedMonthlyApps.reduce((sum, a) => sum + (services.find(s => s.id === a.serviceId)?.price || 0), 0);

  // --- Cấu hình Cột ---
  const apptColumns = [
    { title: 'Khách hàng', dataIndex: 'customerName' },
    { title: 'SĐT', dataIndex: 'phone' },
    { title: 'Dịch vụ', render: (_:any, r:Appointment) => services.find(s=>s.id===r.serviceId)?.name },
    { title: 'Nhân viên', render: (_:any, r:Appointment) => employees.find(e=>e.id===r.employeeId)?.name },
    { title: 'Thời gian', render: (_:any, r:Appointment) => <b>{r.time} - {r.date}</b> },
    { title: 'Trạng thái', render: (_:any, r:Appointment) => {
        let color = r.status==='Hoàn thành'?'green':r.status==='Xác nhận'?'blue':r.status==='Hủy'?'red':'orange';
        return <Select value={r.status} style={{ width: 120, color }} onChange={(v) => updateApptStatus(r.id, v)}>
            <Option value="Chờ duyệt">Chờ duyệt</Option><Option value="Xác nhận">Xác nhận</Option>
            <Option value="Hoàn thành">Hoàn thành</Option><Option value="Hủy">Hủy</Option>
        </Select>
    }},
    { title: 'Đánh giá', align: 'center' as const, render: (_:any, r:Appointment) => (
        r.status === 'Hoàn thành' ? (
          r.review ? <Rate disabled defaultValue={r.review.rating} style={{fontSize: 14}} /> 
                   : <Button size="small" type="dashed" onClick={()=>{setEditingId(r.id); setIsReviewModal(true);}}>Đánh giá</Button>
        ) : <Text type="secondary">-</Text>
    )}
  ];

  return (
    <PageContainer title="Hệ thống Quản lý Đặt lịch Dịch vụ">
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          
          <Tabs.TabPane tab="1. Quản lý Nhân viên & Dịch vụ" key="1">
            <Row gutter={24}>
              <Col span={12}>
                <Card title="Danh sách Dịch vụ" extra={<Button type="primary" size="small" icon={<PlusOutlined/>} onClick={() => {setEditingId(null); formSvc.resetFields(); setIsSvcModal(true);}}>Thêm</Button>}>
                  <Table dataSource={services} rowKey="id" size="small" pagination={{ pageSize: 5 }} columns={[
                    { title: 'Tên DV', dataIndex: 'name' }, { title: 'Giá', render: (_, r) => formatMoney(r.price) }, { title: 'Thời gian', render: (_, r) => `${r.duration} phút` },
                    { title: 'Sửa/Xóa', render: (_, r) => <Space><Button size="small" icon={<EditOutlined/>} onClick={()=>{setEditingId(r.id); formSvc.setFieldsValue(r); setIsSvcModal(true);}}/><Popconfirm title="Xóa?" onConfirm={()=>setServices(services.filter(s=>s.id!==r.id))}><Button danger size="small" icon={<DeleteOutlined/>}/></Popconfirm></Space> }
                  ]} />
                </Card>
              </Col>
              <Col span={12}>
                <Card title="Danh sách Nhân viên" extra={<Button type="primary" size="small" icon={<PlusOutlined/>} onClick={() => {setEditingId(null); formEmp.resetFields(); setIsEmpModal(true);}}>Thêm</Button>}>
                  <Table dataSource={empRatings} rowKey="id" size="small" pagination={{ pageSize: 5 }} columns={[
                    { title: 'Tên', dataIndex: 'name' }, { title: 'Lịch làm', dataIndex: 'schedule' }, { title: 'Giới hạn', render: (_, r) => `${r.maxCustomers} khách/ngày` }, { title: 'Đánh giá', render: (_, r) => <><Rate disabled allowHalf value={Number(r.avgRating)} style={{fontSize:12}}/><br/><small>({r.reviewCount} lượt)</small></> },
                    { title: 'Sửa/Xóa', render: (_, r) => <Space><Button size="small" icon={<EditOutlined/>} onClick={()=>{setEditingId(r.id); formEmp.setFieldsValue(r); setIsEmpModal(true);}}/><Popconfirm title="Xóa?" onConfirm={()=>setEmployees(employees.filter(e=>e.id!==r.id))}><Button danger size="small" icon={<DeleteOutlined/>}/></Popconfirm></Space> }
                  ]} />
                </Card>
              </Col>
            </Row>
          </Tabs.TabPane>

          <Tabs.TabPane tab="2. Quản lý Lịch hẹn" key="2">
            <Button type="primary" icon={<PlusOutlined/>} style={{marginBottom: 16}} onClick={() => {setEditingId(null); formAppt.resetFields(); setIsApptModal(true);}}>Đặt lịch mới</Button>
            <Table dataSource={appointments} rowKey="id" columns={apptColumns} />
          </Tabs.TabPane>

          <Tabs.TabPane tab="3. Ý kiến Khách hàng" key="3">
            <Table dataSource={appointments.filter(a => a.review)} rowKey="id" columns={[
              { title: 'Khách hàng', render: (_:any, r:Appointment) => r.customerName },
              { title: 'Nhân viên', render: (_:any, r:Appointment) => employees.find(e=>e.id===r.employeeId)?.name },
              { title: 'Đánh giá', render: (_:any, r:Appointment) => <Rate disabled defaultValue={r.review?.rating} style={{fontSize: 14}} /> },
              { title: 'Nhận xét', render: (_:any, r:Appointment) => r.review?.comment },
              { title: 'Phản hồi của NV', render: (_:any, r:Appointment) => r.review?.reply ? <i>{r.review.reply}</i> : <Button size="small" onClick={()=>{setEditingId(r.id); setIsReplyModal(true);}}>Trả lời</Button> }
            ]} />
          </Tabs.TabPane>

          {/* --- THỐNG KÊ & BÁO CÁO --- */}
          <Tabs.TabPane tab="4. Thống kê & Báo cáo" key="4">
            <Row justify="space-between" align="middle" style={{ marginBottom: 20 }}>
              <Col><Text strong style={{ fontSize: 16 }}>Báo cáo Tháng:</Text></Col>
             <DatePicker picker="month" value={dayjs(statMonth) as any} onChange={(d) => setStatMonth(d ? d.format('YYYY-MM') : dayjs().format('YYYY-MM'))} allowClear={false} />
            </Row>

            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
              <Col span={8}><Card><Statistic title="Số lịch hẹn trong tháng" value={monthlyAppointments.length} /></Card></Col>
              <Col span={8}><Card><Statistic title="Đã hoàn thành" value={completedMonthlyApps.length} valueStyle={{ color: '#3f8600' }} prefix={<CheckCircleOutlined />} /></Card></Col>
              <Col span={8}><Card><Statistic title="Doanh thu Tháng" value={totalMonthlyRevenue} formatter={(val) => formatMoney(Number(val))} /></Card></Col>
            </Row>

            <Row gutter={24}>
              <Col span={12}>
                <Card title="Doanh thu theo Nhân viên" size="small">
                  <Table dataSource={revenueByEmployee} rowKey="id" pagination={false} size="small" columns={[
                    { title: 'Nhân viên', dataIndex: 'name' },
                    { title: 'Số ca hoàn thành', dataIndex: 'count', align: 'center' as const },
                    { title: 'Doanh thu', render: (_, r) => <Text strong type="success">{formatMoney(r.revenue)}</Text> }
                  ]} />
                </Card>
              </Col>
              <Col span={12}>
                <Card title="Doanh thu theo Dịch vụ" size="small">
                  <Table dataSource={revenueByService} rowKey="id" pagination={false} size="small" columns={[
                    { title: 'Dịch vụ', dataIndex: 'name' },
                    { title: 'Số lượt dùng', dataIndex: 'count', align: 'center' as const },
                    { title: 'Doanh thu', render: (_, r) => <Text strong type="success">{formatMoney(r.revenue)}</Text> }
                  ]} />
                </Card>
              </Col>
            </Row>
          </Tabs.TabPane>

        </Tabs>
      </Card>

      {/* --- MODALS --- */}
      <Modal title={editingId ? "Sửa Dịch vụ" : "Thêm Dịch vụ"} visible={isSvcModal} onOk={() => formSvc.submit()} onCancel={() => setIsSvcModal(false)}>
        <Form form={formSvc} layout="vertical" onFinish={handleSaveSvc}>
          <Form.Item name="name" label="Tên dịch vụ" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="price" label="Giá (VNĐ)" rules={[{ required: true }]}><InputNumber style={{width:'100%'}} min={0} step={10000} /></Form.Item>
          <Form.Item name="duration" label="Thời gian thực hiện (Phút)" rules={[{ required: true }]}><InputNumber style={{width:'100%'}} min={5} /></Form.Item>
        </Form>
      </Modal>

      <Modal title={editingId ? "Sửa Nhân viên" : "Thêm Nhân viên"} visible={isEmpModal} onOk={() => formEmp.submit()} onCancel={() => setIsEmpModal(false)}>
        <Form form={formEmp} layout="vertical" onFinish={handleSaveEmp}>
          <Form.Item name="name" label="Tên nhân viên" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="schedule" label="Khung giờ làm việc (VD: 09:00 - 17:00)" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="maxCustomers" label="Giới hạn khách tối đa/ngày" rules={[{ required: true }]}><InputNumber style={{width:'100%'}} min={1} /></Form.Item>
        </Form>
      </Modal>

      <Modal title={editingId ? "Sửa Lịch Hẹn" : "Đặt Lịch Mới"} visible={isApptModal} onOk={() => formAppt.submit()} onCancel={() => setIsApptModal(false)}>
        <Form form={formAppt} layout="vertical" onFinish={handleSaveAppt}>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="customerName" label="Tên khách hàng" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="phone" label="Số điện thoại" rules={[{ required: true }]}><Input /></Form.Item></Col>
          </Row>
          <Form.Item name="serviceId" label="Dịch vụ" rules={[{ required: true }]}><Select>{services.map(s => <Option key={s.id} value={s.id}>{s.name} - {formatMoney(s.price)}</Option>)}</Select></Form.Item>
          <Form.Item name="employeeId" label="Nhân viên phục vụ" rules={[{ required: true }]}><Select>{employees.map(e => <Option key={e.id} value={e.id}>{e.name} ({e.schedule})</Option>)}</Select></Form.Item>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="date" label="Ngày hẹn" rules={[{ required: true }]}><DatePicker style={{width:'100%'}} format="YYYY-MM-DD" /></Form.Item></Col>
            <Col span={12}><Form.Item name="time" label="Giờ hẹn" rules={[{ required: true }]}><TimePicker style={{width:'100%'}} format="HH:mm" minuteStep={15} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>

      <Modal title="Đánh giá Dịch vụ" visible={isReviewModal} onOk={() => formReview.submit()} onCancel={() => setIsReviewModal(false)}>
        <Form form={formReview} layout="vertical" onFinish={handleSubmitReview}>
          <Form.Item name="rating" label="Chất lượng phục vụ" rules={[{ required: true }]}><Rate /></Form.Item>
          <Form.Item name="comment" label="Nhận xét" rules={[{ required: true }]}><TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>

      <Modal title="Phản hồi đánh giá" visible={isReplyModal} onOk={() => formReply.submit()} onCancel={() => setIsReplyModal(false)}>
        <Form form={formReply} layout="vertical" onFinish={handleSubmitReply}>
          <Form.Item name="reply" label="Nội dung phản hồi" rules={[{ required: true }]}><TextArea rows={4} /></Form.Item>
        </Form>
      </Modal>

    </PageContainer>
  );
};

export default AppointmentBooking;