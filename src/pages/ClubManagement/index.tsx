import React, { useState, useEffect, useMemo } from 'react';
import { Card, Tabs, Button, Table, Modal, Form, Input, Select, DatePicker, Popconfirm, message, Space, Tag, Row, Col, Statistic, Typography, Checkbox, Avatar, Tooltip } from 'antd';
import { PageContainer } from '@ant-design/pro-components';
import { PlusOutlined, EditOutlined, DeleteOutlined, CheckCircleOutlined, CloseCircleOutlined, SwapOutlined, TeamOutlined, HistoryOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Option } = Select;
const { Text, Title } = Typography;
const { TextArea } = Input;

// --- Interfaces ---
interface Club { id: string; avatar: string; name: string; foundedDate: string; description: string; manager: string; isActive: boolean; }
interface Application { 
  id: string; fullName: string; email: string; phone: string; gender: string; address: string; 
  talent: string; clubId: string; reason: string; status: 'Pending' | 'Approved' | 'Rejected'; rejectReason?: string; 
}
interface HistoryLog { id: string; action: string; timestamp: string; detail: string; }

const ClubManagement: React.FC = () => {
  // --- States (Lưu LocalStorage) ---
  const [clubs, setClubs] = useState<Club[]>(() => JSON.parse(localStorage.getItem('cm_clubs') || '[]'));
  const [apps, setApps] = useState<Application[]>(() => JSON.parse(localStorage.getItem('cm_apps') || '[]'));
  const [historyLogs, setHistoryLogs] = useState<HistoryLog[]>(() => JSON.parse(localStorage.getItem('cm_history') || '[]'));
 
  // --- UI States ---
  const [activeTab, setActiveTab] = useState('1');
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Selections
  const [selectedAppKeys, setSelectedAppKeys] = useState<React.Key[]>([]);
  const [selectedMemberKeys, setSelectedMemberKeys] = useState<React.Key[]>([]);
  const [memberFilterClub, setMemberFilterClub] = useState<string | null>(null);

  // Modals
  const [isClubModal, setIsClubModal] = useState(false);
  const [isAppModal, setIsAppModal] = useState(false);
  const [isRejectModal, setIsRejectModal] = useState(false);
  const [isChangeClubModal, setIsChangeClubModal] = useState(false);
  const [isHistoryModal, setIsHistoryModal] = useState(false);

  // Forms
  const [formClub] = Form.useForm();
  const [formApp] = Form.useForm();
  const [formReject] = Form.useForm();
  const [formChangeClub] = Form.useForm();

  // Sync to LocalStorage
  useEffect(() => { localStorage.setItem('cm_clubs', JSON.stringify(clubs)); }, [clubs]);
  useEffect(() => { localStorage.setItem('cm_apps', JSON.stringify(apps)); }, [apps]);
  useEffect(() => { localStorage.setItem('cm_history', JSON.stringify(historyLogs)); }, [historyLogs]);

  // --- Helpers ---
  const addHistory = (action: string, detail: string) => {
    const newLog = { id: Date.now().toString() + Math.random(), action, timestamp: dayjs().format('HH:mm DD/MM/YYYY'), detail };
    setHistoryLogs(prev => [newLog, ...prev]);
  };

  // --- 1. Logic: Câu lạc bộ ---
  const handleSaveClub = (v: any) => {
    const newClub = { ...v, foundedDate: v.foundedDate.format('YYYY-MM-DD') };
    if (editingId) setClubs(clubs.map(c => c.id === editingId ? { ...c, ...newClub } : c));
    else setClubs([...clubs, { id: Date.now().toString(), ...newClub }]);
    setIsClubModal(false); formClub.resetFields(); message.success('Lưu CLB thành công');
  };

  const jumpToMembers = (clubId: string) => {
    setMemberFilterClub(clubId);
    setActiveTab('3');
  };

  // --- 2. Logic: Đơn đăng ký ---
  const handleSaveApp = (v: any) => {
    if (editingId) setApps(apps.map(a => a.id === editingId ? { ...a, ...v } : a));
    else setApps([...apps, { id: Date.now().toString(), status: 'Pending', ...v }]);
    setIsAppModal(false); formApp.resetFields(); message.success('Lưu đơn đăng ký thành công');
  };

  const handleBulkApprove = () => {
    if (selectedAppKeys.length === 0) return message.warning('Chưa chọn đơn nào!');
    setApps(apps.map(a => selectedAppKeys.includes(a.id) ? { ...a, status: 'Approved' } : a));
    addHistory('Duyệt đơn', `Admin đã duyệt ${selectedAppKeys.length} đơn đăng ký.`);
    setSelectedAppKeys([]);
    message.success(`Đã duyệt ${selectedAppKeys.length} đơn!`);
  };

  const handleBulkReject = (v: any) => {
    setApps(apps.map(a => selectedAppKeys.includes(a.id) ? { ...a, status: 'Rejected', rejectReason: v.reason } : a));
    addHistory('Từ chối đơn', `Admin đã từ chối ${selectedAppKeys.length} đơn. Lý do: ${v.reason}`);
    setIsRejectModal(false); formReject.resetFields(); setSelectedAppKeys([]);
    message.success(`Đã từ chối ${selectedAppKeys.length} đơn!`);
  };

  // --- 3. Logic: Thành viên & Chuyển CLB ---
  const handleBulkChangeClub = (v: any) => {
    const targetClub = clubs.find(c => c.id === v.newClubId)?.name;
    setApps(apps.map(a => selectedMemberKeys.includes(a.id) ? { ...a, clubId: v.newClubId } : a));
    addHistory('Chuyển CLB', `Admin đã chuyển ${selectedMemberKeys.length} thành viên sang CLB ${targetClub}.`);
    setIsChangeClubModal(false); formChangeClub.resetFields(); setSelectedMemberKeys([]);
    message.success(`Đã chuyển ${selectedMemberKeys.length} thành viên!`);
  };

  // --- 4. Báo cáo & Thống kê ---
  const stats = useMemo(() => {
    const pending = apps.filter(a => a.status === 'Pending').length;
    const approved = apps.filter(a => a.status === 'Approved').length;
    const rejected = apps.filter(a => a.status === 'Rejected').length;
    
    // Dữ liệu cho Chart
    const chartData = clubs.map(club => {
      const clubApps = apps.filter(a => a.clubId === club.id);
      return {
        name: club.name,
        pending: clubApps.filter(a => a.status === 'Pending').length,
        approved: clubApps.filter(a => a.status === 'Approved').length,
        rejected: clubApps.filter(a => a.status === 'Rejected').length,
        total: clubApps.length
      };
    });

    const maxChartValue = Math.max(...chartData.map(d => Math.max(d.pending, d.approved, d.rejected, 1)));

    return { totalClubs: clubs.length, pending, approved, rejected, chartData, maxChartValue };
  }, [clubs, apps]);

  // --- Render Cột Bảng ---
  const clubColumns = [
    { title: 'Ảnh', render: (_:any, r:Club) => <Avatar src={r.avatar}>{r.name.charAt(0)}</Avatar> },
    { title: 'Tên CLB', dataIndex: 'name', sorter: (a:Club, b:Club) => a.name.localeCompare(b.name) },
    { title: 'Ngày TL', dataIndex: 'foundedDate', sorter: (a:Club, b:Club) => dayjs(a.foundedDate).unix() - dayjs(b.foundedDate).unix() },
    { title: 'Chủ nhiệm', dataIndex: 'manager' },
    { title: 'Hoạt động', render: (_:any, r:Club) => <Tag color={r.isActive ? 'green' : 'red'}>{r.isActive ? 'Có' : 'Không'}</Tag> },
    { title: 'Thao tác', render: (_:any, r:Club) => (
      <Space>
        <Tooltip title="Xem thành viên"><Button size="small" icon={<TeamOutlined/>} onClick={() => jumpToMembers(r.id)} /></Tooltip>
        <Button size="small" icon={<EditOutlined/>} onClick={()=>{setEditingId(r.id); formClub.setFieldsValue({...r, foundedDate: dayjs(r.foundedDate)}); setIsClubModal(true);}} />
        <Popconfirm title="Xóa CLB này?" onConfirm={()=>setClubs(clubs.filter(c=>c.id!==r.id))}><Button danger size="small" icon={<DeleteOutlined/>}/></Popconfirm>
      </Space>
    )}
  ];

  const appColumns = [
    { title: 'Họ tên', dataIndex: 'fullName', sorter: (a:Application, b:Application) => a.fullName.localeCompare(b.fullName) },
    { title: 'Email/SĐT', render: (_:any, r:Application) => <>{r.email}<br/><Text type="secondary">{r.phone}</Text></> },
    { title: 'Sở trường', dataIndex: 'talent' },
    { title: 'Câu lạc bộ', render: (_:any, r:Application) => clubs.find(c=>c.id===r.clubId)?.name },
    { title: 'Trạng thái', render: (_:any, r:Application) => (
        <Tag color={r.status==='Approved'?'green':r.status==='Rejected'?'red':'orange'}>{r.status}</Tag>
    )},
    { title: 'Ghi chú', render: (_:any, r:Application) => r.rejectReason ? <Text type="danger">{r.rejectReason}</Text> : '-' },
    { title: 'Thao tác', render: (_:any, r:Application) => (
      <Space>
        <Button size="small" icon={<EditOutlined/>} onClick={()=>{setEditingId(r.id); formApp.setFieldsValue(r); setIsAppModal(true);}} />
        <Popconfirm title="Xóa đơn này?" onConfirm={()=>setApps(apps.filter(a=>a.id!==r.id))}><Button danger size="small" icon={<DeleteOutlined/>}/></Popconfirm>
      </Space>
    )}
  ];

  return (
    <PageContainer title="Hệ thống Quản lý Câu lạc bộ & Sinh viên">
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab} tabBarExtraContent={<Button icon={<HistoryOutlined/>} onClick={() => setIsHistoryModal(true)}>Lịch sử Thao tác</Button>}>
          
          {/* TAB 1: DANH SÁCH CLB */}
          <Tabs.TabPane tab="1. Danh sách Câu lạc bộ" key="1">
            <Button type="primary" icon={<PlusOutlined/>} style={{marginBottom: 16}} onClick={() => {setEditingId(null); formClub.resetFields(); setIsClubModal(true);}}>Thêm CLB</Button>
            <Table dataSource={clubs} rowKey="id" columns={clubColumns} pagination={{ pageSize: 5 }} />
          </Tabs.TabPane>

          {/* TAB 2: QUẢN LÝ ĐƠN ĐĂNG KÝ */}
          <Tabs.TabPane tab="2. Đơn Đăng ký Thành viên" key="2">
            <Space style={{marginBottom: 16, display: 'flex', justifyContent: 'space-between', width: '100%'}}>
              <Button type="primary" icon={<PlusOutlined/>} onClick={() => {setEditingId(null); formApp.resetFields(); setIsAppModal(true);}}>Thêm Đơn Mới</Button>
              {selectedAppKeys.length > 0 && (
                <Space>
                  <Text strong>Đã chọn {selectedAppKeys.length} đơn:</Text>
                  <Button type="primary" style={{background: '#52c41a'}} icon={<CheckCircleOutlined/>} onClick={handleBulkApprove}>Duyệt</Button>
                  <Button type="primary" danger icon={<CloseCircleOutlined/>} onClick={() => {formReject.resetFields(); setIsRejectModal(true);}}>Từ chối</Button>
                </Space>
              )}
            </Space>
            <Table 
              rowSelection={{ selectedRowKeys: selectedAppKeys, onChange: setSelectedAppKeys }} 
              dataSource={apps} rowKey="id" columns={appColumns} pagination={{ pageSize: 5 }} 
            />
          </Tabs.TabPane>

          {/* TAB 3: QUẢN LÝ THÀNH VIÊN */}
          <Tabs.TabPane tab="3. Quản lý Thành viên (Approved)" key="3">
            <Space style={{marginBottom: 16, display: 'flex', justifyContent: 'space-between', width: '100%'}}>
              <Select allowClear placeholder="Lọc theo Câu lạc bộ" style={{width: 250}} value={memberFilterClub} onChange={setMemberFilterClub}>
                {clubs.map(c => <Option key={c.id} value={c.id}>{c.name}</Option>)}
              </Select>
              {selectedMemberKeys.length > 0 && (
                <Button type="primary" icon={<SwapOutlined/>} onClick={() => {formChangeClub.resetFields(); setIsChangeClubModal(true);}}>Chuyển CLB cho {selectedMemberKeys.length} thành viên</Button>
              )}
            </Space>
            <Table 
              rowSelection={{ selectedRowKeys: selectedMemberKeys, onChange: setSelectedMemberKeys }} 
              dataSource={apps.filter(a => a.status === 'Approved' && (!memberFilterClub || a.clubId === memberFilterClub))} 
              rowKey="id" columns={appColumns.slice(0, 4)} pagination={{ pageSize: 5 }} 
            />
          </Tabs.TabPane>

          {/* TAB 4: BÁO CÁO THỐNG KÊ */}
          <Tabs.TabPane tab="4. Báo cáo & Thống kê" key="4">
            <Row gutter={[16, 16]} style={{ marginBottom: 30 }}>
              <Col span={6}><Card><Statistic title="Tổng số Câu lạc bộ" value={stats.totalClubs} /></Card></Col>
              <Col span={6}><Card><Statistic title="Đơn Chờ duyệt (Pending)" value={stats.pending} valueStyle={{color: '#faad14'}} /></Card></Col>
              <Col span={6}><Card><Statistic title="Thành viên (Approved)" value={stats.approved} valueStyle={{color: '#52c41a'}} /></Card></Col>
              <Col span={6}><Card><Statistic title="Đơn Bị từ chối (Rejected)" value={stats.rejected} valueStyle={{color: '#f5222d'}} /></Card></Col>
            </Row>

            <Card title="Biểu đồ: Trạng thái đơn đăng ký theo Câu lạc bộ">
              <div style={{ display: 'flex', alignItems: 'flex-end', height: 250, gap: '40px', overflowX: 'auto', paddingBottom: 10 }}>
                {stats.chartData.map(data => (
                  <div key={data.name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 100 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-end', height: 200, gap: 4, width: '100%', justifyContent: 'center', borderBottom: '2px solid #f0f0f0' }}>
                      {/* Cột Pending */}
                      <Tooltip title={`Chờ duyệt: ${data.pending}`}>
                        <div style={{ width: 25, background: '#faad14', height: `${(data.pending / stats.maxChartValue) * 100}%`, borderRadius: '4px 4px 0 0', transition: 'height 0.3s' }}></div>
                      </Tooltip>
                      {/* Cột Approved */}
                      <Tooltip title={`Đã duyệt: ${data.approved}`}>
                        <div style={{ width: 25, background: '#52c41a', height: `${(data.approved / stats.maxChartValue) * 100}%`, borderRadius: '4px 4px 0 0', transition: 'height 0.3s' }}></div>
                      </Tooltip>
                      {/* Cột Rejected */}
                      <Tooltip title={`Từ chối: ${data.rejected}`}>
                        <div style={{ width: 25, background: '#f5222d', height: `${(data.rejected / stats.maxChartValue) * 100}%`, borderRadius: '4px 4px 0 0', transition: 'height 0.3s' }}></div>
                      </Tooltip>
                    </div>
                    <Text strong style={{ marginTop: 8, textAlign: 'center', fontSize: 12 }}>{data.name}</Text>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 20, display: 'flex', gap: 20, justifyContent: 'center' }}>
                <Space><div style={{width: 16, height: 16, background: '#faad14', borderRadius: 4}}></div><Text>Pending</Text></Space>
                <Space><div style={{width: 16, height: 16, background: '#52c41a', borderRadius: 4}}></div><Text>Approved</Text></Space>
                <Space><div style={{width: 16, height: 16, background: '#f5222d', borderRadius: 4}}></div><Text>Rejected</Text></Space>
              </div>
            </Card>
          </Tabs.TabPane>

        </Tabs>
      </Card>

      {/* --- CÁC MODALS (Dùng visible chống lỗi v4) --- */}
      <Modal title={editingId ? "Sửa Câu lạc bộ" : "Thêm Câu lạc bộ"} visible={isClubModal} onOk={() => formClub.submit()} onCancel={() => setIsClubModal(false)}>
        <Form form={formClub} layout="vertical" onFinish={handleSaveClub} initialValues={{ isActive: true }}>
          <Form.Item name="name" label="Tên Câu lạc bộ" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="avatar" label="Link Ảnh đại diện (URL)"><Input placeholder="https://..." /></Form.Item>
          <Form.Item name="manager" label="Chủ nhiệm CLB" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="foundedDate" label="Ngày thành lập" rules={[{ required: true }]}><DatePicker style={{width:'100%'}} format="YYYY-MM-DD" /></Form.Item>
          <Form.Item name="description" label="Mô tả (Hỗ trợ HTML)"><TextArea rows={3} /></Form.Item>
          <Form.Item name="isActive" valuePropName="checked"><Checkbox>Đang hoạt động</Checkbox></Form.Item>
        </Form>
      </Modal>

      <Modal title={editingId ? "Sửa Đơn Đăng ký" : "Thêm Đơn Mới"} visible={isAppModal} onOk={() => formApp.submit()} onCancel={() => setIsAppModal(false)}>
        <Form form={formApp} layout="vertical" onFinish={handleSaveApp}>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="fullName" label="Họ và tên" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="gender" label="Giới tính" rules={[{ required: true }]}><Select><Option value="Nam">Nam</Option><Option value="Nữ">Nữ</Option></Select></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="phone" label="Số điện thoại" rules={[{ required: true }]}><Input /></Form.Item></Col>
          </Row>
          <Form.Item name="address" label="Địa chỉ"><Input /></Form.Item>
          <Form.Item name="talent" label="Sở trường (Kỹ năng)" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="clubId" label="Đăng ký Câu lạc bộ" rules={[{ required: true }]}><Select>{clubs.map(c => <Option key={c.id} value={c.id}>{c.name}</Option>)}</Select></Form.Item>
          <Form.Item name="reason" label="Lý do đăng ký tham gia"><TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal title="Xác nhận Từ chối Đơn" visible={isRejectModal} onOk={() => formReject.submit()} onCancel={() => setIsRejectModal(false)}>
        <Form form={formReject} layout="vertical" onFinish={handleBulkReject}>
          <Text type="danger" style={{marginBottom: 16, display: 'block'}}>Bạn đang thực hiện từ chối {selectedAppKeys.length} đơn đăng ký.</Text>
          <Form.Item name="reason" label="Lý do từ chối (Bắt buộc)" rules={[{ required: true, message: 'Phải nhập lý do từ chối!' }]}><TextArea rows={3} placeholder="VD: Không đủ kỹ năng, Đã đủ thành viên..." /></Form.Item>
        </Form>
      </Modal>

      <Modal title="Chuyển Câu lạc bộ" visible={isChangeClubModal} onOk={() => formChangeClub.submit()} onCancel={() => setIsChangeClubModal(false)}>
        <Form form={formChangeClub} layout="vertical" onFinish={handleBulkChangeClub}>
          <Text strong style={{marginBottom: 16, display: 'block', color: '#1890ff'}}>Bạn đang thực hiện đổi CLB cho {selectedMemberKeys.length} thành viên.</Text>
          <Form.Item name="newClubId" label="Chọn Câu lạc bộ muốn chuyển đến" rules={[{ required: true }]}><Select>{clubs.map(c => <Option key={c.id} value={c.id}>{c.name}</Option>)}</Select></Form.Item>
        </Form>
      </Modal>

      <Modal title="Lịch sử Thao tác (Audit Log)" visible={isHistoryModal} onCancel={() => setIsHistoryModal(false)} footer={null} width={600}>
        <Table dataSource={historyLogs} rowKey="id" size="small" pagination={{ pageSize: 8 }} columns={[
          { title: 'Thời gian', dataIndex: 'timestamp', width: 140 },
          { title: 'Hành động', dataIndex: 'action', width: 120, render: (val) => <Tag color="blue">{val}</Tag> },
          { title: 'Chi tiết', dataIndex: 'detail' }
        ]} />
      </Modal>

    </PageContainer>
  );
};

export default ClubManagement;