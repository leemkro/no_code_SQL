import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import { DB_TYPES, QUERY_TIMEOUT } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const connections = new Map();

export function getConnections() {
  const list = [];
  for (const [id, conn] of connections) {
    list.push({ id, name: conn.name, type: conn.type, connected: true });
  }
  return list;
}

export function getConnection(id) {
  const conn = connections.get(id);
  if (!conn) {
    throw Object.assign(new Error('연결을 찾을 수 없습니다.'), { status: 404 });
  }
  return conn;
}

export function connectDB(config) {
  const { id, name, type } = config;

  if (connections.has(id)) {
    return connections.get(id);
  }

  let client;

  if (type === DB_TYPES.SQLITE) {
    const dbPath = config.database || path.join(__dirname, '..', '..', 'demo.db');
    client = new Database(dbPath);
    client.pragma('journal_mode = WAL');
  }
  // MySQL and PostgreSQL connections are created on-demand during executeQuery

  const conn = { id, name, type, config, client };
  connections.set(id, conn);
  return conn;
}

export function disconnectDB(id) {
  const conn = connections.get(id);
  if (!conn) {
    throw Object.assign(new Error('연결을 찾을 수 없습니다.'), { status: 404 });
  }
  if (conn.client && conn.type === DB_TYPES.SQLITE) {
    conn.client.close();
  }
  connections.delete(id);
}

export async function executeQuery(connectionId, sql) {
  const conn = getConnection(connectionId);

  if (conn.type === DB_TYPES.SQLITE) {
    return executeSQLiteQuery(conn, sql);
  }
  if (conn.type === DB_TYPES.MYSQL) {
    return executeMySQLQuery(conn, sql);
  }
  if (conn.type === DB_TYPES.POSTGRESQL) {
    return executePostgresQuery(conn, sql);
  }

  throw Object.assign(new Error(`지원하지 않는 DB 타입입니다: ${conn.type}`), { status: 400 });
}

function executeSQLiteQuery(conn, sql) {
  const stmt = conn.client.prepare(sql);
  const rows = stmt.all();
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
  return { rows, columns, rowCount: rows.length };
}

async function executeMySQLQuery(conn, sql) {
  const mysql = await import('mysql2/promise');
  const { host, port, database, user, password } = conn.config;
  const connection = await mysql.createConnection({
    host, port: port || 3306, database, user, password,
    connectTimeout: QUERY_TIMEOUT,
  });
  try {
    const [rows, fields] = await connection.query({ sql, timeout: QUERY_TIMEOUT });
    const columns = fields.map(f => f.name);
    return { rows, columns, rowCount: rows.length };
  } finally {
    await connection.end();
  }
}

async function executePostgresQuery(conn, sql) {
  const pg = await import('pg');
  const { host, port, database, user, password } = conn.config;
  const client = new pg.default.Client({
    host, port: port || 5432, database, user, password,
    statement_timeout: QUERY_TIMEOUT,
  });
  await client.connect();
  try {
    const result = await client.query(sql);
    const columns = result.fields.map(f => f.name);
    return { rows: result.rows, columns, rowCount: result.rowCount };
  } finally {
    await client.end();
  }
}

export function initDemoDB() {
  const dbPath = path.join(__dirname, '..', '..', 'demo.db');
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS factories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      location TEXT NOT NULL,
      capacity INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price INTEGER NOT NULL,
      stock INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      sale_date TEXT NOT NULL,
      factory TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS defects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      factory_id INTEGER NOT NULL,
      defect_type TEXT NOT NULL,
      count INTEGER NOT NULL,
      detected_at TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id),
      FOREIGN KEY (factory_id) REFERENCES factories(id)
    );
  `);

  // Check if data already exists
  const count = db.prepare('SELECT COUNT(*) as cnt FROM factories').get();
  if (count.cnt > 0) {
    db.close();
    return dbPath;
  }

  // Insert factories
  const insertFactory = db.prepare('INSERT INTO factories (name, location, capacity) VALUES (?, ?, ?)');
  const factoriesData = [
    ['서울공장', '서울특별시 금천구', 5000],
    ['부산공장', '부산광역시 사하구', 8000],
    ['대구공장', '대구광역시 달서구', 6000],
  ];
  for (const f of factoriesData) insertFactory.run(...f);

  // Insert products
  const insertProduct = db.prepare('INSERT INTO products (name, category, price, stock, created_at) VALUES (?, ?, ?, ?, ?)');
  const productsData = [
    ['M10 볼트', '체결부품', 500, 15000, '2024-01-05'],
    ['M10 너트', '체결부품', 300, 20000, '2024-01-05'],
    ['평와셔 10mm', '체결부품', 100, 30000, '2024-01-10'],
    ['스프링와셔 10mm', '체결부품', 150, 25000, '2024-01-10'],
    ['볼베어링 6200', '베어링', 3500, 5000, '2024-01-15'],
    ['볼베어링 6201', '베어링', 3800, 4500, '2024-01-15'],
    ['테이퍼 베어링', '베어링', 12000, 2000, '2024-02-01'],
    ['스퍼기어 M2', '기어', 8000, 3000, '2024-02-01'],
    ['헬리컬기어 M3', '기어', 15000, 1500, '2024-02-10'],
    ['웜기어 세트', '기어', 25000, 800, '2024-02-15'],
    ['육각볼트 M8', '체결부품', 450, 18000, '2024-03-01'],
    ['플랜지너트 M8', '체결부품', 350, 16000, '2024-03-01'],
    ['리니어 베어링', '베어링', 9500, 2500, '2024-03-10'],
    ['베벨기어 M2', '기어', 11000, 2200, '2024-03-15'],
    ['스텐볼트 M12', '체결부품', 800, 10000, '2024-04-01'],
  ];
  for (const p of productsData) insertProduct.run(...p);

  // Insert sales (50 records across 2024)
  const insertSale = db.prepare('INSERT INTO sales (product_id, quantity, amount, sale_date, factory) VALUES (?, ?, ?, ?, ?)');
  const factoryNames = ['서울공장', '부산공장', '대구공장'];
  const salesData = [
    [1, 500, 250000, '2024-01-15', '서울공장'], [2, 800, 240000, '2024-01-18', '서울공장'],
    [3, 1200, 120000, '2024-01-20', '부산공장'], [5, 200, 700000, '2024-01-25', '대구공장'],
    [8, 100, 800000, '2024-02-01', '서울공장'], [1, 600, 300000, '2024-02-05', '부산공장'],
    [4, 900, 135000, '2024-02-10', '대구공장'], [9, 50, 750000, '2024-02-15', '서울공장'],
    [6, 300, 1140000, '2024-02-20', '부산공장'], [10, 30, 750000, '2024-02-28', '대구공장'],
    [2, 1000, 300000, '2024-03-05', '서울공장'], [7, 80, 960000, '2024-03-10', '부산공장'],
    [11, 700, 315000, '2024-03-15', '대구공장'], [3, 1500, 150000, '2024-03-20', '서울공장'],
    [5, 250, 875000, '2024-03-25', '부산공장'], [12, 600, 210000, '2024-04-01', '대구공장'],
    [1, 800, 400000, '2024-04-05', '서울공장'], [14, 150, 1650000, '2024-04-10', '부산공장'],
    [8, 120, 960000, '2024-04-15', '대구공장'], [13, 100, 950000, '2024-04-20', '서울공장'],
    [2, 1200, 360000, '2024-05-01', '부산공장'], [15, 300, 240000, '2024-05-05', '대구공장'],
    [6, 400, 1520000, '2024-05-10', '서울공장'], [9, 60, 900000, '2024-05-15', '부산공장'],
    [4, 1100, 165000, '2024-05-20', '대구공장'], [1, 700, 350000, '2024-06-01', '서울공장'],
    [10, 40, 1000000, '2024-06-05', '부산공장'], [3, 2000, 200000, '2024-06-10', '대구공장'],
    [7, 90, 1080000, '2024-06-15', '서울공장'], [11, 800, 360000, '2024-06-20', '부산공장'],
    [5, 180, 630000, '2024-07-01', '대구공장'], [12, 500, 175000, '2024-07-05', '서울공장'],
    [8, 150, 1200000, '2024-07-10', '부산공장'], [2, 900, 270000, '2024-07-15', '대구공장'],
    [14, 200, 2200000, '2024-07-20', '서울공장'], [13, 120, 1140000, '2024-08-01', '부산공장'],
    [1, 550, 275000, '2024-08-05', '대구공장'], [9, 70, 1050000, '2024-08-10', '서울공장'],
    [6, 350, 1330000, '2024-08-15', '부산공장'], [15, 250, 200000, '2024-08-20', '대구공장'],
    [3, 1800, 180000, '2024-09-01', '서울공장'], [10, 35, 875000, '2024-09-05', '부산공장'],
    [4, 1000, 150000, '2024-09-10', '대구공장'], [7, 100, 1200000, '2024-09-15', '서울공장'],
    [11, 650, 292500, '2024-10-01', '부산공장'], [5, 220, 770000, '2024-10-10', '대구공장'],
    [8, 130, 1040000, '2024-11-01', '서울공장'], [2, 1100, 330000, '2024-11-15', '부산공장'],
    [14, 180, 1980000, '2024-12-01', '대구공장'], [1, 900, 450000, '2024-12-15', '서울공장'],
  ];
  for (const s of salesData) insertSale.run(...s);

  // Insert defects (40 records across 2024)
  const insertDefect = db.prepare('INSERT INTO defects (product_id, factory_id, defect_type, count, detected_at) VALUES (?, ?, ?, ?, ?)');
  const defectTypes = ['치수불량', '표면결함', '경도불량', '균열', '도금불량'];
  const defectsData = [
    [1, 1, '치수불량', 12, '2024-01-10'], [2, 1, '표면결함', 8, '2024-01-15'],
    [5, 2, '경도불량', 5, '2024-01-20'], [3, 3, '도금불량', 15, '2024-01-25'],
    [8, 1, '균열', 3, '2024-02-05'], [1, 2, '표면결함', 10, '2024-02-10'],
    [6, 3, '치수불량', 7, '2024-02-15'], [9, 1, '경도불량', 4, '2024-02-20'],
    [4, 2, '도금불량', 20, '2024-03-01'], [2, 3, '치수불량', 9, '2024-03-05'],
    [7, 1, '균열', 2, '2024-03-10'], [10, 2, '표면결함', 6, '2024-03-15'],
    [11, 3, '치수불량', 11, '2024-03-20'], [5, 1, '경도불량', 8, '2024-04-01'],
    [1, 3, '도금불량', 14, '2024-04-10'], [12, 2, '표면결함', 5, '2024-04-15'],
    [3, 1, '균열', 3, '2024-04-20'], [8, 3, '치수불량', 9, '2024-05-01'],
    [14, 1, '경도불량', 6, '2024-05-10'], [6, 2, '도금불량', 12, '2024-05-15'],
    [13, 3, '표면결함', 4, '2024-05-20'], [2, 1, '치수불량', 7, '2024-06-01'],
    [9, 2, '균열', 2, '2024-06-10'], [15, 3, '경도불량', 10, '2024-06-15'],
    [1, 2, '치수불량', 13, '2024-07-01'], [5, 3, '표면결함', 6, '2024-07-10'],
    [7, 1, '도금불량', 8, '2024-07-15'], [10, 2, '균열', 3, '2024-07-20'],
    [4, 3, '치수불량', 16, '2024-08-01'], [11, 1, '경도불량', 5, '2024-08-10'],
    [8, 2, '표면결함', 7, '2024-08-15'], [3, 3, '균열', 4, '2024-09-01'],
    [14, 1, '치수불량', 9, '2024-09-10'], [6, 2, '도금불량', 11, '2024-09-15'],
    [2, 3, '경도불량', 6, '2024-10-01'], [12, 1, '표면결함', 8, '2024-10-10'],
    [1, 3, '균열', 2, '2024-11-01'], [9, 2, '치수불량', 10, '2024-11-10'],
    [5, 1, '도금불량', 7, '2024-12-01'], [13, 3, '경도불량', 5, '2024-12-10'],
  ];
  for (const d of defectsData) insertDefect.run(...d);

  db.close();
  return dbPath;
}
