import mysql from 'mysql2/promise';
export function legacyConnection(){
  const {DB_HOST,DB_PORT,DB_USER,DB_PASSWORD,DB_NAME,LEGACY_DB_NAME}=process.env;
  if(!DB_HOST||!DB_PORT||!DB_USER||!DB_PASSWORD||!LEGACY_DB_NAME||DB_NAME===LEGACY_DB_NAME||!Number.isInteger(Number(DB_PORT))||Number(DB_PORT)<1||Number(DB_PORT)>65535)throw new Error('Legacy database configuration missing or unsafe');
  return mysql.createConnection({host:DB_HOST,port:Number(DB_PORT),user:DB_USER,password:DB_PASSWORD,database:LEGACY_DB_NAME,ssl:{minVersion:'TLSv1.2',rejectUnauthorized:true,verifyIdentity:true},charset:'utf8mb4',timezone:'Z',dateStrings:true,multipleStatements:false,connectTimeout:8000});
}
export function sameOrigin(req){return typeof req.headers?.host==='string'&&req.headers?.origin===('https://'+req.headers.host)}
