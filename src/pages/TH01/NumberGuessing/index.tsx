import React, { useState, useEffect } from 'react';
import { Card, InputNumber, Button, Typography, Alert, Space, Statistic, message } from 'antd';
import { PageContainer } from '@ant-design/pro-components';
import { ReloadOutlined, CheckCircleOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

const NumberGuessing: React.FC = () => {
  const [targetNumber, setTargetNumber] = useState<number>(0);
  const [guess, setGuess] = useState<number | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState<number>(10);
  const [feedback, setFeedback] = useState<{ message: string; type: 'info' | 'success' | 'warning' | 'error' } | null>(null);
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [history, setHistory] = useState<number[]>([]); 

  const initGame = () => {
    setTargetNumber(Math.floor(Math.random() * 100) + 1);
    setGuess(null);
    setAttemptsLeft(10);
    setFeedback(null);
    setGameOver(false);
    setHistory([]);
  };

  useEffect(() => {
    initGame();
  }, []);

  const handleGuess = () => {
    if (guess === null) {
      message.warning('Nhập một số!');
      return;
    }

    if (guess < 1 || guess > 100) {
      message.warning('Nhập số từ 1 đến 100!');
      return;
    }

    const newAttempts = attemptsLeft - 1;
    setAttemptsLeft(newAttempts);
    setHistory([...history, guess]);

    if (guess === targetNumber) {
      setFeedback({ message: 'Chúc mừng! Bạn đã đoán đúng!', type: 'success' });
      setGameOver(true);
    } else if (newAttempts === 0) {
      setFeedback({ message: `Bạn đã hết lượt! Số đúng là ${targetNumber}.`, type: 'error' });
      setGameOver(true);
    } else if (guess < targetNumber) {
      setFeedback({ message: 'Bạn đoán quá thấp!', type: 'warning' });
    } else {
      setFeedback({ message: 'Bạn đoán quá cao!', type: 'warning' });
    }
    
    setGuess(null); 
  };

  return (
    <PageContainer title="Bài thực hành 01">
      <Card style={{ maxWidth: 600, margin: '0 auto', textAlign: 'center' }}>
        <Title level={3}>Trò chơi Đoán Số</Title>
        <Text type="secondary">Hệ thống đã sinh ra một số ngẫu nhiên từ 1 đến 100. Bạn có 10 lượt để đoán!</Text>
        
        <div style={{ margin: '24px 0' }}>
          <Statistic 
            title="Số lượt còn lại" 
            value={attemptsLeft} 
            valueStyle={{ color: attemptsLeft <= 3 ? '#cf1322' : '#3f8600', fontWeight: 'bold' }} 
          />
        </div>

        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          {/* Hiển thị thông báo (Thấp, Cao, Đúng, Hết lượt) */}
          {feedback && (
            <Alert message={feedback.message} type={feedback.type} showIcon />
          )}

          <Space>
            <InputNumber
              min={1}
              max={100}
              precision={0} // Chặn số thập phân
              value={guess}
              onChange={(value) => setGuess(value)}
              disabled={gameOver}
              placeholder="Nhập số dự đoán..."
              style={{ width: 200 }}
              onPressEnter={handleGuess} // Nhấn Enter để đoán luôn
              onKeyPress={(event) => {
                // Chỉ cho phép nhập số từ 0-9
                if (!/[0-9]/.test(event.key)) {
                  event.preventDefault();
                }
              }}
            />
            <Button 
              type="primary" 
              icon={<CheckCircleOutlined />} 
              onClick={handleGuess}
              disabled={gameOver}
            >
              Đoán ngay
            </Button>
          </Space>

          {history.length > 0 && (
            <div>
              <Text strong>Lịch sử các số đã đoán: </Text>
              <Text>{history.join(', ')}</Text>
            </div>
          )}

          {/* Nút chơi lại hiện ra khi game kết thúc */}
          {gameOver && (
            <Button type="dashed" icon={<ReloadOutlined />} onClick={initGame} style={{ marginTop: 16 }}>
              Chơi lại
            </Button>
          )}
        </Space>
      </Card>
    </PageContainer>
  );
};

export default NumberGuessing;