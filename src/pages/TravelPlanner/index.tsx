import React, { useState, useEffect, useMemo } from 'react';
import { Card, Tabs, Button, Table, Modal, Form, Input, InputNumber, Select, Popconfirm, message, Space, Tag, Row, Col, Statistic, Typography, Alert, Rate, Tooltip, Divider } from 'antd';
import { PageContainer } from '@ant-design/pro-components';
import { PlusOutlined, EditOutlined, DeleteOutlined, CompassOutlined, WalletOutlined, BarChartOutlined, EnvironmentOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Option } = Select;
const { Text, Title } = Typography;

// --- Định nghĩa Kiểu dữ liệu ---
interface Destination {
  id: string; name: string; type: 'Biển' | 'Núi' | 'Thành phố'; image: string; rating: number; 
  description: string; visitTime: number; costFood: number; costAccom: number; costTrans: number;
}
interface PlanItem { destId: string; day: number; }
interface Itinerary { id: string; name: string; month: string; items: PlanItem[]; budget: number; totalCost: number; costBreakdown: any; }

// --- Dữ liệu Mặc định ---
const defaultDests: Destination[] = [
  { id: 'd1', name: 'Biển Nha Trang', type: 'Biển', image: 'https://images.unsplash.com/photo-1557456170-0cf4f4d0d362?auto=format&fit=crop&w=400&q=80', rating: 4.5, description: 'Bãi biển cát trắng tuyệt đẹp', visitTime: 4, costFood: 500000, costAccom: 800000, costTrans: 200000 },
  { id: 'd2', name: 'Sapa Mù Sương', type: 'Núi', image: 'https://images.unsplash.com/photo-1542012989-1386d38e2101?auto=format&fit=crop&w=400&q=80', rating: 5, description: 'Thị trấn trong sương', visitTime: 6, costFood: 400000, costAccom: 600000, costTrans: 300000 },
  { id: 'd3', name: 'Đà Nẵng City', type: 'Thành phố', image: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=400&q=80', rating: 4, description: 'Thành phố đáng sống', visitTime: 5, costFood: 600000, costAccom: 700000, costTrans: 150000 },
];

const TravelPlanner: React.FC = () => {
  // --- States (Lưu LocalStorage) ---
  const [dests, setDests] = useState<Destination[]>(() => JSON.parse(localStorage.getItem('tp_dests') || JSON.stringify(defaultDests)));
  const [itineraries, setItineraries] = useState<Itinerary[]>(() => JSON.parse(localStorage.getItem('tp_itins') || '[]'));
  
  // States Lịch trình hiện tại (Cart)
  const [currentPlan, setCurrentPlan] = useState<PlanItem[]>(() => JSON.parse(localStorage.getItem('tp_current') || '[]'));
  const [budgetLimit, setBudgetLimit] = useState<number>(() => Number(localStorage.getItem('tp_budget')) || 5000000);

  // UI States
  const [activeTab, setActiveTab] = useState('1');
  const [filterType, setFilterType] = useState<string | null>(null);
  const [sortType, setSortType] = useState<string>('rating_desc');
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Modals
  const [isDestModal, setIsDestModal] = useState(false);
  const [isCheckoutModal, setIsCheckoutModal] = useState(false);

  const [formDest] = Form.useForm();
  const [formCheckout] = Form.useForm();

  // Sync LocalStorage
  useEffect(() => { localStorage.setItem('tp_dests', JSON.stringify(dests)); }, [dests]);
  useEffect(() => { localStorage.setItem('tp_itins', JSON.stringify(itineraries)); }, [itineraries]);
  useEffect(() => { localStorage.setItem('tp_current', JSON.stringify(currentPlan)); }, [currentPlan]);
  useEffect(() => { localStorage.setItem('tp_budget', budgetLimit.toString()); }, [budgetLimit]);

  const formatMoney = (val: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);

  // --- 1. Logic Khám phá (Trang chủ) ---
  const filteredDests = useMemo(() => {
    let result = [...dests];
    if (filterType) result = result.filter(d => d.type === filterType);
    if (sortType === 'price_asc') result.sort((a,b) => (a.costFood+a.costAccom+a.costTrans) - (b.costFood+b.costAccom+b.costTrans));
    if (sortType === 'price_desc') result.sort((a,b) => (b.costFood+b.costAccom+b.costTrans) - (a.costFood+a.costAccom+a.costTrans));
    if (sortType === 'rating_desc') result.sort((a,b) => b.rating - a.rating);
    return result;
  }, [dests, filterType, sortType]);

  const addToPlan = (destId: string) => {
    if (currentPlan.find(p => p.destId === destId)) return message.warning('Địa điểm này đã có trong lịch trình!');
    setCurrentPlan([...currentPlan, { destId, day: 1 }]);
    message.success('Đã thêm vào lịch trình!');
  };

  // --- 2. Logic Lịch trình & Ngân sách ---
  const updatePlanDay = (destId: string, day: number) => {
    setCurrentPlan(currentPlan.map(p => p.destId === destId ? { ...p, day } : p));
  };
  
  const removeFromPlan = (destId: string) => {
    setCurrentPlan(currentPlan.filter(p => p.destId !== destId));
  };

  const planStats = useMemo(() => {
    let tFood = 0, tAccom = 0, tTrans = 0, tTime = 0;
    currentPlan.forEach(p => {
      const d = dests.find(x => x.id === p.destId);
      if (d) { tFood += d.costFood; tAccom += d.costAccom; tTrans += d.costTrans; tTime += d.visitTime; }
    });
    const totalCost = tFood + tAccom + tTrans;
    return { tFood, tAccom, tTrans, tTime, totalCost };
  }, [currentPlan, dests]);

  const saveItinerary = (v: any) => {
    if (currentPlan.length === 0) return message.error('Lịch trình đang trống!');
    const newItin: Itinerary = {
      id: Date.now().toString(), name: v.name, month: dayjs().format('YYYY-MM'),
      items: currentPlan, budget: budgetLimit, totalCost: planStats.totalCost,
      costBreakdown: { food: planStats.tFood, accom: planStats.tAccom, trans: planStats.tTrans }
    };
    setItineraries([...itineraries, newItin]);
    setCurrentPlan([]);
    setIsCheckoutModal(false); formCheckout.resetFields();
    message.success('Đã lưu lịch trình thành công!');
    setActiveTab('3'); // Chuyển sang admin xem thống kê
  };

  // --- 3. Logic Admin ---
  const handleSaveDest = (v: any) => {
    if (editingId) setDests(dests.map(d => d.id === editingId ? { ...d, ...v } : d));
    else setDests([...dests, { id: Date.now().toString(), ...v }]);
    setIsDestModal(false); formDest.resetFields(); message.success('Lưu điểm đến thành công');
  };

  const adminStats = useMemo(() => {
    let tRevenue = 0, tFood = 0, tAccom = 0, tTrans = 0;
    const popular: Record<string, number> = {};
    
    itineraries.forEach(it => {
      tRevenue += it.totalCost;
      tFood += it.costBreakdown.food; tAccom += it.costBreakdown.accom; tTrans += it.costBreakdown.trans;
      it.items.forEach(item => { popular[item.destId] = (popular[item.destId] || 0) + 1; });
    });

    let topDestName = 'Chưa có';
    if (Object.keys(popular).length > 0) {
      const topId = Object.keys(popular).reduce((a, b) => popular[a] > popular[b] ? a : b);
      topDestName = dests.find(d => d.id === topId)?.name || 'Chưa có';
    }

    return { totalItins: itineraries.length, tRevenue, tFood, tAccom, tTrans, topDestName };
  }, [itineraries, dests]);

  // --- Render ---
  return (
    <PageContainer title="Ứng dụng Lập Kế hoạch Du lịch">
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          
          {/* TAB 1: KHÁM PHÁ ĐIỂM ĐẾN */}
          <Tabs.TabPane tab={<span><CompassOutlined />Khám phá</span>} key="1">
            <Row gutter={[16, 16]} style={{ marginBottom: 20 }} justify="space-between">
              <Col xs={24} md={12}>
                <Space wrap>
                  <Select placeholder="Lọc loại hình" allowClear style={{ width: 150 }} onChange={setFilterType}>
                    <Option value="Biển">Biển</Option><Option value="Núi">Núi</Option><Option value="Thành phố">Thành phố</Option>
                  </Select>
                  <Select value={sortType} style={{ width: 200 }} onChange={setSortType}>
                    <Option value="rating_desc">Đánh giá cao nhất</Option>
                    <Option value="price_asc">Giá rẻ nhất</Option>
                    <Option value="price_desc">Giá cao nhất</Option>
                  </Select>
                </Space>
              </Col>
              <Col><Text strong style={{color:'#1890ff'}}>Đang có {currentPlan.length} điểm trong lịch trình</Text></Col>
            </Row>

            {/* Chạy Responsive chuẩn trên Điện thoại/Tablet */}
            <Row gutter={[16, 16]}>
              {filteredDests.map(d => (
                <Col xs={24} sm={12} md={8} lg={6} key={d.id}>
                  <Card hoverable cover={<img alt={d.name} src={d.image} style={{ height: 180, objectFit: 'cover' }} />}
                    actions={[<Button type="primary" size="small" onClick={() => addToPlan(d.id)}>Thêm vào Lịch trình</Button>]}
                  >
                    <Card.Meta 
                      title={<Space><EnvironmentOutlined />{d.name}</Space>} 
                      description={
                        <div>
                          <Tag color="blue">{d.type}</Tag><br/>
                          <Rate disabled allowHalf defaultValue={d.rating} style={{ fontSize: 12, marginTop: 4 }} /><br/>
                          <Text type="secondary" style={{ fontSize: 12 }}>{d.description}</Text><br/>
                          <Text strong type="danger" style={{ marginTop: 8, display: 'block' }}>
                            ~ {formatMoney(d.costFood + d.costAccom + d.costTrans)}
                          </Text>
                        </div>
                      }
                    />
                  </Card>
                </Col>
              ))}
            </Row>
          </Tabs.TabPane>

          {/* TAB 2: LỊCH TRÌNH & NGÂN SÁCH */}
          <Tabs.TabPane tab={<span><WalletOutlined />Lịch trình & Ngân sách</span>} key="2">
            <Row gutter={24}>
              <Col xs={24} lg={16}>
                <Card title="Các điểm đến đã chọn" extra={<Button type="primary" onClick={() => {if(currentPlan.length===0) return message.error('Trống!'); setIsCheckoutModal(true);}}>Lưu & Chốt Lịch trình</Button>}>
                  <Table 
                    dataSource={currentPlan.sort((a,b)=>a.day-b.day)} rowKey="destId" pagination={false} scroll={{ x: 600 }}
                    columns={[
                      { title: 'Ngày thứ', render: (_, r) => <InputNumber min={1} value={r.day} onChange={(v)=>updatePlanDay(r.destId, v||1)} /> },
                      { title: 'Địa điểm', render: (_, r) => <Text strong>{dests.find(d=>d.id===r.destId)?.name}</Text> },
                      { title: 'Ăn uống', render: (_, r) => formatMoney(dests.find(d=>d.id===r.destId)?.costFood || 0) },
                      { title: 'Lưu trú', render: (_, r) => formatMoney(dests.find(d=>d.id===r.destId)?.costAccom || 0) },
                      { title: 'Di chuyển', render: (_, r) => formatMoney(dests.find(d=>d.id===r.destId)?.costTrans || 0) },
                      { title: 'Xóa', render: (_, r) => <Button danger icon={<DeleteOutlined/>} size="small" onClick={()=>removeFromPlan(r.destId)}/> }
                    ]} 
                  />
                </Card>
              </Col>
              <Col xs={24} lg={8}>
                <Card title="Quản lý Ngân sách" style={{ marginTop: window.innerWidth < 992 ? 16 : 0 }}>
                  <Form layout="vertical">
                    <Form.Item label="Ngân sách dự kiến (VNĐ)">
                      <InputNumber style={{width:'100%'}} value={budgetLimit} onChange={(v)=>setBudgetLimit(v||0)} step={500000} />
                    </Form.Item>
                  </Form>
                  
                  {planStats.totalCost > budgetLimit && (
                    <Alert message="CẢNH BÁO: Vượt ngân sách dự kiến!" type="error" showIcon style={{marginBottom: 16}} />
                  )}

                  <Row justify="space-between" style={{marginBottom: 8}}>
                    <Text>Tổng chi phí:</Text> <Title level={4} type={planStats.totalCost > budgetLimit ? 'danger' : 'success'} style={{margin:0}}>{formatMoney(planStats.totalCost)}</Title>
                  </Row>
                  <Row justify="space-between" style={{marginBottom: 16}}>
                    <Text>Thời gian tham quan:</Text> <Text strong>{planStats.tTime} giờ</Text>
                  </Row>

                  <Divider orientation="left">Phân bổ ngân sách</Divider>
                  {/* Biểu đồ phân bổ bằng CSS Thuần */}
                  <div style={{ display: 'flex', height: 24, borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
                    <Tooltip title={`Ăn uống: ${formatMoney(planStats.tFood)}`}>
                      <div style={{ width: `${(planStats.tFood/planStats.totalCost)*100}%`, background: '#ff7a45', transition: 'width 0.3s' }}></div>
                    </Tooltip>
                    <Tooltip title={`Lưu trú: ${formatMoney(planStats.tAccom)}`}>
                      <div style={{ width: `${(planStats.tAccom/planStats.totalCost)*100}%`, background: '#36cfc9', transition: 'width 0.3s' }}></div>
                    </Tooltip>
                    <Tooltip title={`Di chuyển: ${formatMoney(planStats.tTrans)}`}>
                      <div style={{ width: `${(planStats.tTrans/planStats.totalCost)*100}%`, background: '#fadb14', transition: 'width 0.3s' }}></div>
                    </Tooltip>
                  </div>
                  <Space direction="vertical" style={{width: '100%'}}>
                    <Row justify="space-between"><Space><div style={{width:12, height:12, background:'#ff7a45', borderRadius:2}}/>Ăn uống</Space><Text>{formatMoney(planStats.tFood)}</Text></Row>
                    <Row justify="space-between"><Space><div style={{width:12, height:12, background:'#36cfc9', borderRadius:2}}/>Lưu trú</Space><Text>{formatMoney(planStats.tAccom)}</Text></Row>
                    <Row justify="space-between"><Space><div style={{width:12, height:12, background:'#fadb14', borderRadius:2}}/>Di chuyển</Space><Text>{formatMoney(planStats.tTrans)}</Text></Row>
                  </Space>
                </Card>
              </Col>
            </Row>
          </Tabs.TabPane>

          {/* TAB 3: TRANG QUẢN TRỊ ADMIN */}
          <Tabs.TabPane tab={<span><BarChartOutlined />Admin & Thống kê</span>} key="3">
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
              <Col xs={12} md={6}><Card><Statistic title="Lịch trình đã tạo" value={adminStats.totalItins} /></Card></Col>
              <Col xs={12} md={6}><Card><Statistic title="Địa điểm Hot nhất" value={adminStats.topDestName} valueStyle={{color: '#faad14'}} /></Card></Col>
              <Col xs={24} md={12}><Card><Statistic title="Tổng doanh thu ước tính" value={adminStats.tRevenue} formatter={(val) => formatMoney(Number(val))} valueStyle={{color: '#52c41a'}} /></Card></Col>
            </Row>

            <Card title="Quản lý Điểm đến" extra={<Button type="primary" icon={<PlusOutlined/>} onClick={() => {setEditingId(null); formDest.resetFields(); setIsDestModal(true);}}>Thêm Điểm đến</Button>}>
              <Table dataSource={dests} rowKey="id" scroll={{ x: 800 }} columns={[
                { title: 'Tên ĐĐ', dataIndex: 'name' }, { title: 'Loại', dataIndex: 'type' },
                { title: 'Đánh giá', render: (_, r) => <Rate disabled allowHalf defaultValue={r.rating} style={{fontSize:12}} /> },
                { title: 'T.Gian (Giờ)', dataIndex: 'visitTime' },
                { title: 'Tổng Chi', render: (_, r) => formatMoney(r.costFood + r.costAccom + r.costTrans) },
                { title: 'Thao tác', render: (_, r) => <Space>
                    <Button size="small" icon={<EditOutlined/>} onClick={()=>{setEditingId(r.id); formDest.setFieldsValue(r); setIsDestModal(true);}}/>
                    <Popconfirm title="Xóa?" onConfirm={()=>setDests(dests.filter(d=>d.id!==r.id))}><Button danger size="small" icon={<DeleteOutlined/>}/></Popconfirm>
                  </Space> 
                }
              ]} />
            </Card>
          </Tabs.TabPane>

        </Tabs>
      </Card>

      {/* --- CÁC MODALS --- */}
      <Modal title="Lưu Lịch trình" visible={isCheckoutModal} onOk={() => formCheckout.submit()} onCancel={() => setIsCheckoutModal(false)}>
        <Form form={formCheckout} layout="vertical" onFinish={saveItinerary}>
          <Form.Item name="name" label="Tên Lịch trình (VD: Chuyến đi mùa hè)" rules={[{ required: true }]}><Input /></Form.Item>
        </Form>
      </Modal>

      <Modal title={editingId ? "Sửa Điểm đến" : "Thêm Điểm đến"} visible={isDestModal} onOk={() => formDest.submit()} onCancel={() => setIsDestModal(false)} width={600}>
        <Form form={formDest} layout="vertical" onFinish={handleSaveDest}>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="name" label="Tên Địa điểm" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="type" label="Loại hình" rules={[{ required: true }]}><Select><Option value="Biển">Biển</Option><Option value="Núi">Núi</Option><Option value="Thành phố">Thành phố</Option></Select></Form.Item></Col>
          </Row>
          <Form.Item name="image" label="Link Ảnh (URL)" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="description" label="Mô tả"><Input.TextArea rows={2} /></Form.Item>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="rating" label="Đánh giá (Sao)" rules={[{ required: true }]}><InputNumber min={1} max={5} style={{width:'100%'}} /></Form.Item></Col>
            <Col span={12}><Form.Item name="visitTime" label="Thời gian tham quan (Giờ)" rules={[{ required: true }]}><InputNumber min={1} style={{width:'100%'}} /></Form.Item></Col>
          </Row>
          <Divider orientation="left">Mức chi phí Ước tính (VNĐ)</Divider>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="costFood" label="Ăn uống" rules={[{ required: true }]}><InputNumber min={0} step={50000} style={{width:'100%'}} /></Form.Item></Col>
            <Col span={8}><Form.Item name="costAccom" label="Lưu trú" rules={[{ required: true }]}><InputNumber min={0} step={50000} style={{width:'100%'}} /></Form.Item></Col>
            <Col span={8}><Form.Item name="costTrans" label="Di chuyển" rules={[{ required: true }]}><InputNumber min={0} step={50000} style={{width:'100%'}} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>

    </PageContainer>
  );
};

export default TravelPlanner;