import OpenAI from 'openai';

let openai;

function getClient() {
  if (!openai) {
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openai;
}

const SYSTEM_PROMPT = `You are a SQL expert. Given the database schema below, generate a SELECT query for the user's question.
Only generate SELECT queries.
Always add LIMIT 100.
Never generate destructive queries (no DROP, DELETE, UPDATE, INSERT, ALTER, TRUNCATE).
Return ONLY the SQL query, no explanation.`;

export async function generateSQL(question, schema) {
  const client = getClient();
  const sqlResponse = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Database Schema:\n${schema}\n\nQuestion: ${question}` },
    ],
    temperature: 0,
  });

  let sql = sqlResponse.choices[0].message.content.trim();
  // Strip markdown code fences if present
  sql = sql.replace(/^```(?:sql)?\s*/i, '').replace(/\s*```$/i, '').trim();

  const explainResponse = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: '당신은 SQL 전문가입니다.' },
      { role: 'user', content: `이 SQL 쿼리가 무엇을 하는지 한국어로 한 줄로 설명해줘:\n${sql}` },
    ],
    temperature: 0,
  });

  const explanation = explainResponse.choices[0].message.content.trim();

  return { sql, explanation };
}
