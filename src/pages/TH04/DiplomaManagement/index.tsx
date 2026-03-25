import React, { useState, useEffect } from 'react';
import { Card, Tabs, Button, Table, Modal, Form, Input, InputNumber, Select, DatePicker, Popconfirm, message, Space, Tag, Row, Col, Typography, Descriptions, Divider } from 'antd';
import { PageContainer } from '@ant-design/pro-components';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Option } = Select;
const { Text, Title } = Typography;

// --- Định nghĩa Kiểu dữ liệu ---
interface DiplomaBook { id: string; year: number; currentRegNumber: number; }
interface Decision { id: string; decisionNumber: string; date: string; summary: string; bookId: string; lookupCount: number; }
interface FormField { id: string; name: string; type: 'String' | 'Number' | 'Date'; }
interface Diploma { 
  id: string; decisionId: string; regNumber: number; diplomaNumber: string; 
  studentId: string; fullName: string; dob: string; 
  dynamicData: Record<string, any>; 
}

const DiplomaManagement: React.FC = () => {
  // --- States (Lưu LocalStorage) ---
  const [books, setBooks] = useState<DiplomaBook[]>(() => JSON.parse(localStorage.getItem('dip_books') || '[]'));
  const [decisions, setDecisions] = useState<Decision[]>(() => JSON.parse(localStorage.getItem('dip_decisions') || '[]'));
  const [formFields, setFormFields] = useState<FormField[]>(() => JSON.parse(localStorage.getItem('dip_fields') || '[{"id":"f1","name":"Dân tộc","type":"String"},{"id":"f2","name":"Điểm trung bình","type":"Number"}]'));
  const [diplomas, setDiplomas] = useState<Diploma[]>(() => JSON.parse(localStorage.getItem('dip_diplomas') || '[]'));

  // --- UI States ---
  const [activeTab, setActiveTab] = useState('1');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchResult, setSearchResult] = useState<Diploma[] | null>(null);
  
  // Modals
  const [isBookModal, setIsBookModal] = useState(false);
  const [isDecModal, setIsDecModal] = useState(false);
  const [isFieldModal, setIsFieldModal] = useState(false);
  const [isDipModal, setIsDipModal] = useState(false);

  // Forms
  const [formBook] = Form.useForm();
  const [formDec] = Form.useForm();
  const [formField] = Form.useForm();
  const [formDip] = Form.useForm();
  const [formSearch] = Form.useForm();

  // Sync to LocalStorage
  useEffect(() => { localStorage.setItem('dip_books', JSON.stringify(books)); }, [books]);
  useEffect(() => { localStorage.setItem('dip_decisions', JSON.stringify(decisions)); }, [decisions]);
  useEffect(() => { localStorage.setItem('dip_fields', JSON.stringify(formFields)); }, [formFields]);
  useEffect(() => { localStorage.setItem('dip_diplomas', JSON.stringify(diplomas)); }, [diplomas]);

  // --- Logic Save ---
  const handleSaveBook = (v: any) => {
    if (books.find(b => b.year === v.year && b.id !== editingId)) return message.error(`Sổ năm ${v.year} đã tồn tại!`);
    if (editingId) setBooks(books.map(b => b.id === editingId ? { ...b, year: v.year } : b));
    else setBooks([...books, { id: Date.now().toString(), year: v.year, currentRegNumber: 0 }]);
    setIsBookModal(false); formBook.resetFields(); message.success('Lưu sổ thành công');
  };

  const handleSaveDec = (v: any) => {
    const newDec = { ...v, date: v.date.format('YYYY-MM-DD'), lookupCount: editingId ? decisions.find(d=>d.id===editingId)?.lookupCount || 0 : 0 };
    if (editingId) setDecisions(decisions.map(d => d.id === editingId ? { ...d, id: editingId, ...newDec } : d));
    else setDecisions([...decisions, { id: Date.now().toString(), ...newDec }]);
    setIsDecModal(false); formDec.resetFields(); message.success('Lưu quyết định thành công');
  };

  const handleSaveField = (v: any) => {
    if (editingId) setFormFields(formFields.map(f => f.id === editingId ? { ...f, ...v } : f));
    else setFormFields([...formFields, { id: Date.now().toString(), ...v }]);
    setIsFieldModal(false); formField.resetFields(); message.success('Cấu hình trường thành công');
  };

  const handleSaveDip = (v: any) => {
    const dec = decisions.find(d => d.id === v.decisionId);
    if (!dec) return message.error('Vui lòng chọn Quyết định!');
    const book = books.find(b => b.id === dec.bookId);
    if (!book) return message.error('Lỗi: Quyết định không thuộc sổ nào!');

    let regNum = 0;
    // Xử lý Ngày sinh & Dynamic Data (Date types)
    const formattedDob = v.dob.format('YYYY-MM-DD');
    const processedDynamic = { ...v.dynamicData };
    formFields.forEach(f => {
      if (f.type === 'Date' && processedDynamic[f.id]) {
        processedDynamic[f.id] = processedDynamic[f.id].format('YYYY-MM-DD');
      }
    });

    if (editingId) {
      regNum = diplomas.find(d => d.id === editingId)?.regNumber || 0;
      setDiplomas(diplomas.map(d => d.id === editingId ? { ...d, ...v, dob: formattedDob, regNumber: regNum, dynamicData: processedDynamic } : d));
    } else {
      regNum = book.currentRegNumber + 1;
      setBooks(books.map(b => b.id === book.id ? { ...b, currentRegNumber: regNum } : b)); // Tăng số vào sổ
      setDiplomas([...diplomas, { id: Date.now().toString(), ...v, dob: formattedDob, regNumber: regNum, dynamicData: processedDynamic }]);
    }
    setIsDipModal(false); formDip.resetFields(); message.success('Cấp văn bằng thành công');
  };

  // --- Logic Tra cứu ---
  const handleSearch = (v: any) => {
    // Đếm số lượng tham số đã nhập
    const filledParams = Object.values(v).filter(val => val !== undefined && val !== null && val !== '');
    if (filledParams.length < 2) {
      return message.error('Vui lòng nhập ít nhất 2 tham số để tra cứu!');
    }

    let results = diplomas;
    if (v.diplomaNumber) results = results.filter(d => d.diplomaNumber.includes(v.diplomaNumber));
    if (v.regNumber) results = results.filter(d => d.regNumber === v.regNumber);
    if (v.studentId) results = results.filter(d => d.studentId.includes(v.studentId));
    if (v.fullName) results = results.filter(d => d.fullName.toLowerCase().includes(v.fullName.toLowerCase()));
    if (v.dob) results = results.filter(d => d.dob === v.dob.format('YYYY-MM-DD'));

    setSearchResult(results);
    if (results.length > 0) {
      message.success(`Tìm thấy ${results.length} văn bằng!`);
      // Tăng lượt tra cứu cho Quyết định tương ứng (Chỉ tăng 1 lần cho mỗi lượt search nếu ra nhiều kết quả của cùng 1 QĐ)
      const uniqueDecIds = Array.from(new Set(results.map(r => r.decisionId)));
      setDecisions(decisions.map(dec => uniqueDecIds.includes(dec.id) ? { ...dec, lookupCount: dec.lookupCount + 1 } : dec));
    } else {
      message.warning('Không tìm thấy văn bằng nào khớp với thông tin!');
    }
  };

  // --- Render ---
  return (
    <PageContainer title="Hệ thống Quản lý Văn bằng Tốt nghiệp">
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          
          {/* TAB 1: SỔ & QUYẾT ĐỊNH */}
          <Tabs.TabPane tab="1. Quản lý Sổ & Quyết định" key="1">
            <Row gutter={24}>
              <Col span={8}>
                <Card title="Sổ Văn Bằng (Theo năm)" extra={<Button type="primary" size="small" icon={<PlusOutlined/>} onClick={() => {setEditingId(null); formBook.resetFields(); setIsBookModal(true);}}>Mở sổ mới</Button>}>
                  <Table dataSource={books} rowKey="id" size="small" pagination={{ pageSize: 5 }} columns={[
                    { title: 'Năm', dataIndex: 'year' }, { title: 'Số lượng đã cấp', dataIndex: 'currentRegNumber' }
                  ]} />
                </Card>
              </Col>
              <Col span={16}>
                <Card title="Quyết định Tốt nghiệp" extra={<Button type="primary" size="small" icon={<PlusOutlined/>} onClick={() => {setEditingId(null); formDec.resetFields(); setIsDecModal(true);}}>Thêm QĐ</Button>}>
                  <Table dataSource={decisions} rowKey="id" size="small" pagination={{ pageSize: 5 }} columns={[
                    { title: 'Số QĐ', dataIndex: 'decisionNumber' }, { title: 'Ngày ban hành', dataIndex: 'date' }, 
                    { title: 'Thuộc sổ năm', render: (_, r) => books.find(b=>b.id===r.bookId)?.year },
                    { title: 'Lượt tra cứu', dataIndex: 'lookupCount', render: (val) => <Tag color="blue">{val} lượt</Tag> },
                    { title: 'Trích yếu', dataIndex: 'summary' }
                  ]} />
                </Card>
              </Col>
            </Row>
          </Tabs.TabPane>

          {/* TAB 2: CẤU HÌNH BIỂU MẪU */}
          <Tabs.TabPane tab="2. Cấu hình Phụ lục (Form)" key="2">
            <Button type="primary" icon={<PlusOutlined/>} style={{marginBottom: 16}} onClick={() => {setEditingId(null); formField.resetFields(); setIsFieldModal(true);}}>Thêm trường thông tin</Button>
            <Table dataSource={formFields} rowKey="id" columns={[
              { title: 'Tên trường (VD: Dân tộc, GPA)', dataIndex: 'name' },
              { title: 'Kiểu dữ liệu', dataIndex: 'type', render: (t) => <Tag color={t==='String'?'green':t==='Number'?'orange':'purple'}>{t}</Tag> },
              { title: 'Thao tác', render: (_, r) => <Space>
                  <Button size="small" icon={<EditOutlined/>} onClick={()=>{setEditingId(r.id); formField.setFieldsValue(r); setIsFieldModal(true);}}/>
                  <Popconfirm title="Xóa trường này sẽ ảnh hưởng tới hiển thị VB cũ. Xóa?" onConfirm={()=>setFormFields(formFields.filter(f=>f.id!==r.id))}><Button danger size="small" icon={<DeleteOutlined/>}/></Popconfirm>
                </Space> }
            ]} />
          </Tabs.TabPane>

          {/* TAB 3: THÔNG TIN VĂN BẰNG */}
          <Tabs.TabPane tab="3. Cấp phát Văn bằng" key="3">
            <Button type="primary" icon={<PlusOutlined/>} style={{marginBottom: 16}} onClick={() => {setEditingId(null); formDip.resetFields(); setIsDipModal(true);}}>Cấp VB mới</Button>
            <Table dataSource={diplomas} rowKey="id" columns={[
              { title: 'Số vào sổ', dataIndex: 'regNumber', render: (v) => <b>{v}</b> },
              { title: 'Số hiệu VB', dataIndex: 'diplomaNumber' },
              { title: 'MSV', dataIndex: 'studentId' },
              { title: 'Họ và tên', dataIndex: 'fullName' },
              { title: 'Ngày sinh', dataIndex: 'dob' },
              { title: 'Quyết định', render: (_, r) => decisions.find(d=>d.id===r.decisionId)?.decisionNumber },
              { title: 'Thao tác', render: (_, r) => <Button danger size="small" onClick={()=>setDiplomas(diplomas.filter(d=>d.id!==r.id))}>Xóa</Button> }
            ]} />
          </Tabs.TabPane>

          {/* TAB 4: TRA CỨU */}
          <Tabs.TabPane tab="4. Tra cứu Văn bằng (Public)" key="4">
            <Card style={{ background: '#f9f9f9' }}>
              <Form form={formSearch} layout="inline" onFinish={handleSearch}>
                <Form.Item name="diplomaNumber" label="Số hiệu VB"><Input placeholder="Nhập..." /></Form.Item>
                <Form.Item name="regNumber" label="Số vào sổ"><InputNumber placeholder="Nhập..." /></Form.Item>
                <Form.Item name="studentId" label="Mã SV"><Input placeholder="Nhập..." /></Form.Item>
                <Form.Item name="fullName" label="Họ tên"><Input placeholder="Nhập..." /></Form.Item>
                <Form.Item name="dob" label="Ngày sinh"><DatePicker format="YYYY-MM-DD" /></Form.Item>
                <Form.Item><Button type="primary" htmlType="submit" icon={<SearchOutlined/>}>Tìm kiếm</Button></Form.Item>
              </Form>
              <Text type="secondary" style={{display:'block', marginTop:10}}>* Yêu cầu nhập ít nhất 2 tham số để tra cứu.</Text>
            </Card>

            {searchResult && (
              <div style={{ marginTop: 24 }}>
                <Title level={5}>Kết quả tra cứu ({searchResult.length})</Title>
                {searchResult.map(dip => {
                  const dec = decisions.find(d => d.id === dip.decisionId);
                  return (
                    <Card key={dip.id} style={{ marginBottom: 16, borderLeft: '4px solid #1890ff' }}>
                      <Descriptions title={<><Text type="secondary">Số hiệu:</Text> {dip.diplomaNumber}</>} column={2}>
                        <Descriptions.Item label="Số vào sổ"><b>{dip.regNumber}</b></Descriptions.Item>
                        <Descriptions.Item label="Mã Sinh viên"><b>{dip.studentId}</b></Descriptions.Item>
                        <Descriptions.Item label="Họ và tên">{dip.fullName}</Descriptions.Item>
                        <Descriptions.Item label="Ngày sinh">{dip.dob}</Descriptions.Item>
                        <Descriptions.Item label="Quyết định TN">{dec?.decisionNumber} (Cấp ngày: {dec?.date})</Descriptions.Item>
                        <Descriptions.Item label="Trích yếu QĐ">{dec?.summary}</Descriptions.Item>
                      </Descriptions>
                      {/* Hiển thị các trường động */}
                      {formFields.length > 0 && <Divider dashed style={{ margin: '12px 0' }} />}
                      <Descriptions column={2}>
                        {formFields.map(f => (
                          <Descriptions.Item key={f.id} label={f.name}>{dip.dynamicData?.[f.id] || '-'}</Descriptions.Item>
                        ))}
                      </Descriptions>
                    </Card>
                  );
                })}
              </div>
            )}
          </Tabs.TabPane>

        </Tabs>
      </Card>

      {/* --- CÁC MODALS (Dùng visible chống lỗi v4) --- */}
      <Modal title={editingId ? "Sửa Sổ" : "Mở Sổ Mới"} visible={isBookModal} onOk={() => formBook.submit()} onCancel={() => setIsBookModal(false)}>
        <Form form={formBook} layout="vertical" onFinish={handleSaveBook}>
          <Form.Item name="year" label="Năm phát hành" rules={[{ required: true }]}><InputNumber style={{width:'100%'}} min={2000} max={2100} /></Form.Item>
        </Form>
      </Modal>

      <Modal title={editingId ? "Sửa Quyết định" : "Thêm Quyết định"} visible={isDecModal} onOk={() => formDec.submit()} onCancel={() => setIsDecModal(false)}>
        <Form form={formDec} layout="vertical" onFinish={handleSaveDec}>
          <Form.Item name="decisionNumber" label="Số Quyết định (VD: 123/QĐ-PTIT)" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="date" label="Ngày ban hành" rules={[{ required: true }]}><DatePicker style={{width:'100%'}} format="YYYY-MM-DD" /></Form.Item>
          <Form.Item name="bookId" label="Lưu vào Sổ năm" rules={[{ required: true }]}><Select>{books.map(b => <Option key={b.id} value={b.id}>{b.year}</Option>)}</Select></Form.Item>
          <Form.Item name="summary" label="Trích yếu" rules={[{ required: true }]}><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal title={editingId ? "Sửa Cấu hình" : "Thêm Trường Thông tin"} visible={isFieldModal} onOk={() => formField.submit()} onCancel={() => setIsFieldModal(false)}>
        <Form form={formField} layout="vertical" onFinish={handleSaveField}>
          <Form.Item name="name" label="Tên trường (VD: Nơi sinh, GPA)" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="type" label="Kiểu dữ liệu" rules={[{ required: true }]}><Select><Option value="String">Văn bản (String)</Option><Option value="Number">Số (Number)</Option><Option value="Date">Ngày tháng (Date)</Option></Select></Form.Item>
        </Form>
      </Modal>

      <Modal title="Cấp phát Văn bằng Mới" visible={isDipModal} onOk={() => formDip.submit()} onCancel={() => setIsDipModal(false)} width={700}>
        <Form form={formDip} layout="vertical" onFinish={handleSaveDip}>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="decisionId" label="Thuộc Quyết định" rules={[{ required: true }]}><Select>{decisions.map(d => <Option key={d.id} value={d.id}>{d.decisionNumber}</Option>)}</Select></Form.Item></Col>
            <Col span={12}><Form.Item label="Số vào sổ"><Input disabled placeholder="(Hệ thống tự động cấp liên tục theo sổ)" /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="diplomaNumber" label="Số hiệu Văn bằng" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="studentId" label="Mã Sinh viên" rules={[{ required: true }]}><Input /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="fullName" label="Họ và tên" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="dob" label="Ngày sinh" rules={[{ required: true }]}><DatePicker style={{width:'100%'}} format="YYYY-MM-DD" /></Form.Item></Col>
          </Row>
          
          {/* Render các trường form động */}
          {formFields.length > 0 && <Divider orientation="left">Thông tin phụ lục (Lấy từ Cấu hình)</Divider>}
          <Row gutter={16}>
            {formFields.map(f => (
              <Col span={12} key={f.id}>
                <Form.Item name={['dynamicData', f.id]} label={f.name} rules={[{ required: true }]}>
                  {f.type === 'String' ? <Input /> : f.type === 'Number' ? <InputNumber style={{width:'100%'}} /> : <DatePicker style={{width:'100%'}} format="YYYY-MM-DD" />}
                </Form.Item>
              </Col>
            ))}
          </Row>
        </Form>
      </Modal>

    </PageContainer>
  );
};

export default DiplomaManagement;