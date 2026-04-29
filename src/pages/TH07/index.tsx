import React, { useState, useEffect, useMemo } from 'react';
import { Card, Tabs, Button, Table, Modal, Form, Input, Select, Popconfirm, message, Space, Tag, Typography, Row, Col, Divider, Avatar, Pagination } from 'antd';
import { PageContainer } from '@ant-design/pro-components';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, EyeOutlined, CalendarOutlined, UserOutlined, ArrowLeftOutlined, TagsOutlined, GithubOutlined, LinkedinOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Option } = Select;
const { Text, Title, Paragraph } = Typography;

// --- Interfaces ---
interface TagItem { id: string; name: string; color: string; }
interface BlogPost {
  id: string; title: string; slug: string; summary: string; content: string;
  coverImage: string; author: string; tags: string[]; status: 'Nháp' | 'Đã đăng';
  views: number; createdAt: string;
}

// --- Dữ liệu Mặc định ---
const defaultTags: TagItem[] = [
  { id: 't1', name: 'ReactJS', color: 'blue' }, { id: 't2', name: 'Lập trình', color: 'green' }, { id: 't3', name: 'Cuộc sống', color: 'orange' }
];
const defaultPosts: BlogPost[] = [
  {
    id: 'p1', title: 'Hành trình học ReactJS từ con số 0', slug: 'hanh-trinh-hoc-reactjs', 
    summary: 'Chia sẻ kinh nghiệm tự học ReactJS hiệu quả...', content: 'Đây là nội dung bài viết. Bạn có thể dùng **Markdown** để viết bài...',
    coverImage: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=600&q=80',
    author: 'Admin', tags: ['t1', 't2'], status: 'Đã đăng', views: 150, createdAt: '2026-03-20 10:00:00'
  },
  {
    id: 'p2', title: 'Cân bằng giữa code và cuộc sống', slug: 'can-bang-cuoc-song', 
    summary: 'Làm sao để không bị burnout khi làm lập trình viên?', content: 'Burnout là một vấn đề phổ biến...',
    coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=600&q=80',
    author: 'Admin', tags: ['t2', 't3'], status: 'Đã đăng', views: 320, createdAt: '2026-03-25 15:30:00'
  }
];

// ĐÃ ĐỔI TÊN COMPONENT THÀNH TH07
const TH07: React.FC = () => {
  // --- States (Lưu LocalStorage) ---
  const [tags, setTags] = useState<TagItem[]>(() => JSON.parse(localStorage.getItem('blog_tags') || JSON.stringify(defaultTags)));
  const [posts, setPosts] = useState<BlogPost[]>(() => JSON.parse(localStorage.getItem('blog_posts') || JSON.stringify(defaultPosts)));

  // --- UI & Logic States ---
  const [activeTab, setActiveTab] = useState('1');
  const [viewPostId, setViewPostId] = useState<string | null>(null); // Để chuyển đổi giữa List và Detail
  
  // States cho Home
  const [currentPage, setCurrentPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterTag, setFilterTag] = useState<string | null>(null);
  
  // Modals (Admin)
  const [isPostModal, setIsPostModal] = useState(false);
  const [isTagModal, setIsTagModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formPost] = Form.useForm();
  const [formTag] = Form.useForm();

  // Sync to LocalStorage
  useEffect(() => { localStorage.setItem('blog_tags', JSON.stringify(tags)); }, [tags]);
  useEffect(() => { localStorage.setItem('blog_posts', JSON.stringify(posts)); }, [posts]);

  // --- Logic Debounce 300ms ---
  useEffect(() => {
    const timerId = setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => clearTimeout(timerId); // Clear timeout nếu người dùng gõ tiếp
  }, [searchInput]);

  // --- 1. Lọc và Phân trang (Home) ---
  const homePosts = useMemo(() => {
    let result = posts.filter(p => p.status === 'Đã đăng');
    if (filterTag) result = result.filter(p => p.tags.includes(filterTag));
    if (debouncedSearch) result = result.filter(p => p.title.toLowerCase().includes(debouncedSearch.toLowerCase()));
    return result.sort((a, b) => dayjs(b.createdAt).unix() - dayjs(a.createdAt).unix());
  }, [posts, filterTag, debouncedSearch]);

  const paginatedPosts = homePosts.slice((currentPage - 1) * 9, currentPage * 9);

  // --- 2. Logic Xem chi tiết bài viết ---
  const handleReadPost = (id: string) => {
    // Tăng lượt xem tự động
    const updatedPosts = posts.map(p => p.id === id ? { ...p, views: p.views + 1 } : p);
    setPosts(updatedPosts);
    setViewPostId(id);
    window.scrollTo(0, 0); // Cuộn lên đầu trang
  };

  const currentPost = posts.find(p => p.id === viewPostId);
  
  // Tìm bài viết liên quan (Cùng tag, trừ bài hiện tại)
  const relatedPosts = useMemo(() => {
    if (!currentPost) return [];
    return posts
      .filter(p => p.status === 'Đã đăng' && p.id !== currentPost.id && p.tags.some(t => currentPost.tags.includes(t)))
      .slice(0, 3); // Lấy tối đa 3 bài
  }, [currentPost, posts]);

  // --- 3. Logic Admin: Quản lý Bài viết ---
  const handleSavePost = (v: any) => {
    const newPost: BlogPost = {
      id: editingId || Date.now().toString(),
      ...v,
      views: editingId ? (posts.find(p=>p.id===editingId)?.views || 0) : 0,
      createdAt: editingId ? (posts.find(p=>p.id===editingId)?.createdAt || dayjs().format('YYYY-MM-DD HH:mm:ss')) : dayjs().format('YYYY-MM-DD HH:mm:ss')
    };
    if (editingId) setPosts(posts.map(p => p.id === editingId ? newPost : p));
    else setPosts([newPost, ...posts]);
    setIsPostModal(false); formPost.resetFields(); message.success('Lưu bài viết thành công');
  };

  // --- 4. Logic Admin: Quản lý Thẻ ---
  const handleSaveTag = (v: any) => {
    if (editingId) setTags(tags.map(t => t.id === editingId ? { ...t, ...v } : t));
    else setTags([...tags, { id: Date.now().toString(), ...v, color: ['blue','green','orange','purple','magenta'][Math.floor(Math.random()*5)] }]);
    setIsTagModal(false); formTag.resetFields(); message.success('Lưu thẻ thành công');
  };

  const handleDeleteTag = (id: string) => {
    const isUsed = posts.some(p => p.tags.includes(id));
    if (isUsed) return message.error('Thẻ đang được sử dụng, không thể xóa!');
    setTags(tags.filter(t => t.id !== id));
    message.success('Đã xóa thẻ');
  };

  // --- Render ---
  return (
    <PageContainer title="Personal Blog - Nơi chia sẻ kiến thức">
      <Card>
        <Tabs activeKey={activeTab} onChange={(k) => { setActiveTab(k); setViewPostId(null); }}>
          
          {/* TAB 1: TRANG CHỦ & CHI TIẾT BÀI VIẾT */}
          <Tabs.TabPane tab="Trang chủ" key="1">
            {viewPostId && currentPost ? (
              // --- GIAO DIỆN CHI TIẾT BÀI VIẾT ---
              <div style={{ maxWidth: 800, margin: '0 auto' }}>
                <Button icon={<ArrowLeftOutlined />} onClick={() => setViewPostId(null)} style={{ marginBottom: 20 }}>Quay lại</Button>
                <Title level={2}>{currentPost.title}</Title>
                <Space style={{ marginBottom: 20 }} split={<Divider type="vertical" />}>
                  <Text type="secondary"><UserOutlined /> {currentPost.author}</Text>
                  <Text type="secondary"><CalendarOutlined /> {dayjs(currentPost.createdAt).format('DD/MM/YYYY')}</Text>
                  <Text type="secondary"><EyeOutlined /> {currentPost.views} lượt xem</Text>
                </Space>
                <div style={{ marginBottom: 20 }}>
                  {currentPost.tags.map(tid => {
                    const tag = tags.find(t => t.id === tid);
                    return tag ? <Tag color={tag.color} key={tid}>{tag.name}</Tag> : null;
                  })}
                </div>
                <img src={currentPost.coverImage} alt="cover" style={{ width: '100%', borderRadius: 8, marginBottom: 24, objectFit: 'cover', maxHeight: 400 }} />
                
                {/* Giả lập Render Markdown bằng cách giữ nguyên dòng */}
                <Paragraph style={{ fontSize: 16, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
                  {currentPost.content}
                </Paragraph>

                <Divider />
                <Title level={4}>Bài viết liên quan</Title>
                <Row gutter={[16, 16]}>
                  {relatedPosts.map(rp => (
                    <Col xs={24} sm={8} key={rp.id}>
                      <Card hoverable cover={<img alt="cover" src={rp.coverImage} style={{ height: 120, objectFit: 'cover' }}/>} onClick={() => handleReadPost(rp.id)}>
                        <Card.Meta title={rp.title} description={<Text type="secondary" ellipsis>{rp.summary}</Text>} />
                      </Card>
                    </Col>
                  ))}
                  {relatedPosts.length === 0 && <Text type="secondary">Không có bài viết liên quan.</Text>}
                </Row>
              </div>
            ) : (
              // --- GIAO DIỆN DANH SÁCH BÀI VIẾT (TRANG CHỦ) ---
              <>
                <Row gutter={16} justify="space-between" style={{ marginBottom: 20 }}>
                  <Col xs={24} md={8}>
                    <Input prefix={<SearchOutlined />} placeholder="Tìm kiếm bài viết (Debounce 300ms)..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} allowClear />
                  </Col>
                  <Col xs={24} md={16} style={{ textAlign: 'right' }}>
                    <Space>
                      <Text strong><TagsOutlined /> Lọc theo thẻ:</Text>
                      <Tag color={filterTag === null ? 'blue' : 'default'} style={{ cursor: 'pointer' }} onClick={() => {setFilterTag(null); setCurrentPage(1);}}>Tất cả</Tag>
                      {tags.map(t => (
                        <Tag key={t.id} color={filterTag === t.id ? t.color : 'default'} style={{ cursor: 'pointer' }} onClick={() => {setFilterTag(t.id); setCurrentPage(1);}}>
                          {t.name}
                        </Tag>
                      ))}
                    </Space>
                  </Col>
                </Row>

                <Row gutter={[24, 24]}>
                  {paginatedPosts.map(p => (
                    <Col xs={24} sm={12} lg={8} key={p.id}>
                      <Card hoverable cover={<img alt="cover" src={p.coverImage} style={{ height: 200, objectFit: 'cover' }} />} onClick={() => handleReadPost(p.id)}>
                        <Space style={{ marginBottom: 8 }}>
                          {p.tags.map(tid => {
                            const tag = tags.find(t => t.id === tid);
                            return tag ? <Tag color={tag.color} key={tid}>{tag.name}</Tag> : null;
                          })}
                        </Space>
                        <Card.Meta 
                          title={p.title} 
                          description={<Paragraph ellipsis={{ rows: 2 }} type="secondary">{p.summary}</Paragraph>} 
                        />
                        <Divider style={{ margin: '12px 0' }} />
                        <Row justify="space-between">
                          <Text type="secondary" style={{ fontSize: 12 }}><CalendarOutlined /> {dayjs(p.createdAt).format('DD/MM/YYYY')}</Text>
                          <Text type="secondary" style={{ fontSize: 12 }}><UserOutlined /> {p.author}</Text>
                        </Row>
                      </Card>
                    </Col>
                  ))}
                </Row>
                <div style={{ textAlign: 'center', marginTop: 30 }}>
                  <Pagination current={currentPage} total={homePosts.length} pageSize={9} onChange={setCurrentPage} />
                </div>
              </>
            )}
          </Tabs.TabPane>

          {/* TAB 2: TRANG GIỚI THIỆU */}
          <Tabs.TabPane tab="Giới thiệu" key="2">
            <Row justify="center">
              <Col xs={24} md={12} style={{ textAlign: 'center' }}>
                <Avatar size={120} src="https://api.dicebear.com/7.x/avataaars/svg?seed=Admin" style={{ marginBottom: 16, border: '2px solid #1890ff' }} />
                <Title level={3}>Trương Phúc Lâm</Title>
                <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>Fullstack Developer | Ghiền Code | Yêu Cà phê</Text>
                <Paragraph style={{ fontSize: 16 }}>
                  Xin chào! Tôi là một lập trình viên đam mê khám phá công nghệ mới. 
                  Blog này được lập ra để ghi lại hành trình học tập, chia sẻ những dòng code hay và những câu chuyện thú vị về ngành IT.
                </Paragraph>
                <Title level={5} style={{ marginTop: 20 }}>Kỹ năng</Title>
                <Space wrap style={{ marginBottom: 20 }}>
                  <Tag color="blue">ReactJS</Tag><Tag color="green">Node.js</Tag><Tag color="purple">TypeScript</Tag><Tag color="magenta">UmiJS</Tag>
                </Space>
                <br />
                <Space size="large" style={{ fontSize: 24, cursor: 'pointer' }}>
                  <GithubOutlined /> <LinkedinOutlined style={{ color: '#0e76a8' }}/>
                </Space>
              </Col>
            </Row>
          </Tabs.TabPane>

          {/* TAB 3: QUẢN LÝ BÀI VIẾT (ADMIN) */}
          <Tabs.TabPane tab="Quản lý Bài viết" key="3">
            <Button type="primary" icon={<PlusOutlined />} onClick={() => {setEditingId(null); formPost.resetFields(); formPost.setFieldsValue({ status: 'Nháp', author: 'Admin' }); setIsPostModal(true);}} style={{ marginBottom: 16 }}>
              Viết bài mới
            </Button>
            <Table dataSource={posts} rowKey="id" columns={[
              { title: 'Tiêu đề', dataIndex: 'title' },
              { title: 'Trạng thái', dataIndex: 'status', filters: [{text: 'Nháp', value: 'Nháp'}, {text: 'Đã đăng', value: 'Đã đăng'}], onFilter: (v: any, r) => r.status === v, render: (s) => <Tag color={s==='Đã đăng'?'green':'orange'}>{s}</Tag> },
              { title: 'Lượt xem', dataIndex: 'views', sorter: (a, b) => a.views - b.views },
              { title: 'Ngày tạo', dataIndex: 'createdAt', render: (d) => dayjs(d).format('DD/MM/YYYY HH:mm') },
              { title: 'Thao tác', render: (_, r) => <Space>
                  <Button size="small" icon={<EditOutlined/>} onClick={()=>{setEditingId(r.id); formPost.setFieldsValue(r); setIsPostModal(true);}}/>
                  <Popconfirm title="Chắc chắn xóa bài viết này?" onConfirm={()=>setPosts(posts.filter(p=>p.id!==r.id))}><Button danger size="small" icon={<DeleteOutlined/>}/></Popconfirm>
                </Space> }
            ]} pagination={{ pageSize: 5 }} />
          </Tabs.TabPane>

          {/* TAB 4: QUẢN LÝ THẺ (ADMIN) */}
          <Tabs.TabPane tab="Quản lý Thẻ" key="4">
            <Button type="primary" icon={<PlusOutlined />} onClick={() => {setEditingId(null); formTag.resetFields(); setIsTagModal(true);}} style={{ marginBottom: 16 }}>
              Thêm Thẻ
            </Button>
            <Table dataSource={tags} rowKey="id" columns={[
              { title: 'Tên thẻ', dataIndex: 'name', render: (n, r) => <Tag color={r.color}>{n}</Tag> },
              { title: 'Số bài viết sử dụng', render: (_, r) => posts.filter(p => p.tags.includes(r.id)).length },
              { title: 'Thao tác', render: (_, r) => <Space>
                  <Button size="small" icon={<EditOutlined/>} onClick={()=>{setEditingId(r.id); formTag.setFieldsValue(r); setIsTagModal(true);}}/>
                  <Popconfirm title="Xóa thẻ này?" onConfirm={() => handleDeleteTag(r.id)}><Button danger size="small" icon={<DeleteOutlined/>}/></Popconfirm>
                </Space> }
            ]} />
          </Tabs.TabPane>

        </Tabs>
      </Card>

      {/* --- CÁC MODALS  --- */}
      <Modal title={editingId ? "Sửa Bài viết" : "Viết Bài Mới"} visible={isPostModal} onOk={() => formPost.submit()} onCancel={() => setIsPostModal(false)} width={800}>
        <Form form={formPost} layout="vertical" onFinish={handleSavePost}>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="title" label="Tiêu đề" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="slug" label="Đường dẫn (Slug)" rules={[{ required: true }]}><Input placeholder="vd: bai-viet-so-1" /></Form.Item></Col>
          </Row>
          <Form.Item name="summary" label="Tóm tắt ngắn" rules={[{ required: true }]}><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="coverImage" label="Link Ảnh đại diện (URL)" rules={[{ required: true }]}><Input /></Form.Item>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="author" label="Tác giả" rules={[{ required: true }]}><Input disabled /></Form.Item></Col>
            <Col span={8}><Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}><Select><Option value="Nháp">Nháp</Option><Option value="Đã đăng">Đã đăng</Option></Select></Form.Item></Col>
            <Col span={8}><Form.Item name="tags" label="Gắn thẻ" rules={[{ required: true, message: 'Chọn ít nhất 1 thẻ' }]}><Select mode="multiple">{tags.map(t => <Option key={t.id} value={t.id}>{t.name}</Option>)}</Select></Form.Item></Col>
          </Row>
          <Form.Item name="content" label="Nội dung bài viết (Hỗ trợ Markdown cơ bản)" rules={[{ required: true }]}><Input.TextArea rows={8} placeholder="Sử dụng Markdown hoặc văn bản thuần..."/></Form.Item>
        </Form>
      </Modal>

      <Modal title={editingId ? "Sửa Thẻ" : "Thêm Thẻ Mới"} visible={isTagModal} onOk={() => formTag.submit()} onCancel={() => setIsTagModal(false)}>
        <Form form={formTag} layout="vertical" onFinish={handleSaveTag}>
          <Form.Item name="name" label="Tên Thẻ (Tag)" rules={[{ required: true }]}><Input placeholder="VD: React, Đời sống..." /></Form.Item>
        </Form>
      </Modal>

    </PageContainer>
  );
};


export default TH07;