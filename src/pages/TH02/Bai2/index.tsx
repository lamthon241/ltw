import React, { useState, useEffect } from 'react';
import { Card, Tabs, Button, Table, Modal, Form, Input, Select, InputNumber, Space, Tag, Popconfirm, message, Row, Col, Divider } from 'antd';
import { PageContainer } from '@ant-design/pro-components';
import { PlusOutlined, DeleteOutlined, FileTextOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Option } = Select;
const { TextArea } = Input;

// --- Định nghĩa Interface ---
interface KnowledgeBlock { id: string; name: string; }
interface Subject { id: string; code: string; name: string; credits: number; }
interface Question { id: string; code: string; subjectId: string; blockId: string; content: string; difficulty: string; }
interface ExamStructureReq { blockId: string; difficulty: string; count: number; }
interface ExamStructure { id: string; name: string; subjectId: string; requirements: ExamStructureReq[]; }
interface Exam { id: string; name: string; subjectId: string; structureId: string; createdAt: string; questions: Question[]; }

const difficulties = ['Dễ', 'Trung bình', 'Khó', 'Rất khó'];

// --- Dữ liệu mặc định mẫu để test ---
const defaultBlocks = [{ id: 'b1', name: 'Tổng quan' }, { id: 'b2', name: 'Chuyên sâu' }];
const defaultSubjects = [{ id: 's1', code: 'INT1332', name: 'Lập trình Web', credits: 3 }];
const defaultQuestions = [
  { id: 'q1', code: 'CQ01', subjectId: 's1', blockId: 'b1', content: 'HTML là gì?', difficulty: 'Dễ' },
  { id: 'q2', code: 'CQ02', subjectId: 's1', blockId: 'b1', content: 'CSS dùng để làm gì?', difficulty: 'Dễ' },
  { id: 'q3', code: 'CQ03', subjectId: 's1', blockId: 'b2', content: 'Trình bày Lifecycle của React Component', difficulty: 'Trung bình' },
  { id: 'q4', code: 'CQ04', subjectId: 's1', blockId: 'b2', content: 'Phân biệt useState và useReducer', difficulty: 'Khó' },
];

const ExamManager: React.FC = () => {
  // --- States lưu LocalStorage ---
  const [blocks, setBlocks] = useState<KnowledgeBlock[]>(() => JSON.parse(localStorage.getItem('blocks') || JSON.stringify(defaultBlocks)));
  const [subjects, setSubjects] = useState<Subject[]>(() => JSON.parse(localStorage.getItem('exam_subjects') || JSON.stringify(defaultSubjects)));
  const [questions, setQuestions] = useState<Question[]>(() => JSON.parse(localStorage.getItem('questions') || JSON.stringify(defaultQuestions)));
  const [structures, setStructures] = useState<ExamStructure[]>(() => JSON.parse(localStorage.getItem('structures') || '[]'));
  const [exams, setExams] = useState<Exam[]>(() => JSON.parse(localStorage.getItem('exams') || '[]'));

  // --- UI States ---
  const [activeTab, setActiveTab] = useState('1');
  
  // Modals
  const [isBlockModal, setIsBlockModal] = useState(false);
  const [isSubjectModal, setIsSubjectModal] = useState(false);
  const [isQuestionModal, setIsQuestionModal] = useState(false);
  const [isStructureModal, setIsStructureModal] = useState(false);
  const [viewExam, setViewExam] = useState<Exam | null>(null);

  // Forms
  const [formBlock] = Form.useForm();
  const [formSubject] = Form.useForm();
  const [formQuestion] = Form.useForm();
  const [formStructure] = Form.useForm();

  // Filters for questions
  const [filterSub, setFilterSub] = useState<string | null>(null);
  const [filterDiff, setFilterDiff] = useState<string | null>(null);

  // Sync to LocalStorage
  useEffect(() => { localStorage.setItem('blocks', JSON.stringify(blocks)); }, [blocks]);
  useEffect(() => { localStorage.setItem('exam_subjects', JSON.stringify(subjects)); }, [subjects]);
  useEffect(() => { localStorage.setItem('questions', JSON.stringify(questions)); }, [questions]);
  useEffect(() => { localStorage.setItem('structures', JSON.stringify(structures)); }, [structures]);
  useEffect(() => { localStorage.setItem('exams', JSON.stringify(exams)); }, [exams]);

  // --- Logic Save ---
  const handleSaveBlock = (v: any) => { setBlocks([...blocks, { id: Date.now().toString(), ...v }]); setIsBlockModal(false); formBlock.resetFields(); message.success('Thêm khối kiến thức thành công'); };
  const handleSaveSubject = (v: any) => { setSubjects([...subjects, { id: Date.now().toString(), ...v }]); setIsSubjectModal(false); formSubject.resetFields(); message.success('Thêm môn học thành công'); };
  const handleSaveQuestion = (v: any) => { setQuestions([...questions, { id: Date.now().toString(), ...v }]); setIsQuestionModal(false); formQuestion.resetFields(); message.success('Thêm câu hỏi thành công'); };
  
  const handleSaveStructure = (v: any) => {
    if(!v.requirements || v.requirements.length === 0) { message.error('Vui lòng thêm ít nhất 1 yêu cầu cấu trúc!'); return; }
    setStructures([...structures, { id: Date.now().toString(), name: v.name, subjectId: v.subjectId, requirements: v.requirements }]);
    setIsStructureModal(false); formStructure.resetFields(); message.success('Lưu cấu trúc thành công');
  };

  // --- Sinh Đề Thi ---
  const generateExam = (structureId: string) => {
    const structure = structures.find(s => s.id === structureId);
    if (!structure) return;

    const pool = questions.filter(q => q.subjectId === structure.subjectId);
    let selectedQuestions: Question[] = [];

    // Kiểm tra và lấy câu hỏi ngẫu nhiên cho từng yêu cầu
    for (let req of structure.requirements) {
      const matchingQs = pool.filter(q => q.blockId === req.blockId && q.difficulty === req.difficulty);
      if (matchingQs.length < req.count) {
        const blockName = blocks.find(b => b.id === req.blockId)?.name;
        message.error(`Lỗi: Không đủ câu hỏi cho Khối "${blockName}", mức độ "${req.difficulty}". Cần ${req.count}, nhưng thư viện chỉ có ${matchingQs.length} câu.`);
        return;
      }
      // Shuffle và chọn
      const shuffled = [...matchingQs].sort(() => 0.5 - Math.random());
      selectedQuestions.push(...shuffled.slice(0, req.count));
    }

    const newExam: Exam = {
      id: Date.now().toString(),
      name: `Đề thi ${structure.name} - ${dayjs().format('DD/MM HH:mm')}`,
      subjectId: structure.subjectId,
      structureId: structure.id,
      createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      questions: selectedQuestions
    };

    setExams([newExam, ...exams]);
    message.success('Tạo đề thi tự động thành công!');
  };

  // --- Render ---
  return (
    <PageContainer title="TH02 - Bài 2: Hệ thống Ngân hàng Câu hỏi & Đề thi">
      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          
          {/* TAB 1: MÔN HỌC & KHỐI KIẾN THỨC */}
          <Tabs.TabPane tab="Môn học & Khối kiến thức" key="1">
            <Row gutter={24}>
              <Col span={12}>
                <Card title="Khối kiến thức" extra={<Button type="primary" size="small" icon={<PlusOutlined />} onClick={() => setIsBlockModal(true)}>Thêm</Button>}>
                  <Table dataSource={blocks} rowKey="id" pagination={{ pageSize: 5 }} size="small"
                    columns={[ { title: 'Tên khối', dataIndex: 'name' }, { title: 'Xóa', render: (_, r) => <Popconfirm title="Xóa?" onConfirm={() => setBlocks(blocks.filter(b=>b.id!==r.id))}><Button danger size="small" icon={<DeleteOutlined />}/></Popconfirm> } ]} 
                  />
                </Card>
              </Col>
              <Col span={12}>
                <Card title="Môn học" extra={<Button type="primary" size="small" icon={<PlusOutlined />} onClick={() => setIsSubjectModal(true)}>Thêm</Button>}>
                  <Table dataSource={subjects} rowKey="id" pagination={{ pageSize: 5 }} size="small"
                    columns={[ { title: 'Mã', dataIndex: 'code' }, { title: 'Tên môn', dataIndex: 'name' }, { title: 'Tín chỉ', dataIndex: 'credits' }, { title: 'Xóa', render: (_, r) => <Popconfirm title="Xóa?" onConfirm={() => setSubjects(subjects.filter(s=>s.id!==r.id))}><Button danger size="small" icon={<DeleteOutlined />}/></Popconfirm> } ]} 
                  />
                </Card>
              </Col>
            </Row>
          </Tabs.TabPane>

          {/* TAB 2: NGÂN HÀNG CÂU HỎI */}
          <Tabs.TabPane tab="Ngân hàng câu hỏi" key="2">
            <Space style={{ marginBottom: 16 }}>
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsQuestionModal(true)}>Thêm câu hỏi</Button>
              <Select placeholder="Lọc theo môn" allowClear style={{ width: 150 }} onChange={setFilterSub}>
                {subjects.map(s => <Option key={s.id} value={s.id}>{s.name}</Option>)}
              </Select>
              <Select placeholder="Lọc độ khó" allowClear style={{ width: 150 }} onChange={setFilterDiff}>
                {difficulties.map(d => <Option key={d} value={d}>{d}</Option>)}
              </Select>
            </Space>
            <Table 
              dataSource={questions.filter(q => (!filterSub || q.subjectId === filterSub) && (!filterDiff || q.difficulty === filterDiff))} 
              rowKey="id" 
              bordered
              columns={[
                { title: 'Mã CH', dataIndex: 'code', width: 80 },
                { title: 'Môn học', render: (_, r) => subjects.find(s=>s.id === r.subjectId)?.name },
                { title: 'Khối KT', render: (_, r) => blocks.find(b=>b.id === r.blockId)?.name },
                { title: 'Nội dung', dataIndex: 'content' },
                { title: 'Độ khó', dataIndex: 'difficulty', render: (d) => <Tag color={d==='Dễ'?'green':d==='Trung bình'?'blue':d==='Khó'?'orange':'red'}>{d}</Tag> },
                { title: 'Thao tác', render: (_, r) => <Popconfirm title="Xóa câu hỏi này?" onConfirm={() => setQuestions(questions.filter(q=>q.id!==r.id))}><Button danger size="small">Xóa</Button></Popconfirm> }
              ]} 
            />
          </Tabs.TabPane>

          {/* TAB 3: QUẢN LÝ ĐỀ THI */}
          <Tabs.TabPane tab="Quản lý & Tạo Đề thi" key="3">
            <Row gutter={24}>
              <Col span={10}>
                <Card title="Cấu trúc Đề thi" extra={<Button type="primary" size="small" onClick={() => setIsStructureModal(true)}>Tạo cấu trúc</Button>}>
                   <Table dataSource={structures} rowKey="id" size="small" columns={[
                     { title: 'Tên cấu trúc', dataIndex: 'name' },
                     { title: 'Môn', render: (_, r) => subjects.find(s=>s.id===r.subjectId)?.name },
                     { title: 'Thao tác', align: 'center', render: (_, r) => (
                       <Space>
                         <Button type="primary" ghost size="small" onClick={() => generateExam(r.id)}>Tạo Đề Từ Cấu Trúc Này</Button>
                         <Popconfirm title="Xóa?" onConfirm={() => setStructures(structures.filter(s=>s.id!==r.id))}><Button danger size="small" icon={<DeleteOutlined/>}/></Popconfirm>
                       </Space>
                     )}
                   ]} />
                </Card>
              </Col>
              <Col span={14}>
                <Card title="Danh sách Đề thi đã tạo">
                  <Table dataSource={exams} rowKey="id" size="small" columns={[
                     { title: 'Tên đề thi', dataIndex: 'name' },
                     { title: 'Ngày tạo', dataIndex: 'createdAt' },
                     { title: 'Số câu', render: (_, r) => r.questions.length },
                     { title: 'Thao tác', align: 'center', render: (_, r) => (
                       <Space>
                         <Button icon={<FileTextOutlined/>} size="small" onClick={() => setViewExam(r)}>Xem Đề</Button>
                         <Popconfirm title="Xóa?" onConfirm={() => setExams(exams.filter(e=>e.id!==r.id))}><Button danger size="small" icon={<DeleteOutlined/>}/></Popconfirm>
                       </Space>
                     )}
                   ]} />
                </Card>
              </Col>
            </Row>
          </Tabs.TabPane>

        </Tabs>
      </Card>

      {/* --- CÁC MODAL THÊM DỮ LIỆU --- */}
      <Modal title="Thêm khối kiến thức" visible={isBlockModal} onOk={() => formBlock.submit()} onCancel={() => setIsBlockModal(false)}>
        <Form form={formBlock} layout="vertical" onFinish={handleSaveBlock}><Form.Item name="name" label="Tên khối" rules={[{ required: true }]}><Input /></Form.Item></Form>
      </Modal>

      <Modal title="Thêm môn học" visible={isSubjectModal} onOk={() => formSubject.submit()} onCancel={() => setIsSubjectModal(false)}>
        <Form form={formSubject} layout="vertical" onFinish={handleSaveSubject}>
          <Form.Item name="code" label="Mã môn" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="name" label="Tên môn" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="credits" label="Số tín chỉ" rules={[{ required: true }]}><InputNumber min={1} style={{width:'100%'}} /></Form.Item>
        </Form>
      </Modal>

      <Modal title="Thêm câu hỏi mới" visible={isQuestionModal} onOk={() => formQuestion.submit()} onCancel={() => setIsQuestionModal(false)}>
        <Form form={formQuestion} layout="vertical" onFinish={handleSaveQuestion}>
          <Form.Item name="code" label="Mã câu hỏi" rules={[{ required: true }]}><Input /></Form.Item>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="subjectId" label="Môn học" rules={[{ required: true }]}><Select>{subjects.map(s => <Option key={s.id} value={s.id}>{s.name}</Option>)}</Select></Form.Item></Col>
            <Col span={12}><Form.Item name="blockId" label="Khối kiến thức" rules={[{ required: true }]}><Select>{blocks.map(b => <Option key={b.id} value={b.id}>{b.name}</Option>)}</Select></Form.Item></Col>
          </Row>
          <Form.Item name="difficulty" label="Độ khó" rules={[{ required: true }]}><Select>{difficulties.map(d => <Option key={d} value={d}>{d}</Option>)}</Select></Form.Item>
          <Form.Item name="content" label="Nội dung câu hỏi" rules={[{ required: true }]}><TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>

      {/* Modal Tạo Cấu trúc đề thi */}
      <Modal title="Lưu cấu trúc đề thi" visible={isStructureModal} onOk={() => formStructure.submit()} onCancel={() => setIsStructureModal(false)} width={600}>
        <Form form={formStructure} layout="vertical" onFinish={handleSaveStructure}>
          <Form.Item name="name" label="Tên cấu trúc (VD: Đề giữa kỳ LTW)" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="subjectId" label="Áp dụng cho môn học" rules={[{ required: true }]}><Select>{subjects.map(s => <Option key={s.id} value={s.id}>{s.name}</Option>)}</Select></Form.Item>
          
          <Divider>Yêu cầu cấu trúc</Divider>
          <Form.List name="requirements">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Space key={key} style={{ display: 'flex', marginBottom: 8 }} align="baseline">
                    <Form.Item {...restField} name={[name, 'blockId']} rules={[{ required: true, message: 'Chọn khối' }]}>
                      <Select placeholder="Khối kiến thức" style={{ width: 180 }}>{blocks.map(b => <Option key={b.id} value={b.id}>{b.name}</Option>)}</Select>
                    </Form.Item>
                    <Form.Item {...restField} name={[name, 'difficulty']} rules={[{ required: true, message: 'Chọn độ khó' }]}>
                      <Select placeholder="Độ khó" style={{ width: 120 }}>{difficulties.map(d => <Option key={d} value={d}>{d}</Option>)}</Select>
                    </Form.Item>
                    <Form.Item {...restField} name={[name, 'count']} rules={[{ required: true, message: 'Nhập SL' }]}>
                      <InputNumber placeholder="Số lượng" min={1} />
                    </Form.Item>
                    <DeleteOutlined onClick={() => remove(name)} style={{ color: 'red' }} />
                  </Space>
                ))}
                <Form.Item><Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>Thêm yêu cầu (VD: 2 câu Dễ - Khối Tổng quan)</Button></Form.Item>
              </>
            )}
          </Form.List>
        </Form>
      </Modal>

      {/* Modal Xem chi tiết Đề thi */}
      <Modal title={`Chi tiết: ${viewExam?.name}`} visible={!!viewExam} onCancel={() => setViewExam(null)} footer={null} width={700}>
        {viewExam?.questions.map((q, index) => (
          <div key={q.id} style={{ marginBottom: 15, padding: 10, border: '1px solid #f0f0f0', borderRadius: 5 }}>
            <b>Câu {index + 1}: ({blocks.find(b=>b.id===q.blockId)?.name} - Mức độ: <span style={{color:'red'}}>{q.difficulty}</span>)</b>
            <p style={{ marginTop: 8 }}>{q.content}</p>
          </div>
        ))}
      </Modal>

    </PageContainer>
  );
};

export default ExamManager;