import React, { useState, useEffect } from 'react';
import { Card, Button, Table, Modal, Form, Input, Select, InputNumber, Popconfirm, message, Space, Tag, Typography, Row, Col, Divider } from 'antd';
import { PageContainer } from '@ant-design/pro-components';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, MinusCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Option } = Select;
const { Text, Title } = Typography;

// --- Dữ liệu Mặc định (Khách hàng & Sản phẩm) ---
const mockCustomers = [
  { id: 'c1', name: 'Hoàng Quốc Vượng' }, { id: 'c2', name: 'Trần Thị Bướm' }, { id: 'c3', name: ' Dương Quốc Huy' }
];
const mockProducts = [
  { id: 'p1', name: 'Laptop Dell XPS 15', price: 35000000 },
  { id: 'p2', name: 'Chuột Logitech G102', price: 400000 },
  { id: 'p3', name: 'Bàn phím cơ Akko', price: 1500000 },
  { id: 'p4', name: 'Màn hình LG 24 inch', price: 3000000 }
];

// --- Interface ---
interface OrderItem { productId: string; quantity: number; }
interface Order {
  id: string; orderCode: string; customerId: string; date: string;
  items: OrderItem[]; totalAmount: number; status: 'Chờ xác nhận' | 'Đang giao' | 'Hoàn thành' | 'Hủy';
}

// ĐÃ ĐỔI TÊN COMPONENT Ở ĐÂY THÀNH KTGK
const KTGK: React.FC = () => {
  // --- States ---
  const [orders, setOrders] = useState<Order[]>(() => JSON.parse(localStorage.getItem('om_orders') || '[]'));
  const [searchText, setSearchText] = useState('');
  
  // UI States
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [calcTotal, setCalcTotal] = useState(0); // Lưu tạm tổng tiền để hiển thị trực tiếp

  const [form] = Form.useForm();

  // Sync LocalStorage
  useEffect(() => { localStorage.setItem('om_orders', JSON.stringify(orders)); }, [orders]);

  // --- Helpers ---
  const formatMoney = (val: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);

  // Tính tổng tiền tự động khi người dùng thay đổi sản phẩm trong Form
  const handleValuesChange = (_: any, allValues: any) => {
    if (allValues.items && Array.isArray(allValues.items)) {
      const total = allValues.items.reduce((sum, item) => {
        if (!item || !item.productId) return sum;
        const prod = mockProducts.find(p => p.id === item.productId);
        return sum + (prod ? prod.price * (item.quantity || 1) : 0);
      }, 0);
      setCalcTotal(total);
    } else {
      setCalcTotal(0);
    }
  };

  // --- Logic Xử lý Form ---
  const handleSaveOrder = (values: any) => {
    // Validate custom
    if (!values.items || values.items.length === 0) {
      return message.error('Vui lòng chọn ít nhất 1 sản phẩm!');
    }

    const newOrder: Order = {
      id: editingId || Date.now().toString(),
      orderCode: values.orderCode,
      customerId: values.customerId,
      date: dayjs().format('YYYY-MM-DD HH:mm:ss'), // Lấy giờ hiện tại lúc lưu
      items: values.items,
      totalAmount: calcTotal,
      status: values.status,
    };

    if (editingId) setOrders(orders.map(o => o.id === editingId ? { ...newOrder, date: o.date } : o));
    else setOrders([...orders, newOrder]);

    setIsModalVisible(false); form.resetFields(); setCalcTotal(0);
    message.success(editingId ? 'Cập nhật đơn hàng thành công!' : 'Tạo đơn hàng thành công!');
  };

  const handleCancelOrder = (id: string) => {
    setOrders(orders.map(o => o.id === id ? { ...o, status: 'Hủy' } : o));
    message.success('Đã hủy đơn hàng thành công!');
  };

  // --- Logic Tìm kiếm & Bảng ---
  const filteredOrders = orders.filter(o => {
    const cust = mockCustomers.find(c => c.id === o.customerId)?.name || '';
    const matchSearch = o.orderCode.toLowerCase().includes(searchText.toLowerCase()) || cust.toLowerCase().includes(searchText.toLowerCase());
    return matchSearch;
  });

  const columns = [
    { title: 'Mã ĐH', dataIndex: 'orderCode', key: 'orderCode', sorter: (a: Order, b: Order) => a.orderCode.localeCompare(b.orderCode) },
    { title: 'Khách hàng', render: (_: any, r: Order) => <Text strong>{mockCustomers.find(c => c.id === r.customerId)?.name}</Text> },
    { title: 'Ngày đặt', dataIndex: 'date', sorter: (a: Order, b: Order) => dayjs(a.date).unix() - dayjs(b.date).unix() },
    { title: 'Tổng tiền', render: (_: any, r: Order) => <Text type="success" strong>{formatMoney(r.totalAmount)}</Text>, sorter: (a: Order, b: Order) => a.totalAmount - b.totalAmount },
    { 
      title: 'Trạng thái', 
      dataIndex: 'status',
      filters: [
        { text: 'Chờ xác nhận', value: 'Chờ xác nhận' }, { text: 'Đang giao', value: 'Đang giao' },
        { text: 'Hoàn thành', value: 'Hoàn thành' }, { text: 'Hủy', value: 'Hủy' }
      ],
      onFilter: (value: any, record: Order) => record.status === value,
      render: (stt: string) => {
        let color = stt === 'Hoàn thành' ? 'green' : stt === 'Đang giao' ? 'blue' : stt === 'Hủy' ? 'red' : 'orange';
        return <Tag color={color}>{stt}</Tag>;
      }
    },
    { 
      title: 'Thao tác', align: 'center' as const, render: (_: any, r: Order) => (
        <Space>
          <Button size="small" type="primary" ghost icon={<EditOutlined/>} onClick={() => {
            setEditingId(r.id); 
            form.setFieldsValue(r);
            // Tính lại tổng tiền cho form sửa
            const total = r.items.reduce((s, i) => s + (mockProducts.find(p=>p.id===i.productId)?.price || 0) * i.quantity, 0);
            setCalcTotal(total);
            setIsModalVisible(true);
          }}>Sửa</Button>
          
          {/* Nút Hủy có điều kiện */}
          {r.status === 'Chờ xác nhận' ? (
             <Popconfirm title="CẢNH BÁO" description="Bạn có chắc chắn muốn hủy đơn hàng này không?" onConfirm={() => handleCancelOrder(r.id)} okText="Xác nhận hủy" cancelText="Đóng" okButtonProps={{ danger: true }}>
               <Button danger size="small" icon={<DeleteOutlined/>}>Hủy đơn</Button>
             </Popconfirm>
          ) : (
             <Button danger size="small" disabled icon={<DeleteOutlined/>}>Hủy đơn</Button>
          )}
        </Space>
      )
    }
  ];

  return (
    <PageContainer title="Hệ thống Quản lý Đơn hàng">
      <Card>
        <Row justify="space-between" style={{ marginBottom: 16 }}>
          <Col>
            <Button type="primary" icon={<PlusOutlined/>} onClick={() => {setEditingId(null); form.resetFields(); setCalcTotal(0); form.setFieldsValue({ status: 'Chờ xác nhận' }); setIsModalVisible(true);}}>
              Tạo đơn hàng mới
            </Button>
          </Col>
          <Col>
            <Input prefix={<SearchOutlined />} placeholder="Tìm theo Mã ĐH hoặc Tên khách..." style={{ width: 300 }} value={searchText} onChange={e => setSearchText(e.target.value)} allowClear />
          </Col>
        </Row>
        
        <Table dataSource={filteredOrders} rowKey="id" columns={columns} pagination={{ pageSize: 5 }} bordered />
      </Card>

      {/* --- MODAL THÊM/SỬA --- */}
      <Modal title={editingId ? "Chỉnh sửa Đơn hàng" : "Tạo Đơn hàng Mới"} visible={isModalVisible} onOk={() => form.submit()} onCancel={() => setIsModalVisible(false)} width={700}>
        <Form form={form} layout="vertical" onFinish={handleSaveOrder} onValuesChange={handleValuesChange}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="orderCode" label="Mã đơn hàng" rules={[
                  { required: true, message: 'Không được để trống!' },
                  // Validator kiểm tra trùng mã đơn hàng
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value) return Promise.resolve();
                      const isExist = orders.some(o => o.orderCode === value && o.id !== editingId);
                      if (isExist) return Promise.reject(new Error('Mã đơn hàng đã tồn tại! Vui lòng nhập mã khác.'));
                      return Promise.resolve();
                    },
                  }),
                ]}>
                <Input placeholder="VD: DH001" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="customerId" label="Khách hàng" rules={[{ required: true, message: 'Chọn khách hàng!' }]}>
                <Select placeholder="Chọn từ danh sách...">{mockCustomers.map(c => <Option key={c.id} value={c.id}>{c.name}</Option>)}</Select>
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">Sản phẩm trong đơn</Divider>
          
          <Form.List name="items">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Space key={key} style={{ display: 'flex', marginBottom: 8 }} align="baseline">
                    <Form.Item {...restField} name={[name, 'productId']} rules={[{ required: true, message: 'Chọn sản phẩm' }]}>
                      <Select placeholder="Chọn sản phẩm" style={{ width: 350 }}>
                        {mockProducts.map(p => <Option key={p.id} value={p.id}>{p.name} - {formatMoney(p.price)}</Option>)}
                      </Select>
                    </Form.Item>
                    <Form.Item {...restField} name={[name, 'quantity']} rules={[{ required: true, message: 'Nhập số lượng' }]} initialValue={1}>
                      <InputNumber min={1} placeholder="Số lượng" />
                    </Form.Item>
                    <MinusCircleOutlined onClick={() => remove(name)} style={{ color: 'red' }} />
                  </Space>
                ))}
                <Form.Item><Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>Thêm sản phẩm vào đơn</Button></Form.Item>
              </>
            )}
          </Form.List>

          <Row justify="end" style={{ marginBottom: 20, background: '#f5f5f5', padding: '10px 20px', borderRadius: 8 }}>
            <Text>Tổng tiền tự tính: </Text>
            <Title level={4} type="danger" style={{ margin: '0 0 0 10px' }}>{formatMoney(calcTotal)}</Title>
          </Row>

          <Form.Item name="status" label="Trạng thái đơn hàng" rules={[{ required: true }]}>
            <Select>
              <Option value="Chờ xác nhận">Chờ xác nhận</Option>
              <Option value="Đang giao">Đang giao</Option>
              <Option value="Hoàn thành">Hoàn thành</Option>
              <Option value="Hủy">Hủy</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  );
};

export default KTGK;