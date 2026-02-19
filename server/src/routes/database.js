import { Router } from 'express';
import { connectDB, getConnections, disconnectDB } from '../services/dbService.js';
import { getSchema } from '../services/schemaService.js';

const router = Router();

// GET /api/database/connections
router.get('/connections', (req, res) => {
  res.json({ success: true, data: getConnections() });
});

// POST /api/database/connect
router.post('/connect', (req, res, next) => {
  try {
    const { name, type, host, port, database, user, password } = req.body;

    if (!name || !type) {
      return res.status(400).json({
        success: false,
        error: 'name과 type은 필수입니다.',
      });
    }

    const id = `conn_${Date.now()}`;
    const conn = connectDB({ id, name, type, host, port, database, user, password });

    res.json({
      success: true,
      data: { id: conn.id, name: conn.name, type: conn.type, connected: true },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/database/:id/schema
router.get('/:id/schema', async (req, res, next) => {
  try {
    const schema = await getSchema(req.params.id);
    res.json({ success: true, data: schema });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/database/:id
router.delete('/:id', (req, res, next) => {
  try {
    disconnectDB(req.params.id);
    res.json({ success: true, message: '연결이 삭제되었습니다.' });
  } catch (err) {
    next(err);
  }
});

export default router;
