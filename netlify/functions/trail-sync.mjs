import { createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';

// A random capability owns exactly one encrypted trail. Separate from V5 backups.
const reply = (body,status=200) => Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export default async function handler(req,context){
  const token = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.get('authorization')||'')?.[1];
  if(!token) return reply({},401);
  const id=createHash('sha256').update(token).digest('hex');
  const store=getStore({name:context.deploy?.context==='production'?'gj-trail-live':'gj-trail-test',consistency:'strong'});
  try {
    if(req.method==='GET'){
      const row=await store.getWithMetadata(id);
      return row?reply({box:row.data,version:row.etag}):reply({},404);
    }
    if(req.method!=='POST') return reply({},405);
    if(Number(req.headers.get('content-length'))>4200000) return reply({},413);
    const raw=await req.text();
    if(raw.length>4200000) return reply({},413);
    let data;
    try{data=JSON.parse(raw)}catch{return reply({},400)}
    const {box,version}=data||{};
    if(typeof box!=='string'||!/^GJ1\.[a-f0-9]{24}\.[A-Za-z0-9+/=]{24,}$/.test(box)||
      !(version===null||typeof version==='string'&&version.length>0&&version.length<256)) return reply({},400);
    const result=await store.set(id,box,version===null?{onlyIfNew:true}:{onlyIfMatch:version});
    if(!result.modified) return reply({},409);
    const check=await store.getWithMetadata(id);
    if(check?.data!==box||!check.etag) return reply({},409);
    return reply({version:check.etag});
  } catch {return reply({},503)}
}
export const config={rateLimit:{action:'rate_limit',aggregateBy:'ip',windowSize:60,windowLimit:30}};
