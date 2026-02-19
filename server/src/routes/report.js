import { Router } from 'express';

const router = Router();

const reports = [];

// POST /api/report/save
router.post('/save', (req, res) => {
  const { title, description, sql, results, columns, connectionId } = req.body;

  if (!title) {
    return res.status(400).json({ success: false, error: 'title은 필수입니다.' });
  }

  const report = {
    id: `rpt_${Date.now()}`,
    title,
    description: description || '',
    sql: sql || '',
    results: results || [],
    columns: columns || [],
    connectionId: connectionId || null,
    createdAt: new Date().toISOString(),
  };

  reports.push(report);
  res.json({ success: true, data: report });
});

// GET /api/report
router.get('/', (req, res) => {
  const list = reports.map(r => ({
    id: r.id,
    title: r.title,
    description: r.description,
    createdAt: r.createdAt,
  }));
  res.json({ success: true, data: list });
});

// GET /api/report/:id
router.get('/:id', (req, res) => {
  const report = reports.find(r => r.id === req.params.id);
  if (!report) {
    return res.status(404).json({ success: false, error: '리포트를 찾을 수 없습니다.' });
  }
  res.json({ success: true, data: report });
});

export default router;
