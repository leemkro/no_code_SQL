import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/errorHandler.js';
import { initDemoDB, connectDB } from './services/dbService.js';
import { DB_TYPES } from './config/db.js';
import queryRouter from './routes/query.js';
import databaseRouter from './routes/database.js';
import historyRouter from './routes/history.js';
import reportRouter from './routes/report.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Routes
app.use('/api/query', queryRouter);
app.use('/api/database', databaseRouter);
app.use('/api/history', historyRouter);
app.use('/api/report', reportRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'No-code SQL 서버가 정상 동작 중입니다.' });
});

// Error handler
app.use(errorHandler);

// Initialize demo DB and start server
const demoDbPath = initDemoDB();
connectDB({
  id: 'demo',
  name: '데모 SQLite DB',
  type: DB_TYPES.SQLITE,
  database: demoDbPath,
});
console.log('✅ 데모 SQLite DB 초기화 완료');

app.listen(PORT, () => {
  console.log(`🚀 No-code SQL 서버가 포트 ${PORT}에서 실행 중입니다.`);
  console.log(`   Health check: http://localhost:${PORT}/api/health`);
});
