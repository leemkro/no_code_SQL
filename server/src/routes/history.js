import { Router } from 'express';
import { queryHistory } from './query.js';

const router = Router();

// GET /api/history
router.get('/', (req, res) => {
  res.json({ success: true, data: queryHistory });
});

// DELETE /api/history/:id
router.delete('/:id', (req, res) => {
  const idx = queryHistory.findIndex(h => h.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: '히스토리를 찾을 수 없습니다.' });
  }
  queryHistory.splice(idx, 1);
  res.json({ success: true, message: '삭제되었습니다.' });
});

export default router;
