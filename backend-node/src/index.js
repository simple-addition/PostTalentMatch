/**
 * 简历深度智能分析后台系统 - Express主入口
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(morgan('dev'));
app.use('/uploads', express.static(path.join(__dirname, '../data/uploads')));

// 路由
app.use('/api/settings', require('./routes/settings'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/analyze', require('./routes/analyze'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', version: '1.0.0' });
});

app.use((err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(500).json({ error: err.message || '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`[Resume Analyzer] Server running on http://localhost:${PORT}`);
  console.log(`[Resume Analyzer] AI Model: ${process.env.AI_MODEL || 'gpt-4o'}`);
  const hasKey = process.env.AI_API_KEY && process.env.AI_API_KEY !== 'sk-your-api-key-here';
  console.log(`[Resume Analyzer] API Key: ${hasKey ? 'Configured' : 'Using Mock Data'}`);
});
