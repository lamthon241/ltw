import React, { useState, useEffect, useMemo } from 'react';
import {
  Table, Card, Tabs, Button, Tag, Space, Input, Select, 
  Modal, Form, InputNumber, DatePicker, Statistic, Row, Col, 
  message, Popconfirm, Slider, Divider, Typography
} from 'antd';
import { 
  PlusOutlined, EditOutlined, DeleteOutlined, 
  ShoppingOutlined, UserOutlined, SearchOutlined, ReloadOutlined 
} from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import dayjs from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';

dayjs.extend(isBetween);

const { RangePicker } = DatePicker;
const { Option } = Select;
const { Title } = Typography;

// --- 1. INTERFACES & MOCK DATA ---

interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
}

interface OrderItem {
  productId: number;
  productName: string;
  quantity: number;
  price: number;
}

interface Order {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  products: OrderItem[];
  totalAmount: number;
  status: 'Chờ xử lý' | 'Đang giao' | 'Hoàn thành' | 'Đã hủy';
  createdAt: string;
}

const initialProducts: Product[] = [
  { id: 1, name: 'Laptop Dell XPS 13', category: 'Laptop', price: 25000000, quantity: 15 },
  { id: 2, name: 'iPhone 15 Pro Max', category: 'Điện thoại', price: 30000000, quantity: 8 },
  { id: 3, name: 'Samsung Galaxy S24', category: 'Điện thoại', price: 22000000, quantity: 20 },
  { id: 4, name: 'iPad Air M2', category: 'Máy tính bảng', price: 18000000, quantity: 5 },
  { id: 5, name: 'MacBook Air M3', category: 'Laptop', price: 28000000, quantity: 12 },
  { id: 6, name: 'AirPods Pro 2', category: 'Phụ kiện', price: 6000000, quantity: 0 },
  { id: 7, name: 'Samsung Galaxy Tab S9', category: 'Máy tính bảng', price: 15000000, quantity: 7 },
  { id: 8, name: 'Logitech MX Master 3', category: 'Phụ kiện', price: 2500000, quantity: 25 },
];

const initialOrders: Order[] = [
  {
    id: 'DH001',
    customerName: 'Nguyễn Văn A',
    phone: '0912345678',
    address: '123 Nguyễn Huệ, Q1, TP.HCM',
    products: [{ productId: 1, productName: 'Laptop Dell XPS 13', quantity: 1, price: 25000000 }],
    totalAmount: 25000000,
    status: 'Chờ xử lý',
    createdAt: '2024-01-15'
  }
];

// --- 2. MAIN COMPONENT ---

const OrderManagement: React.FC = () => {
  // --- STATE ---
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('products');
    return saved ? JSON.parse(saved) : initialProducts;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('orders');
    return saved ? JSON.parse(saved) : initialOrders;
  });

  // State cho UI
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // State Product Filter
  const [prodSearch, setProdSearch] = useState('');
  const [prodCategory, setProdCategory] = useState<string | null>(null);
  const [prodPriceRange, setProdPriceRange] = useState<[number, number]>([0, 100000000]);
  const [prodStatusFilter, setProdStatusFilter] = useState<string | null>(null);

  // State Order Filter
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string | null>(null);
  const [orderDateRange, setOrderDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);

  // Modals
  const [isProdModalOpen, setIsProdModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [isOrderDetailOpen, setIsOrderDetailOpen] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);

  const [formProd] = Form.useForm();
  const [formOrder] = Form.useForm();

  // --- EFFECT: PERSIST LOCAL STORAGE ---
  useEffect(() => {
    localStorage.setItem('products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('orders', JSON.stringify(orders));
  }, [orders]);

  // --- LOGIC: HELPERS ---
  const getProductStatus = (quantity: number) => {
    if (quantity === 0) return { label: 'Hết hàng', color: 'red' };
    if (quantity <= 10) return { label: 'Sắp hết', color: 'orange' };
    return { label: 'Còn hàng', color: 'green' };
  };

  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);

  // --- LOGIC: PRODUCTS ---
  const handleSaveProduct = (values: any) => {
    if (editingProduct) {
      // Edit
      const updated = products.map(p => p.id === editingProduct.id ? { ...p, ...values } : p);
      setProducts(updated);
      message.success('Cập nhật sản phẩm thành công');
    }
    setIsProdModalOpen(false);
    setEditingProduct(null);
    formProd.resetFields();
  };

  const filteredProducts = products.filter(p => {
    const matchName = p.name.toLowerCase().includes(prodSearch.toLowerCase());
    const matchCat = prodCategory ? p.category === prodCategory : true;
    const matchPrice = p.price >= prodPriceRange[0] && p.price <= prodPriceRange[1];
    
    let matchStatus = true;
    if (prodStatusFilter) {
      const status = getProductStatus(p.quantity).label;
      matchStatus = status === prodStatusFilter;
    }

    return matchName && matchCat && matchPrice && matchStatus;
  });

  // --- LOGIC: ORDERS ---
  const handleCreateOrder = (values: any) => {
    // values.products là mảng id
    const orderItems: OrderItem[] = values.selectedProducts.map((item: any) => {
      const prod = products.find(p => p.id === item.productId);
      return {
        productId: item.productId,
        productName: prod?.name || 'Unknown',
        quantity: item.quantity,
        price: prod?.price || 0,
      };
    });

    const total = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    const newOrder: Order = {
      id: `DH${Math.floor(Math.random() * 10000)}`,
      customerName: values.customerName,
      phone: values.phone,
      address: values.address,
      products: orderItems,
      totalAmount: total,
      status: 'Chờ xử lý',
      createdAt: dayjs().format('YYYY-MM-DD'),
    };

    setOrders([newOrder, ...orders]);
    message.success('Tạo đơn hàng thành công');
    setIsOrderModalOpen(false);
    formOrder.resetFields();
  };

  const handleUpdateOrderStatus = (orderId: string, newStatus: Order['status']) => {
    const oldOrder = orders.find(o => o.id === orderId);
    if (!oldOrder) return;

    const oldStatus = oldOrder.status;

    // Logic kho hàng
  
    if (newStatus === 'Hoàn thành' && oldStatus !== 'Hoàn thành') {
      const updatedProducts = [...products];
      let enoughStock = true;

      oldOrder.products.forEach(item => {
        const prodIndex = updatedProducts.findIndex(p => p.id === item.productId);
        if (prodIndex > -1) {
            if(updatedProducts[prodIndex].quantity < item.quantity) {
                enoughStock = false;
            } else {
                updatedProducts[prodIndex].quantity -= item.quantity;
            }
        }
      });

      if (!enoughStock) {
        message.error('Không đủ tồn kho để hoàn thành đơn hàng này!');
        return;
      }
      setProducts(updatedProducts);
    }

    if (newStatus === 'Đã hủy' && oldStatus === 'Hoàn thành') {
      const updatedProducts = [...products];
      oldOrder.products.forEach(item => {
        const prodIndex = updatedProducts.findIndex(p => p.id === item.productId);
        if (prodIndex > -1) {
          updatedProducts[prodIndex].quantity += item.quantity;
        }
      });
      setProducts(updatedProducts);
    }

    // Cập nhật trạng thái đơn hàng
    const updatedOrders = orders.map(o => o.id === orderId ? { ...o, status: newStatus } : o);
    setOrders(updatedOrders);
    message.success(`Đã cập nhật trạng thái: ${newStatus}`);
  };

  const filteredOrders = orders.filter(o => {
    const matchSearch = o.customerName.toLowerCase().includes(orderSearch.toLowerCase()) || 
                        o.id.toLowerCase().includes(orderSearch.toLowerCase());
    const matchStatus = orderStatusFilter ? o.status === orderStatusFilter : true;
    
    let matchDate = true;
    if (orderDateRange) {
      const orderDate = dayjs(o.createdAt);
      matchDate = orderDate.isBetween(orderDateRange[0], orderDateRange[1], 'day', '[]');
    }

    return matchSearch && matchStatus && matchDate;
  });

  // --- LOGIC: DASHBOARD STATS ---
  const stats = useMemo(() => {
    const totalProducts = products.length;
    const totalInventoryValue = products.reduce((sum, p) => sum + (p.price * p.quantity), 0);
    const totalOrders = orders.length;
    const revenue = orders
      .filter(o => o.status === 'Hoàn thành')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    
    const statusCount = {
      pending: orders.filter(o => o.status === 'Chờ xử lý').length,
      shipping: orders.filter(o => o.status === 'Đang giao').length,
      completed: orders.filter(o => o.status === 'Hoàn thành').length,
      cancelled: orders.filter(o => o.status === 'Đã hủy').length,
    };

    return { totalProducts, totalInventoryValue, totalOrders, revenue, statusCount };
  }, [products, orders]);

  // --- RENDER FUNCTIONS ---

  const renderDashboard = () => (
    <div style={{ marginTop: 24 }}>
      <Row gutter={[16, 16]}>
        <Col span={6}><Card><Statistic title="Tổng sản phẩm" value={stats.totalProducts} prefix={<ShoppingOutlined />} /></Card></Col>
        <Col span={6}><Card><Statistic title="Giá trị tồn kho" value={stats.totalInventoryValue} formatter={(val) => formatCurrency(Number(val))} /></Card></Col>
        <Col span={6}><Card><Statistic title="Tổng đơn hàng" value={stats.totalOrders} prefix={<UserOutlined />} /></Card></Col>
        <Col span={6}><Card><Statistic title="Doanh thu" value={stats.revenue} valueStyle={{ color: '#3f8600' }} formatter={(val) => formatCurrency(Number(val))} /></Card></Col>
      </Row>
      <Divider orientation="left">Trạng thái đơn hàng</Divider>
      <Space size="large">
         <Tag color="blue">Chờ xử lý: {stats.statusCount.pending}</Tag>
         <Tag color="cyan">Đang giao: {stats.statusCount.shipping}</Tag>
         <Tag color="green">Hoàn thành: {stats.statusCount.completed}</Tag>
         <Tag color="red">Đã hủy: {stats.statusCount.cancelled}</Tag>
      </Space>
    </div>
  );

  const productColumns = [
    { title: 'STT', key: 'index', render: (_: any, __: any, index: number) => index + 1 },
    { title: 'Tên SP', dataIndex: 'name', sorter: (a: Product, b: Product) => a.name.localeCompare(b.name) },
    { title: 'Danh mục', dataIndex: 'category', filters: Array.from(new Set(products.map(p=>({text: p.category, value: p.category})))), onFilter: (val: any, rec: Product) => rec.category === val },
    { title: 'Giá', dataIndex: 'price', render: (val: number) => formatCurrency(val), sorter: (a: Product, b: Product) => a.price - b.price },
    { title: 'SL Tồn', dataIndex: 'quantity', sorter: (a: Product, b: Product) => a.quantity - b.quantity },
    { title: 'Trạng thái', key: 'status', render: (_: any, record: Product) => {
        const { label, color } = getProductStatus(record.quantity);
        return <Tag color={color}>{label}</Tag>;
    }},
    { title: 'Thao tác', key: 'action', render: (_: any, record: Product) => (
        <Button icon={<EditOutlined />} onClick={() => { setEditingProduct(record); formProd.setFieldsValue(record); setIsProdModalOpen(true); }}>Sửa</Button>
    )}
  ];

  const orderColumns = [
    { title: 'Mã ĐH', dataIndex: 'id' },
    { title: 'Khách hàng', dataIndex: 'customerName' },
    { title: 'Số SP', key: 'count', render: (_: any, rec: Order) => rec.products.length, align: 'center' as const },
    { title: 'Tổng tiền', dataIndex: 'totalAmount', render: (val: number) => formatCurrency(val), sorter: (a: Order, b: Order) => a.totalAmount - b.totalAmount },
    { title: 'Ngày tạo', dataIndex: 'createdAt', sorter: (a: Order, b: Order) => dayjs(a.createdAt).unix() - dayjs(b.createdAt).unix() },
    { title: 'Trạng thái', dataIndex: 'status', render: (status: string, record: Order) => (
        <Select 
            value={status} 
            style={{ width: 120 }} 
            onChange={(val) => handleUpdateOrderStatus(record.id, val)}
            disabled={status === 'Đã hủy' || (status === 'Hoàn thành' && record.status === 'Hoàn thành')} // Logic chặn sửa nếu đã huỷ
        >
            <Option value="Chờ xử lý">Chờ xử lý</Option>
            <Option value="Đang giao">Đang giao</Option>
            <Option value="Hoàn thành">Hoàn thành</Option>
            <Option value="Đã hủy">Đã hủy</Option>
        </Select>
    )},
    { title: 'Thao tác', key: 'action', render: (_: any, record: Order) => (
        <Button icon={<SearchOutlined />} onClick={() => { setViewingOrder(record); setIsOrderDetailOpen(true); }}>Chi tiết</Button>
    )}
  ];

  return (
    <PageContainer title="Hệ thống Quản lý Bán hàng">
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab} type="card">
          {/* TAB 1: DASHBOARD */}
          <Tabs.TabPane tab="Tổng quan" key="dashboard">
             {renderDashboard()}
          </Tabs.TabPane>

          {/* TAB 2: PRODUCTS */}
          <Tabs.TabPane tab="Quản lý Sản phẩm" key="products">
            <Space style={{ marginBottom: 16 }} wrap>
                <Input placeholder="Tìm tên SP..." prefix={<SearchOutlined/>} onChange={e => setProdSearch(e.target.value)} style={{ width: 200 }} />
                <Select placeholder="Danh mục" allowClear style={{ width: 150 }} onChange={setProdCategory}>
                    {Array.from(new Set(products.map(p => p.category))).map(c => <Option key={c} value={c}>{c}</Option>)}
                </Select>
                <Select placeholder="Trạng thái" allowClear style={{ width: 150 }} onChange={setProdStatusFilter}>
                    <Option value="Còn hàng">Còn hàng</Option>
                    <Option value="Sắp hết">Sắp hết</Option>
                    <Option value="Hết hàng">Hết hàng</Option>
                </Select>
                <div style={{ width: 200, marginLeft: 10 }}>
                    <Slider range defaultValue={[0, 100000000]} max={100000000} step={1000000} onChange={setProdPriceRange} tooltip={{ formatter: value => `${value ? value/1000000 : 0}Tr` }} />
                </div>
            </Space>
            
            <Table 
                dataSource={filteredProducts} 
                columns={productColumns as any} 
                rowKey="id" 
                pagination={{ pageSize: 5 }} 
            />
          </Tabs.TabPane>

          {/* TAB 3: ORDERS */}
          <Tabs.TabPane tab="Quản lý Đơn hàng" key="orders">
             <Space style={{ marginBottom: 16 }} wrap>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsOrderModalOpen(true)}>Tạo đơn mới</Button>
                <Input placeholder="Tìm tên KH hoặc Mã ĐH" onChange={e => setOrderSearch(e.target.value)} style={{ width: 200 }} />
                <Select placeholder="Lọc trạng thái" allowClear onChange={setOrderStatusFilter} style={{ width: 150 }}>
                     <Option value="Chờ xử lý">Chờ xử lý</Option>
                     <Option value="Đang giao">Đang giao</Option>
                     <Option value="Hoàn thành">Hoàn thành</Option>
                     <Option value="Đã hủy">Đã hủy</Option>
                </Select>
                <RangePicker onChange={(dates) => setOrderDateRange(dates as any)} />
             </Space>
             <Table 
                dataSource={filteredOrders} 
                columns={orderColumns as any} 
                rowKey="id" 
             />
          </Tabs.TabPane>
        </Tabs>
      </Card>

      {/* MODAL: EDIT PRODUCT */}
      <Modal title="Sửa sản phẩm" open={isProdModalOpen} onCancel={() => setIsProdModalOpen(false)} onOk={() => formProd.submit()}>
        <Form form={formProd} layout="vertical" onFinish={handleSaveProduct}>
            <Form.Item name="name" label="Tên sản phẩm" rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item name="category" label="Danh mục" rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item name="price" label="Giá" rules={[{ required: true }]}><InputNumber style={{width: '100%'}} /></Form.Item>
            <Form.Item name="quantity" label="Số lượng" rules={[{ required: true }]}><InputNumber style={{width: '100%'}} /></Form.Item>
        </Form>
      </Modal>

      {/* MODAL: CREATE ORDER */}
      <Modal title="Tạo đơn hàng mới" open={isOrderModalOpen} onCancel={() => setIsOrderModalOpen(false)} onOk={() => formOrder.submit()} width={700}>
        <Form form={formOrder} layout="vertical" onFinish={handleCreateOrder}>
            <Row gutter={16}>
                <Col span={12}>
                    <Form.Item name="customerName" label="Tên khách hàng" rules={[{ required: true }]}><Input /></Form.Item>
                </Col>
                <Col span={12}>
                    <Form.Item name="phone" label="SĐT" rules={[{ required: true, pattern: /^\d{10,11}$/, message: 'SĐT không hợp lệ' }]}><Input /></Form.Item>
                </Col>
            </Row>
            <Form.Item name="address" label="Địa chỉ" rules={[{ required: true }]}><Input /></Form.Item>
            
            <Form.List name="selectedProducts">
                {(fields, { add, remove }) => (
                    <>
                    {fields.map(({ key, name, ...restField }) => (
                        <Space key={key} style={{ display: 'flex', marginBottom: 8 }} align="baseline">
                            <Form.Item {...restField} name={[name, 'productId']} rules={[{ required: true, message: 'Chọn SP' }]}>
                                <Select placeholder="Chọn sản phẩm" style={{ width: 250 }} onChange={() => { /* Trigger update max quantity if needed */ }}>
                                    {products.map(p => (
                                        <Option key={p.id} value={p.id} disabled={p.quantity === 0}>
                                            {p.name} (Tồn: {p.quantity}) - {formatCurrency(p.price)}
                                        </Option>
                                    ))}
                                </Select>
                            </Form.Item>
                            <Form.Item {...restField} name={[name, 'quantity']} rules={[
                                { required: true, message: 'Nhập SL' },
                                ({ getFieldValue }) => ({
                                    validator(_, value) {
                                        const productId = getFieldValue(['selectedProducts', name, 'productId']);
                                        const product = products.find(p => p.id === productId);
                                        if (product && value > product.quantity) {
                                            return Promise.reject(new Error(`Quá tồn kho (${product.quantity})`));
                                        }
                                        return Promise.resolve();
                                    },
                                }),
                            ]}>
                                <InputNumber placeholder="SL" min={1} />
                            </Form.Item>
                            <DeleteOutlined onClick={() => remove(name)} style={{color: 'red'}} />
                        </Space>
                    ))}
                    <Form.Item>
                        <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>Thêm sản phẩm</Button>
                    </Form.Item>
                    </>
                )}
            </Form.List>
        </Form>
      </Modal>

      {/* MODAL: ORDER DETAIL */}
      <Modal title="Chi tiết đơn hàng" open={isOrderDetailOpen} onCancel={() => setIsOrderDetailOpen(false)} footer={null}>
         {viewingOrder && (
             <div>
                 <p><strong>Mã ĐH:</strong> {viewingOrder.id}</p>
                 <p><strong>Khách hàng:</strong> {viewingOrder.customerName} - {viewingOrder.phone}</p>
                 <p><strong>Địa chỉ:</strong> {viewingOrder.address}</p>
                 <p><strong>Ngày tạo:</strong> {viewingOrder.createdAt}</p>
                 <p><strong>Trạng thái:</strong> <Tag>{viewingOrder.status}</Tag></p>
                 <Divider>Sản phẩm</Divider>
                 <Table 
                    dataSource={viewingOrder.products}
                    rowKey="productId"
                    pagination={false}
                    columns={[
                        { title: 'Tên SP', dataIndex: 'productName' },
                        { title: 'SL', dataIndex: 'quantity' },
                        { title: 'Đơn giá', dataIndex: 'price', render: (val) => formatCurrency(val) },
                        { title: 'Thành tiền', render: (_, r) => formatCurrency(r.price * r.quantity) }
                    ]}
                    summary={(pageData) => {
                        return (
                            <Table.Summary.Row>
                                <Table.Summary.Cell index={0} colSpan={3} align="right"><strong>Tổng cộng:</strong></Table.Summary.Cell>
                                <Table.Summary.Cell index={1}><strong>{formatCurrency(viewingOrder.totalAmount)}</strong></Table.Summary.Cell>
                            </Table.Summary.Row>
                        );
                    }}
                 />
             </div>
         )}
      </Modal>
    </PageContainer>
  );
};

export default OrderManagement;