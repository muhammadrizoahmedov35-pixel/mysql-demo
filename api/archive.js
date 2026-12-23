import {legacyConnection} from '../lib/legacy-db.js';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET')return res.status(405).json({error:'Faqat GET'});
 let db;
 try{
 db=await legacyConnection();
 const [rows]=await db.execute('SELECT id, name, created_at FROM notes ORDER BY id DESC LIMIT ?',[50]);
 return res.status(200).json(rows);
 }catch(e){console.error('Archive unavailable',e?.code||'DB_ERROR');return res.status(503).json({error:'Eski mehmonlar arxivi vaqtincha ishlamayapti.'})}
 finally{if(db)await db.end()}
}
