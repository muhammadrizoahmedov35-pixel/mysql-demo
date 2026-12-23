import mysql from 'mysql2/promise';
import {createHash} from 'node:crypto';
let pool;
export function getPool() {
  if (pool) return pool;
  const {DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME} = process.env;
  const port = Number(DB_PORT);
  if (process.env.LEGACY_DB_NAME && DB_NAME === process.env.LEGACY_DB_NAME) throw new Error("New and legacy databases must differ");
  if (!DB_HOST || !DB_PORT || !DB_USER || !DB_PASSWORD || !DB_NAME || !Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Database environment variables are missing or invalid');
  pool = mysql.createPool({host: DB_HOST, port, user: DB_USER, password: DB_PASSWORD, database: DB_NAME,
    ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true, verifyIdentity: true },
    charset: 'utf8mb4', timezone: 'Z', dateStrings: true,
    connectionLimit: 3, maxIdle: 2, idleTimeout: 30000, waitForConnections: true, queueLimit: 12, connectTimeout: 8000, multipleStatements: false, enableKeepAlive: true});
  return pool;
}
const GET_SQL='SELECT id, name, text, created_at FROM messages ORDER BY id DESC LIMIT 100';
const POST_SQL='INSERT INTO messages (name, text, created_at) VALUES (?, ?, UTC_TIMESTAMP())';
const count=s=>Array.from(s).length;
const hasControl=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u;
const tokens=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
// Only a random browser identifier is used; no IP, device fingerprint or username.
const visitTables=new WeakMap();
export function ensureVisitTable(db){
  if(!visitTables.has(db)){
    const query=db.execute('CREATE TABLE IF NOT EXISTS oceanus_visit_days (visit_day DATE NOT NULL, visitor_hash CHAR(64) CHARACTER SET ascii NOT NULL, PRIMARY KEY (visit_day,visitor_hash), KEY visitor_lookup (visitor_hash))',[]).catch(e=>{visitTables.delete(db);throw e});
    visitTables.set(db,query);
  }
  return visitTables.get(db);
}
export async function recordVisit(db,token){
  if(typeof token!=='string'||!tokens.test(token))return;
  await ensureVisitTable(db);
  const digest=createHash('sha256').update(token.toLowerCase()).digest('hex');
  await db.execute('INSERT IGNORE INTO oceanus_visit_days (visit_day,visitor_hash) VALUES (DATE(UTC_TIMESTAMP() + INTERVAL 5 HOUR),?)',[digest]);
}
function input(raw){
  if(typeof raw==='string'||Buffer.isBuffer(raw)){if(Buffer.byteLength(raw)>8192)return null;try{raw=JSON.parse(raw.toString())}catch{return null}}
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||typeof raw.name!=='string'||typeof raw.text!=='string')return null;
  const name=raw.name.trim(),text=raw.text.trim();
  if(!name||!text||count(name)>60||count(text)>500||hasControl.test(name)||hasControl.test(text)||/[\r\n\t]/.test(name))return null;
  return {name,text};
}
function utcDate(value){if(value===null||value===undefined)return null;if(value instanceof Date)return value.toISOString();const normalized=String(value).replace(' ','T');return /Z$|[+-]\d\d:\d\d$/.test(normalized)?normalized:normalized+'Z'}
export function createHandler(poolProvider=getPool){
 return async function handler(req,res){
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='GET'&&req.method!=='POST'){res.setHeader('Allow','GET, POST');return res.status(405).json({error:'Bu usul qo‘llab-quvvatlanmaydi.'})}
  try{
   if(req.method==='GET'){
    const db=poolProvider(), archive=req.headers?.['x-oceanus-archive-before'];
    if(archive!==undefined){
      if(typeof archive!=='string'||(archive!=='start'&&!/^[1-9]\d{0,18}$/.test(archive)))return res.status(400).json({error:'Arxiv sahifasi noto‘g‘ri.'});
      // The newest 100 rows remain in the sea. Older rows are only filtered, not moved or deleted.
      const [boundary]=await db.execute('SELECT id FROM messages ORDER BY id DESC LIMIT 1 OFFSET 99',[]);
      if(!boundary.length)return res.status(200).json({messages:[],next:null});
      const cutoff=String(boundary[0].id);
      const [old]=archive==='start'
       ?await db.execute('SELECT id, name, text, created_at FROM messages WHERE id < ? ORDER BY id DESC LIMIT 26',[cutoff])
       :await db.execute('SELECT id, name, text, created_at FROM messages WHERE id < ? AND id < ? ORDER BY id DESC LIMIT 26',[cutoff,archive]);
      const page=old.slice(0,25).map(({id,name,text,created_at})=>({id,name,text,created_at:utcDate(created_at)}));
      return res.status(200).json({messages:page,next:old.length>25?String(page[page.length-1].id):null});
    }
    const [rows]=await db.execute(GET_SQL,[]);
    const v=req.headers?.['x-oceanus-visitor'];
    if(typeof v==='string'&&tokens.test(v)){try{await recordVisit(db,v)}catch(e){console.error('[Oceanus] visit counter',e?.code||'DB_ERROR')}}
    return res.status(200).json(rows.map(({id,name,text,created_at})=>({id,name,text,created_at:utcDate(created_at)})));
   }
   const media=String(req.headers?.['content-type']||'').split(';')[0].trim().toLowerCase();
   if(media!=='application/json')return res.status(415).json({error:'JSON formatidan foydalaning.'});
   if(Number(req.headers?.['content-length']||0)>8192)return res.status(413).json({error:'Xabar hajmi juda katta.'});
   const message=input(req.body);if(!message)return res.status(400).json({error:'Ism (1–60 belgi) va xabar (1–500 belgi) to‘g‘ri kiritilishi kerak.'});
   const [result]=await poolProvider().execute(POST_SQL,[message.name,message.text]);return res.status(201).json({id:result.insertId});
  }catch(error){console.error('[Oceanus] database operation failed',error?.code||'DB_ERROR');return res.status(503).json({error:'Xizmat vaqtincha ishlamayapti. Birozdan so‘ng urinib ko‘ring.'})}
 };
}
export default createHandler();
