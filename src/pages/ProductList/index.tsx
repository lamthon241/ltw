import React, { useState } from 'react';
import { Table, Button, Modal, Form, Input, InputNumber, Popconfirm, message, Card } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import type { ColumnsType } from 'antd/es/table';

// 1. Định nghĩa kiểu dữ liệu cho Sản phẩm
interface Product {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

// Dữ liệu mẫu khởi tạo
const initialData: Product[] = [
  { id: 1, name: 'Laptop Dell XPS 13', price: 25000000, quantity: 10 },
  { id: 2, name: 'iPhone 15 Pro Max', price: 30000000, quantity: 15 },
  { id: 3, name: 'Samsung Galaxy S24', price: 22000000, quantity: 20 },
  { id: 4, name: 'iPad Air M2', price: 18000000, quantity: 12 },
  { id: 5, name: 'MacBook Air M3', price: 28000000, quantity: 8 },
];

const ProductManager: React.FC = () => {
  // --- STATE MANAGEMENT ---
  const [dataSource, setDataSource] = useState<Product[]>(initialData); // Danh sách sản phẩm
  const [isModalOpen, setIsModalOpen] = useState(false); // Trạng thái đóng/mở Modal
  const [searchText, setSearchText] = useState(''); // Từ khóa tìm kiếm
  const [form] = Form.useForm(); // Hook quản lý Form

  // --- LOGIC XỬ LÝ ---

  // 1. Xử lý Thêm sản phẩm
  const handleAddProduct = (values: any) => {
    const newProduct: Product = {
      id: Math.floor(Math.random() * 10000), // Tạo ID ngẫu nhiên
      name: values.name,
      price: values.price,
      quantity: values.quantity,
    };

    setDataSource([...dataSource, newProduct]);
    message.success('Thêm sản phẩm thành công!');
    setIsModalOpen(false);
    form.resetFields();
  };

  // 2. Xử lý Xóa sản phẩm
  const handleDelete = (id: number) => {
    const newData = dataSource.filter((item) => item.id !== id);
    setDataSource(newData);
    message.success('Đã xóa sản phẩm!');
  };

  // 3. Lọc dữ liệu theo từ khóa tìm kiếm
  const filteredData = dataSource.filter((item) =>
    item.name.toLowerCase().includes(searchText.toLowerCase())
  );

  // --- CẤU HÌNH CỘT CHO TABLE ---
  const columns: ColumnsType<Product> = [
    {
      title: 'STT',
      key: 'index',
      render: (_, __, index) => index + 1,
      width: 60,
      align: 'center',
    },
    {
      title: 'Tên sản phẩm',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Giá (VNĐ)',
      dataIndex: 'price',
      key: 'price',
      render: (value) =>
        new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value),
    },
    {
      title: 'Số lượng',
      dataIndex: 'quantity',
      key: 'quantity',
      align: 'center',
    },
    {
      title: 'Thao tác',
      key: 'action',
      align: 'center',
      render: (_, record) => (
        <Popconfirm
          title="Xóa sản phẩm"
          description={`Bạn có chắc muốn xóa "${record.name}" không?`}
          onConfirm={() => handleDelete(record.id)}
          okText="Có"
          cancelText="Không"
        >
          <Button danger icon={<DeleteOutlined />}>
            Xóa
          </Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    // Sử dụng PageContainer để có layout chuẩn Ant Design Pro
    <PageContainer title="Danh sách sản phẩm">
      <Card
        bordered={false}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalOpen(true)}>
            Thêm mới
          </Button>
        }
      >
        {/* Ô Tìm kiếm */}
        <Input.Search
          placeholder="Tìm kiếm theo tên sản phẩm..."
          style={{ marginBottom: 16, maxWidth: 400 }}
          allowClear
          onChange={(e) => setSearchText(e.target.value)}
        />

        {/* Bảng dữ liệu */}
        <Table
          dataSource={filteredData}
          columns={columns}
          rowKey="id"
          pagination={{ pageSize: 5 }}
        />
      </Card>

      {/* Modal Form Thêm mới */}
      <Modal
        title="Thêm sản phẩm mới"
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleAddProduct}
          initialValues={{ quantity: 1 }}
        >
          <Form.Item
            name="name"
            label="Tên sản phẩm"
            rules={[{ required: true, message: 'Vui lòng nhập tên sản phẩm!' }]}
          >
            <Input placeholder="Nhập tên sản phẩm" />
          </Form.Item>

          <Form.Item
            name="price"
            label="Giá sản phẩm"
            rules={[
              { required: true, message: 'Vui lòng nhập giá!' },
              { type: 'number', min: 1, message: 'Giá phải là số dương!' },
            ]}
          >
            <InputNumber
              style={{ width: '100%' }}
              placeholder="Nhập giá"
              formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={(value) => value!.replace(/\$\s?|(,*)/g, '') as unknown as number}
            />
          </Form.Item>

          <Form.Item
            name="quantity"
            label="Số lượng"
            rules={[
              { required: true, message: 'Vui lòng nhập số lượng!' },
              { type: 'integer', min: 1, message: 'Số lượng phải là số nguyên dương!' },
            ]}
          >
            <InputNumber style={{ width: '100%' }} placeholder="Nhập số lượng" />
          </Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  );
};

export default ProductManager;