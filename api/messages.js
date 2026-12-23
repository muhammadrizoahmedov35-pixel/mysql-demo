import mysql from 'mysql2/promise';

let pool;
export function getPool() {
  if (pool) return pool;
  const {DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME} = process.env;
  const port = Number(DB_PORT);
  if (process.env.LEGACY_DB_NAME && DB_NAME === process.env.LEGACY_DB_NAME) throw new Error("New and legacy databases must differ");
  if (!DB_HOST || !DB_PORT || !DB_USER || !DB_PASSWORD || !DB_NAME ||
      !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Database environment variables are missing or invalid');
  }
  pool = mysql.createPool({
    host: DB_HOST, port, user: DB_USER, password: DB_PASSWORD, database: DB_NAME,
    ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true, verifyIdentity: true },
    charset: 'utf8mb4', timezone: 'Z', dateStrings: true,
    connectionLimit: 3, maxIdle: 2, idleTimeout: 30000,
    waitForConnections: true, queueLimit: 12, connectTimeout: 8000,
    multipleStatements: false, enableKeepAlive: true
  });
  return pool;
}

const GET_SQL = 'SELECT id, name, text, created_at FROM messages ORDER BY id DESC LIMIT ?';
const POST_SQL = 'INSERT INTO messages (name, text, created_at) VALUES (?, ?, UTC_TIMESTAMP())';
const count = s => Array.from(s).length;
const hasControl = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u;

function input(raw) {
  if (typeof raw === 'string' || Buffer.isBuffer(raw)) {
    if (Buffer.byteLength(raw) > 8192) return null;
    try { raw = JSON.parse(raw.toString()); } catch { return null; }
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (typeof raw.name !== 'string' || typeof raw.text !== 'string') return null;
  const name = raw.name.trim(), text = raw.text.trim();
  if (!name || !text || count(name)>60 || count(text)>500 ||
    hasControl.test(name) || hasControl.test(text) || /[\r\n\t]/.test(name)) return null;
  return {name, text};
}
function utcDate(value) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  const normalized = String(value).replace(' ', 'T');
  return /Z$|[+-]\d\d:\d\d$/.test(normalized) ? normalized : normalized+'Z';
}

export function createHandler(poolProvider = getPool) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({error:'Bu usul qo‘llab-quvvatlanmaydi.'});
    }
    try {
      if (req.method === 'GET') {
        const [rows] = await poolProvider().execute(GET_SQL, [50]);
        return res.status(200).json(rows.map(({id,name,text,created_at})=>({
          id,name,text,created_at:utcDate(created_at)
        })));
      }
      const media = String(req.headers?.['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (media !== 'application/json') {
        return res.status(415).json({error:'JSON formatidan foydalaning.'});
      }
      if (Number(req.headers?.['content-length'] || 0)>8192) {
        return res.status(413).json({error:'Xabar hajmi juda katta.'});
      }
      const message = input(req.body);
      if (!message) return res.status(400).json({error:'Ism (1–60 belgi) va xabar (1–500 belgi) to‘g‘ri kiritilishi kerak.'});
      const [result] = await poolProvider().execute(POST_SQL,[message.name,message.text]);
      return res.status(201).json({id:result.insertId});
    } catch (error) {
      // Ulanish manzili, SQL matni yoki parolni mijozga yoki logga chiqarmang.
      console.error('[Oceanus] database operation failed', error?.code || 'DB_ERROR');
      return res.status(503).json({error:'Xizmat vaqtincha ishlamayapti. Birozdan so‘ng urinib ko‘ring.'});
    }
  };
}
export default createHandler();
