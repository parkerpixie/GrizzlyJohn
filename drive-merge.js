// Only application records cross devices. Never include keys, consent, setup or OAuth state.
(() => {
 'use strict';
 const allowed=/^(?:laneCheckIns|checkIns|places|questCount|listeningLog|campfireLibrary|listenShelf|parkBadges|trailNotes|trailDraft-(?:journal|toolbox)|trailPack|v2:(?:checkInsFullHistory|gratitudeEntries|goldStarDefinitions|goldStarDays|dailyBadgeAwards|feelingCheckIns|reflectionCardPulls|campfireItems|sideQuestEvents|personalLists|guidedSkillSessions)|v3:health:(?:vitals|weightEntries|activityEntries|medicationDays|mealDays|sleepEntries|notes|bodyFeels))$/;
 const prefix='grizzlyjohn:', star='v2:goldStarDays', json=JSON.stringify;
 const valid=k=>typeof k==='string'&&allowed.test(k);
 const read=()=>{
   const raw={};
   for(const k of Object.keys(localStorage).sort()){
     if(k.startsWith(prefix)&&valid(k.slice(prefix.length))) raw[k.slice(prefix.length)]=localStorage.getItem(k);
   }
   return raw;
 };
 const id=(k,i)=>json([k,String(i)]);
 function unpack(raw){
   const out={};
   for(const [k,s] of Object.entries(raw)){
     if(!valid(k))throw Error('invalid');
     const value=JSON.parse(s);
     if(k===star){
       for(const day of value)for(const item of day.completedStarIds)out[id(k,json([day.date,item]))]=true;
     }else if(k==='trailPack'){
       for(const i in value)if(value[i])out[id(k,i)]=true;
     }else if(Array.isArray(value)){
       for(const item of value){
         const tag=/:(mealDays|medicationDays|sleepEntries|dailyBadgeAwards|reflectionCardPulls)$/.test(k)?item.date:item?.id??item?.timestamp??item?.date??json(item);
         let uid=id(k,tag),i=0;
         while(Object.hasOwn(out,uid))uid=id(k,tag+'#'+(++i));
         out[uid]=item;
       }
     }else if(value!=null)out[id(k,'')]=value;
   }
   return out;
 }
 const empty=()=>({format:1,clock:{},rows:{}});
 const union=(a,b)=>{const m={...a};for(const [k,v] of Object.entries(b))m[k]=Math.max(m[k]||0,v);return m};
 const covers=(a,b)=>Object.entries(b).every(([k,n])=>(a[k]||0)>=n);
 function changed(doc,raw,device){
   const current=unpack(raw),changes={};
   for(const uid of new Set([...Object.keys(current),...Object.keys(doc.rows)])){
     const next=current[uid]??null;
     if(json(next)!==json(doc.rows[uid]?.v??null))changes[uid]=next;
   }
   if(!Object.keys(changes).length)return doc;
   const clock={...doc.clock,[device]:(doc.clock[device]||0)+1};
   const rows={...doc.rows};
   for(const [uid,v] of Object.entries(changes))rows[uid]={v,c:clock};
   return {format:1,clock,rows};
 }
 function verify(doc){
   const clock=c=>c&&typeof c==='object'&&Object.entries(c).every(([d,n])=>/^[a-f0-9]{24}$/.test(d)&&Number.isSafeInteger(n)&&n>0);
   if(doc?.format!==1||!clock(doc.clock)||!doc.rows)throw Error('invalid');
   for(const [uid,r] of Object.entries(doc.rows)){
     const parts=JSON.parse(uid);
     if(!Array.isArray(parts)||parts.length!==2||!valid(parts[0])||typeof parts[1]!=='string'||!clock(r.c)||!covers(doc.clock,r.c)||!Object.hasOwn(r,'v'))throw Error('invalid');
   }
   return doc;
 }
 // Compare each entry's causal history. Simultaneous edits to the same entry need a decision.
 function merge(left,right){
   const rows={...left.rows},conflicts=[];
   for(const [k,b] of Object.entries(verify(right).rows)){
     const a=rows[k];
     if(!a||covers(b.c,a.c))rows[k]=b;
     else if(!covers(a.c,b.c)){
       if(json(a.v)===json(b.v)) rows[k]={v:a.v,c:union(a.c,b.c)};
       else conflicts.push({k,a:a.v,b:b.v});
     }
   }
   return {doc:{format:1,clock:union(left.clock,right.clock),rows},conflicts};
 }
 function pack(doc,raw){
   const result={...raw},byKey=new Map(),prior=unpack(raw);
   for(const [uid,r] of Object.entries(doc.rows)){
     if(json(prior[uid]??null)===json(r.v))continue;
     const [k]=JSON.parse(uid);
     if(!byKey.has(k))byKey.set(k,[]);
   }
   for(const [uid,r] of Object.entries(doc.rows)){
     const [k,i]=JSON.parse(uid);
     if(r.v!==null&&byKey.has(k))byKey.get(k).push([i,r.v]);
   }
   for(const [k,items] of byKey){
     if(k===star){
       const days=JSON.parse(raw[k]||'[]').map(x=>({...x,activeStarIds:x.activeStarIds||[],completedStarIds:[]}));
       for(const [tag] of items){
         const [date,ref]=JSON.parse(tag);
         let day=days.find(d=>d.date===date);
         if(!day){day={date,activeStarIds:[],completedStarIds:[],updatedAt:new Date().toISOString()};days.unshift(day)}
         day.completedStarIds.push(ref);
         if(!day.activeStarIds.includes(ref))day.activeStarIds.push(ref);
       }
       result[k]=json(days);
     }else if(k==='trailPack')result[k]=json(Object.fromEntries(items));
     else if(items.some(([tag])=>tag===''))result[k]=json(items[0][1]);
     else if(items.length){
       const when=v=>String(v?.timestamp||v?.addedAt||v?.createdAt||v?.date||'');
       result[k]=json(items.map(x=>x[1]).sort((a,b)=>when(b).localeCompare(when(a))));
     }else delete result[k];
   }
   const check=unpack(result);
   for(const [uid,r] of Object.entries(doc.rows))if(json(r.v)!==json(check[uid]??null))throw Error('invalid');
   return result;
 }
 function commit(raw,next,ledgerKey,encrypted){
   if(json(read())!==json(raw))throw Error('retry');
   const keys=[...new Set([...Object.keys(raw),...Object.keys(next)])].filter(k=>raw[k]!==next[k]);
   const write=(src)=>{for(const k of keys)if(src[k]===undefined)localStorage.removeItem(prefix+k);else localStorage.setItem(prefix+k,src[k])};
   try{write(next);localStorage.setItem(ledgerKey,encrypted)}
   catch(e){write(raw);throw e}
   if(keys.length)window.dispatchEvent(new CustomEvent('gj-drive-applied',{detail:keys}));
 }
 window.GJMerge={read,unpack,empty,changed,verify,merge,pack,commit};
})();
