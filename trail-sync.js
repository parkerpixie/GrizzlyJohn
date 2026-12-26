// Manual, opt-in, single-writer handoff. No sync key in backups, logs or URLs.
document.addEventListener('DOMContentLoaded',()=>{
 const $=id=>document.getElementById(id);
 const store=localStorage, stateKey='gj-link-v1', prefix='grizzlyjohn:';
 const allowed=/^(?:laneCheckIns|checkIns|places|questCount|listeningLog|campfireLibrary|listenShelf|parkBadges|trailNotes|trailDraft-(?:journal|toolbox)|trailPack|v2:(?:checkInsFullHistory|gratitudeEntries|goldStarDefinitions|goldStarDays|dailyBadgeAwards|feelingCheckIns|reflectionCardPulls|campfireItems|sideQuestEvents|personalLists|guidedSkillSessions)|v3:health:(?:vitals|weightEntries|activityEntries|medicationDays|mealDays|sleepEntries|notes|bodyFeels))$/;
 const snapshot=()=>Object.fromEntries(Object.keys(store).filter(k=>k.startsWith(prefix)&&allowed.test(k.slice(prefix.length))).sort().map(k=>[k,store[k]]));
 function normalize(data){
   const out={};
   for(const k of Object.keys(data).sort()){
     const value=JSON.parse(data[k]);
     if(k.endsWith(':goldStarDays')){
       const days=value.filter(d=>d.completedStarIds.length).map(d=>[d.date,d.completedStarIds.slice().sort()]).sort();
       if(days.length)out[k]=days;
     }else if(!['[]','{}','null'].includes(data[k]))out[k]=value;
   }
   return JSON.stringify(out);
 }
 const bytes=new TextEncoder(),hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');
 const bin=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
 const hash=async s=>hex(await crypto.subtle.digest('SHA-256',bytes.encode(s)));
 const random=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
 const state=()=>JSON.parse(store.getItem(stateKey)||'{}');
 const save=obj=>store.setItem(stateKey,JSON.stringify(obj));
 const secret=async code=>crypto.subtle.importKey('raw',bin(await hash('trail-key:'+code)),'AES-GCM',false,['encrypt','decrypt']);
 async function seal(code,data){
   const iv=random(12),plain=bytes.encode(JSON.stringify({data,at:new Date().toISOString()}));
   const buffer=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:bin(iv)},await secret(code),plain));
   let str='';for(let i=0;i<buffer.length;i+=8192)str+=String.fromCharCode(...buffer.subarray(i,i+8192));
   return 'GJ1.'+iv+'.'+btoa(str);
 }
 async function openBox(code,box){
   const [tag,iv,payload]=box.split('.');
   if(tag!=='GJ1'||iv.length!==24)throw Error('Choose a GrizzlyJohn .gj file.');
   const buf=await crypto.subtle.decrypt({name:'AES-GCM',iv:bin(iv)},await secret(code),Uint8Array.from(atob(payload),x=>x.charCodeAt(0)));
   const result=JSON.parse(new TextDecoder().decode(buf));
   for(const [k,v] of Object.entries(result.data)){
     if(!k.startsWith(prefix)||!allowed.test(k.slice(prefix.length))||typeof v!=='string')throw Error('Unexpected data. Nothing imported.');
     JSON.parse(v);
   }
   normalize(result.data);
   return result;
 }
 async function api(code,body){
   const r=await fetch('/.netlify/functions/trail-sync',{method:body?'POST':'GET',cache:'no-store',redirect:'error',
     headers:{Authorization:'Bearer '+await hash('trail-access:'+code),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
   if(r.status===409)throw Error('Another device changed the trail. Check again before editing.');
   if(r.status===404)throw Error('No linked trail found. Check the code and web address.');
   if(!r.ok)throw Error(r.status===413?'The trail is too large. Save an encrypted file.':'Sync unavailable. Check your connection and try again.');
   const data=await r.json();
   if(!data.version)throw Error('No verified response. Try again.');
   return data;
 }
 const html='<section class="screen trailScreen" data-screen id="sync"><p class="eyebrow">TRAILHEAD &nbsp; / &nbsp; DEVICES</p><h1>Sync &amp; backup</h1><div id="syncStatus" role="status"></div><div class="trailPair"><article class="card"><h2 id="linkTitle">Start on your phone</h2><p id="linkHint"></p><div id="newLink"><p>Send an encrypted copy of your saved entries, including health, recovery and journal drafts, to GrizzlyJohn’s Netlify storage. Your private code stays on devices you link.</p><button id="startTrail" class="trailBtn primaryTrail">Start from this device</button></div><div id="linked"><button class="trailBtn primaryTrail" id="checkTrail">Sync now</button><button class="trailBtn" id="showTrail">Show private code</button><div id="trailCode"></div><p>Keep the code private. Anyone with it can read and change this trail. Write it down away from this device.</p><button class="trailBtn" id="unlinkTrail">Unlink this device</button></div><div id="joinLink"><h2>Joining on your laptop?</h2><label>Private trail code<input id="joinCode" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="8 groups of 4 characters"></label><button class="trailBtn" id="joinTrail">Check phone copy</button></div><button class="trailBtn primaryTrail" hidden id="applyTrail">Use this copy</button> <button class="trailBtn" hidden id="cancelTrail">Cancel</button></article><div><article class="card"><h2>One device at a time</h2><p>1. Finish saving. Tap <b>Sync now</b> on the device you just used.</p><p>2. Open the other device. Tap <b>Sync now</b> before editing. Review the date and choose <b>Use this copy</b> if asked.</p><p>3. Return to Today and compare your stars. Finish an active sleep log before switching devices.</p></article><article class="card"><h2>OneDrive • optional file</h2><p>Save an encrypted .gj file to your own OneDrive folder. Keep the private code separately. This file is a snapshot.</p><button class="trailBtn" id="saveTrail">Save encrypted file</button><button class="trailBtn" id="readTrail">Check a file</button><input type="file" hidden id="trailFile" accept=".gj"><p>On a fresh device enter the file’s private code above first.</p><button class="trailBtn" id="oldBackup">Original backup settings</button></article></div></div></section>';
 document.querySelector('main').insertAdjacentHTML('beforeend',html);
 const status=text=>{$('syncStatus').textContent=text;$('syncStatus').scrollIntoView({block:'center'})};
 let pending=null,busy=false;
 const stamp=at=>new Date(at).toLocaleString();
 function reset(){
   pending=null;
   const s=state();
   $('linked').hidden=!s.code;$('joinLink').hidden=$('newLink').hidden=!!s.code;
   $('linkTitle').textContent=s.code?'Your linked trail':'Start on your phone';
   $('linkHint').textContent=s.code?'Last successful sync · '+stamp(s.at):'Use the device with your history first.';
   $('trailCode').textContent='';$('showTrail').textContent='Show private code';
   $('applyTrail').hidden=$('cancelTrail').hidden=true;
   $('syncStatus').textContent='';
 }
 const reveal=()=>{
   const hide=!!$('trailCode').textContent;
   $('trailCode').textContent=hide?'':state().code.match(/.{4}/g).join(' ');
   $('showTrail').textContent=hide?'Show private code':'Hide private code';
 };
 const checkCode=()=>{
   const code=state().code||$('joinCode').value.replace(/[\s-]/g,'').toLowerCase();
   if(!/^[a-f0-9]{32}$/.test(code))throw Error('Check all eight groups. Use digits 0–9 and letters a–f.');
   return code;
 };
 const link=(code,base,version)=>{save({code,base,version,at:new Date().toISOString()});$('joinCode').value='';reset()};
 function guard(){
   if(store.getItem(prefix+'v5:sleep:manualDraft'))throw Error('Finish your active sleep entry before syncing.');
 }
 async function sync(mode,file){
   guard();
   const s=state(),before=normalize(snapshot()),local=await hash(before);
   const code=mode==='start'?random(16):checkCode();
   if(mode==='start'){
     if(s.code||!confirm('Create a private trail with this device’s saved entries, including health data and journal drafts?'))return;
     const data=snapshot(),base=await hash(normalize(data)),box=await seal(code,data);
     const r=await api(code,{box,version:null});
     link(code,base,r.version);reveal();status('Phone or first device ready. Write down all eight groups below.');return;
   }
   const r=file?{box:file}:await api(code);
   const cloud=await openBox(code,r.box),remote=await hash(normalize(cloud.data));
   if(normalize(snapshot())!==before||state().code!==s.code)throw Error('This device changed. Check again.');
   if(!file&&remote===local){
     link(code,local,r.version);status('Up to date. Both copies match.');return;
   }
   if(!file&&s.code&&s.base===remote){
     if(before==='{}')throw Error('This device looks empty. Nothing was sent. Check your history first.');
     const data=snapshot(),base=await hash(normalize(data));
     const result=await api(code,{box:await seal(code,data),version:r.version});
     link(code,base,result.version);status('Sent and verified. Now tap Sync now on the other device.');return;
   }
   if(!file&&((s.code&&local!==s.base)||(!s.code&&before!=='{}')))throw Error('This device has separate entries. Nothing was replaced. Keep both devices as they are and ask Jen before continuing.');
   if(file&&before!=='{}'&&remote!==local)throw Error('Restore files only into an empty profile. This device has entries. Nothing replaced.');
   pending={cloud,code,version:r.version,before,file:!!file,previous:store.getItem(stateKey)};
   $('applyTrail').hidden=$('cancelTrail').hidden=false;
   status('Copy from '+stamp(cloud.at)+' • '+JSON.parse(cloud.data[prefix+'trailNotes']||'[]').length+' journal / RAIN entries.\nChoose Use this copy to replace linked records here and reload. Cancel to leave them alone.');
 }
 function apply(){
   guard();
   const p=pending;
   if(!p||normalize(snapshot())!==p.before||store.getItem(stateKey)!==p.previous)throw Error('Data changed. Check again.');
   const previous=snapshot();
   const install=data=>{
     for(const k of Object.keys(snapshot()))if(!Object.hasOwn(data,k))store.removeItem(k);
     for(const [k,v] of Object.entries(data))store.setItem(k,v);
   };
   return hash(normalize(p.cloud.data)).then(base=>{
     if(normalize(snapshot())!==p.before||store.getItem(stateKey)!==p.previous)throw Error('Data changed. Check again.');
     try{
       install(p.cloud.data);
       if(!p.file)link(p.code,base,p.version);
     }catch(e){install(previous);throw e}
     sessionStorage.trailReceived=p.file?'File restored locally.':'Copy received. Check your stars and My Days.';
     location.reload();
   });
 }
 async function download(){
   const code=checkCode(),box=await seal(code,snapshot());
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([box],{type:'application/octet-stream'}));
   a.download='GrizzlyJohn-'+new Date().toISOString().replace(/[:.]/g,'-')+'.gj';
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   status('Download requested. Check Downloads for the .gj file. Keep the private code separately.');
 }
 function bind(id,action){
   $(id).onclick=async()=>{
     if(busy)return;
     busy=true;
     try{
       if(id!=='applyTrail')reset();
       status('Checking…');await action();
       if($('syncStatus').textContent==='Checking…')status('');
     }catch(e){reset();status(e.name==='OperationError'?'Could not unlock this copy. Check the private code.':e.message||'Sync failed. Please try again.')}
     finally{busy=false}
   };
 }
 bind('startTrail',()=>sync('start'));bind('joinTrail',()=>sync('join'));bind('checkTrail',()=>sync('check'));
 bind('applyTrail',apply);bind('saveTrail',download);
 $('cancelTrail').onclick=reset;$('showTrail').onclick=reveal;
 $('unlinkTrail').onclick=()=>{if(!busy&&confirm('Keep your private code first. Remove the link here? Local entries and the encrypted server copy will remain.')){store.removeItem(stateKey);reset()}};
 $('readTrail').onclick=()=>$('trailFile').click();
 $('trailFile').onchange=async e=>{
   const f=e.target.files[0];e.target.value='';if(!f||busy)return;
   busy=true;reset();
   try{if(f.size>8000000)throw Error('File too large.');await sync('file',await f.text())}catch(err){status('Could not open file. '+err.message)}finally{busy=false}
 };
 $('oldBackup').onclick=()=>$('settingsButton').click();
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('trailCode').textContent)reveal()});
 document.addEventListener('click',e=>{if(e.target.closest('[data-nav]')&&!busy){reset();$('joinCode').value=''}});
 reset();
 if(sessionStorage.trailReceived){const p=document.createElement('p');p.id='trailReceipt';p.textContent=sessionStorage.trailReceived;$('trailCharts').before(p);sessionStorage.removeItem('trailReceived')}
});
