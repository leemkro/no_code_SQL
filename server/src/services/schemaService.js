import { getConnection } from './dbService.js';
import { DB_TYPES } from '../config/db.js';

export async function getSchema(connectionId) {
  const conn = getConnection(connectionId);

  if (conn.type === DB_TYPES.SQLITE) {
    return getSQLiteSchema(conn);
  }
  if (conn.type === DB_TYPES.MYSQL) {
    return getMySQLSchema(conn);
  }
  if (conn.type === DB_TYPES.POSTGRESQL) {
    return getPostgresSchema(conn);
  }

  throw Object.assign(new Error(`지원하지 않는 DB 타입입니다: ${conn.type}`), { status: 400 });
}

function getSQLiteSchema(conn) {
  const tables = conn.client
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
    .all();

  const schema = [];
  for (const table of tables) {
    const columns = conn.client.prepare(`PRAGMA table_info('${table.name}')`).all();
    schema.push({
      table: table.name,
      columns: columns.map(c => ({
        name: c.name,
        type: c.type,
        nullable: c.notnull === 0,
        primaryKey: c.pk === 1,
      })),
    });
  }

  return { tables: schema, formatted: formatSchema(schema) };
}

async function getMySQLSchema(conn) {
  const mysql = await import('mysql2/promise');
  const { host, port, database, user, password } = conn.config;
  const connection = await mysql.createConnection({ host, port: port || 3306, database, user, password });

  try {
    const [tables] = await connection.query(
      'SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?',
      [database]
    );

    const schema = [];
    for (const t of tables) {
      const [columns] = await connection.query(
        'SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_KEY FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?',
        [database, t.TABLE_NAME]
      );
      schema.push({
        table: t.TABLE_NAME,
        columns: columns.map(c => ({
          name: c.COLUMN_NAME,
          type: c.DATA_TYPE,
          nullable: c.IS_NULLABLE === 'YES',
          primaryKey: c.COLUMN_KEY === 'PRI',
        })),
      });
    }

    return { tables: schema, formatted: formatSchema(schema) };
  } finally {
    await connection.end();
  }
}

async function getPostgresSchema(conn) {
  const pg = await import('pg');
  const { host, port, database, user, password } = conn.config;
  const client = new pg.default.Client({ host, port: port || 5432, database, user, password });
  await client.connect();

  try {
    const tablesResult = await client.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"
    );

    const schema = [];
    for (const t of tablesResult.rows) {
      const colsResult = await client.query(
        'SELECT column_name, data_type, is_nullable, ' +
        '(SELECT COUNT(*) FROM information_schema.key_column_usage k ' +
        'JOIN information_schema.table_constraints tc ON k.constraint_name = tc.constraint_name ' +
        "WHERE tc.constraint_type = 'PRIMARY KEY' AND k.table_name = c.table_name AND k.column_name = c.column_name) as is_pk " +
        'FROM information_schema.columns c WHERE table_schema = $1 AND table_name = $2',
        ['public', t.table_name]
      );
      schema.push({
        table: t.table_name,
        columns: colsResult.rows.map(c => ({
          name: c.column_name,
          type: c.data_type,
          nullable: c.is_nullable === 'YES',
          primaryKey: parseInt(c.is_pk) > 0,
        })),
      });
    }

    return { tables: schema, formatted: formatSchema(schema) };
  } finally {
    await client.end();
  }
}

function formatSchema(schema) {
  let text = '';
  for (const table of schema) {
    text += `Table: ${table.table}\n`;
    text += 'Columns:\n';
    for (const col of table.columns) {
      const pk = col.primaryKey ? ' [PRIMARY KEY]' : '';
      const nullable = col.nullable ? ' (nullable)' : ' (not null)';
      text += `  - ${col.name}: ${col.type}${pk}${nullable}\n`;
    }
    text += '\n';
  }
  return text;
}
