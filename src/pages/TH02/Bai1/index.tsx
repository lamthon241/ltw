import React, { useState } from 'react';
import { Card, Button, Typography, Space, Table, Tag, Statistic, Row, Col } from 'antd';
import { PageContainer } from '@ant-design/pro-components';
import { ScissorOutlined, CodeSandboxOutlined, FileOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

type Choice = 'Kéo' | 'Búa' | 'Bao';
type Result = 'Thắng' | 'Thua' | 'Hòa';

interface Match {
  round: number;
  player: Choice;
  computer: Choice;
  result: Result;
}

const choices: Choice[] = ['Kéo', 'Búa', 'Bao'];

const RockPaperScissors: React.FC = () => {
  const [history, setHistory] = useState<Match[]>([]);
  const [stats, setStats] = useState({ win: 0, lose: 0, draw: 0 });

  const determineWinner = (player: Choice, computer: Choice): Result => {
    if (player === computer) return 'Hòa';
    if (
      (player === 'Búa' && computer === 'Kéo') ||
      (player === 'Kéo' && computer === 'Bao') ||
      (player === 'Bao' && computer === 'Búa')
    ) {
      return 'Thắng';
    }
    return 'Thua';
  };

  const handlePlay = (playerChoice: Choice) => {
    const computerChoice = choices[Math.floor(Math.random() * choices.length)];
    const result = determineWinner(playerChoice, computerChoice);

    const newMatch: Match = {
      round: history.length + 1,
      player: playerChoice,
      computer: computerChoice,
      result: result,
    };

    setHistory([newMatch, ...history]);
    
    setStats(prev => ({
      win: result === 'Thắng' ? prev.win + 1 : prev.win,
      lose: result === 'Thua' ? prev.lose + 1 : prev.lose,
      draw: result === 'Hòa' ? prev.draw + 1 : prev.draw,
    }));
  };

  const columns = [
    { title: 'Ván', dataIndex: 'round', align: 'center' as const },
    { title: 'Bạn chọn', dataIndex: 'player', align: 'center' as const },
    { title: 'Máy chọn', dataIndex: 'computer', align: 'center' as const },
    { 
      title: 'Kết quả', 
      dataIndex: 'result', 
      align: 'center' as const,
      render: (res: Result) => {
        let color = res === 'Thắng' ? 'green' : res === 'Thua' ? 'red' : 'default';
        return <Tag color={color}>{res}</Tag>;
      }
    },
  ];

  return (
    <PageContainer title="TH02 - Bài 1: Oẳn Tù Tì">
      <Row gutter={[16, 16]}>
        <Col span={24} md={12}>
          <Card title="Chọn nước đi của bạn" style={{ textAlign: 'center', height: '100%' }}>
            <Space size="large" style={{ marginTop: 20 }}>
              <Button size="large" icon={<ScissorOutlined />} onClick={() => handlePlay('Kéo')}>Kéo</Button>
              <Button size="large" icon={<CodeSandboxOutlined />} onClick={() => handlePlay('Búa')}>Búa</Button>
              <Button size="large" icon={<FileOutlined />} onClick={() => handlePlay('Bao')}>Bao</Button>
            </Space>

            {history.length > 0 && (
              <div style={{ marginTop: 40 }}>
                <Title level={4}>Kết quả ván vừa rồi:</Title>
                <Text style={{ fontSize: 18 }}>
                  Bạn chọn <b>{history[0].player}</b> - Máy chọn <b>{history[0].computer}</b>
                  <br />
                  KẾT QUẢ: <Tag color={history[0].result === 'Thắng' ? 'green' : history[0].result === 'Thua' ? 'red' : 'default'} style={{ fontSize: 16, marginTop: 10, padding: '5px 15px' }}>{history[0].result}</Tag>
                </Text>
              </div>
            )}
          </Card>
        </Col>
        
        <Col span={24} md={12}>
          <Card title="Thống kê & Lịch sử" style={{ height: '100%' }}>
            <Row justify="space-around" style={{ marginBottom: 20 }}>
              <Statistic title="Thắng" value={stats.win} valueStyle={{ color: '#3f8600' }} />
              <Statistic title="Hòa" value={stats.draw} />
              <Statistic title="Thua" value={stats.lose} valueStyle={{ color: '#cf1322' }} />
            </Row>
            <Table 
              dataSource={history} 
              columns={columns} 
              rowKey="round" 
              pagination={{ pageSize: 5 }} 
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </PageContainer>
  );
};

export default RockPaperScissors;