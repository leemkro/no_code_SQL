const FORBIDDEN_KEYWORDS = [
  'DROP',
  'DELETE',
  'UPDATE',
  'INSERT',
  'ALTER',
  'TRUNCATE',
  'CREATE',
  'REPLACE',
  'GRANT',
  'REVOKE',
  'EXEC',
  'EXECUTE',
];

export function validateSQL(sql) {
  if (!sql || typeof sql !== 'string') {
    throw Object.assign(new Error('SQL이 비어있습니다.'), { status: 400 });
  }

  let cleaned = sql.trim();

  // Remove trailing semicolons
  cleaned = cleaned.replace(/;+\s*$/, '');

  // Block multi-statement queries
  if (cleaned.includes(';')) {
    throw Object.assign(new Error('다중 쿼리는 허용되지 않습니다.'), { status: 400 });
  }

  const upper = cleaned.toUpperCase();

  // Only allow SELECT
  if (!upper.startsWith('SELECT') && !upper.startsWith('WITH')) {
    throw Object.assign(new Error('SELECT 쿼리만 허용됩니다.'), { status: 400 });
  }

  // Block destructive keywords
  for (const keyword of FORBIDDEN_KEYWORDS) {
    const regex = new RegExp(`\\b${keyword}\\b`, 'i');
    if (regex.test(cleaned)) {
      throw Object.assign(new Error(`금지된 키워드가 포함되어 있습니다: ${keyword}`), { status: 400 });
    }
  }

  // Add LIMIT if missing
  if (!/\bLIMIT\b/i.test(cleaned)) {
    cleaned = `${cleaned} LIMIT 100`;
  }

  return cleaned;
}
