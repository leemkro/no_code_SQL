import { Router } from 'express';
import { getSchema } from '../services/schemaService.js';
import { generateSQL } from '../services/aiService.js';
import { validateSQL } from '../services/sqlSafety.js';
import { executeQuery } from '../services/dbService.js';

const router = Router();

// In-memory history store (shared with history route)
export const queryHistory = [];

router.post('/', async (req, res, next) => {
  try {
    const { question, connectionId } = req.body;

    if (!question || !connectionId) {
      return res.status(400).json({
        success: false,
        error: 'question과 connectionId는 필수입니다.',
      });
    }

    // 1) Get schema
    const schema = await getSchema(connectionId);

    // 2) Generate SQL via AI
    const { sql: rawSQL, explanation } = await generateSQL(question, schema.formatted);

    // 3) Validate & sanitize SQL
    const sql = validateSQL(rawSQL);

    // 4) Execute query
    const { rows, columns, rowCount } = await executeQuery(connectionId, sql);

    const executedAt = new Date().toISOString();

    // Save to history
    const historyEntry = {
      id: `q_${Date.now()}`,
      question,
      sql,
      explanation,
      rowCount,
      executedAt,
      connectionId,
    };
    queryHistory.unshift(historyEntry);

    // 5) Return response
    res.json({
      success: true,
      data: { question, sql, explanation, results: rows, columns, rowCount, executedAt },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
