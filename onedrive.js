document.addEventListener('DOMContentLoaded',async()=>{
 'use strict';
 const M=window.GJMerge,$=id=>document.getElementById(id);
 const display=document.querySelector('#trailActions [data-nav="sync"]');
 const preview=location.hostname!=='grizzlyjohn.netlify.app';
 if(preview){const note=document.createElement('p');note.textContent='Practice preview • Sample entries only. Use your usual app for real records.';note.style.cssText='background:#ffdb91;text-align:center;padding:9px;margin:0;font-weight:700;color:#382d1e';document.querySelector('main').prepend(note)}
 const name=preview?'practice':'trail',linkKey='gj-onedrive-'+name, ledger=linkKey+'-ledger';
 const json=JSON.stringify,load=()=>JSON.parse(localStorage.getItem(linkKey)||'null');
 const graph='https://graph.microsoft.com/v1.0/me/drive/';
 const scopes=['https://graph.microsoft.com/Files.ReadWrite.AppFolder'];
 const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
 const toBytes=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
 const key=async code=>crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',toBytes(code)),'AES-GCM',false,['encrypt','decrypt']);
 const codec=new TextEncoder();
 async function encrypt(data,code){
   const iv=random(12),cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:toBytes(iv)},await key(code),codec.encode(json(data))));
   let s='';for(let i=0;i<cipher.length;i+=8192)s+=String.fromCharCode(...cipher.subarray(i,i+8192));
   return iv+'.'+btoa(s);
 }
 async function decryptJson(text,code){
   try{
     const [iv,encoded]=text.split('.');
     const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:toBytes(iv),tagLength:128},await key(code),Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)));
     return JSON.parse(new TextDecoder().decode(plain));
   }catch{throw Error('unlock')}
 }
 async function decrypt(text,code){try{return M.verify(await decryptJson(text,code))}catch{throw Error('unlock')}}
 const panel=document.createElement('section');panel.id='sync';panel.className='screen trailScreen';panel.setAttribute('data-screen','');
 panel.innerHTML='<p class="eyebrow">GRIZZLYJOHN / '+(preview?'PRACTICE ONLY • USE SAMPLE ENTRIES':'YOUR DEVICES')+'</p><h1>OneDrive</h1><div class="trailPair"><article class="card"><h2 id="odTitle">Bring your trail along</h2><p id="odState" role="status"></p><p id="odAccount"></p><button class="trailBtn primaryTrail" id="odLogin" disabled>Connect personal OneDrive</button><div id="odSetup" hidden><label>Private pairing code<input type="password" autocomplete="off" spellcheck="false" id="odInput" placeholder="8 groups of 4 characters"></label><button class="trailBtn primaryTrail" id="odJoin">Link this device</button></div><button hidden class="trailBtn primaryTrail" id="odCreate">Start with this device</button><div id="odLinked" hidden><p id="odLast"></p><button class="trailBtn" id="odShow">Show pairing code</button><p id="trailCode"></p><button class="trailBtn" id="odPause">Pause on this device</button></div><div id="odReview" hidden><h3>Two versions of the same entry</h3><p id="odField"></p><pre id="odLocal"></pre><button class="trailBtn" id="odKeep">Keep this device’s version</button><pre id="odOther"></pre><button class="trailBtn" id="odTake">Keep the other version</button></div></article><article class="card"><img class="trailArt" src="graphics/GrizzlyJohn%20Blue%2003.png" alt="Grizz and Blue"><h2>One trail, two screens</h2><p>Begin on the phone with your history. Sign in to your personal Microsoft account. Only the GrizzlyJohn app folder is requested.</p><p>On the laptop, use the same account and enter the pairing code once. Keep this code private and save it somewhere safe.</p><p>While open, GrizzlyJohn sends encrypted updates directly to OneDrive, including health records, journal drafts and recovery entries. Finish your sleep log before switching. Wait for “Up to date” before closing.</p><p>Old Netlify copies stay where they are. This version does not send new records there.</p></article></div>';
 document.querySelector('main').append(panel);
 const style=document.createElement('style');style.textContent='#sync [hidden]{display:none!important}#odState,#odLocal,#odOther{background:#e3eee0;border-radius:12px;padding:14px;font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}#odState{font-weight:bold}#trailActions [data-nav=sync]{font-size:.88rem;max-width:135px}#trailActions [data-ok=yes]{background:#ddedcf}#sync .trailBtn{margin:5px 4px 5px 0}';document.head.append(style);
 let link=load(),auth,account,folder,busy=false,timer,backoff=0,blocked=false,dirtyAt=0,review=null,setup=false,photoFiles=[];
 const photos=window.GJReflectionPhotos;
 if(link)photos?.setStatus(link.paused?'Photo sync is paused. Photos stay on this device.':'Looking for reflection photos in your personal OneDrive…');
 const status=(label,detail)=>{display.textContent=label;display.dataset.ok=label==='Up to date'?'yes':'no';$('odState').textContent=detail;display.title=detail};
 const hideCode=()=>{$('trailCode').textContent='';$('odShow').textContent='Show pairing code'};
 const reveal=()=>{if($('trailCode').textContent)return hideCode();$('trailCode').textContent=link.code.match(/.{4}/g).join(' ');$('odShow').textContent='Hide pairing code'};
 const showPanel=()=>document.querySelector('#trailRail [data-nav="sync"]').click();
 function render(){
   $('odTitle').textContent=link?'Your connected devices':'Bring your trail along';
   $('odLinked').hidden=!link;$('odLogin').hidden=!!link&&!blocked;
   $('odAccount').textContent=account?.username||'';
   $('odPause').textContent=link?.paused?'Resume automatic updates':'Pause on this device';
   $('odLast').textContent=link?.at?'Last checked '+new Date(link.at).toLocaleString():'Waiting for first connection';
   $('odLogin').textContent=link?'Sign in again':'Connect personal OneDrive';
 }
 $('odShow').onclick=reveal;
 $('odPause').onclick=()=>{if(busy||!link)return;link.paused=!link.paused;localStorage.setItem(linkKey,json(link));hideCode();render();if(link.paused){photos?.setStatus('Photo sync is paused. Photos stay on this device.');status('Paused','Changes stay on this device until you resume.')}else schedule(0)};
 document.addEventListener('click',e=>{if(e.target.closest('[data-nav]'))hideCode()});
 if(!window.GJ_CLIENT||!window.msal){
   status('OneDrive',preview?'Practice preview. Microsoft sign-in is waiting for app registration. No records are being uploaded.':'Sign-in is unavailable. Your entries stay on this device.');return;
 }
 async function token(){
   if(!account||link&&account.homeAccountId!==link.account)throw Error('signin');
   try{return (await auth.acquireTokenSilent({account,scopes})).accessToken}catch{throw Error('signin')}
 }
 let stage='start',responseStatus=0;
 function checkpoint(part){stage=part;responseStatus=0}
 async function api(path,options={}){
   checkpoint(options.method==='PUT'?'upload':path.includes('children')?'list':path.includes('approot')?'folder':'file details');
   const url=path.startsWith(graph)?path:graph+path;
   if(!url.startsWith(graph))throw Error('invalid');
   const r=await fetch(url,{...options,headers:{...options.headers,Authorization:'Bearer '+await token()},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(25000)});
   responseStatus=r.status;
   if(r.status===401||r.status===403)throw Error('signin');
   if(r.status===429||r.status===503)backoff=Date.now()+1000*Math.max(30,Number(r.headers.get('Retry-After'))||60);
   if(!r.ok)throw Error(r.status===507?'full':'network');
   return r.json();
 }
 async function list(){
   if(!folder)folder=(await api('special/approot')).id;
   if(!folder)throw Error('invalid');
   let path='items/'+encodeURIComponent(folder)+'/children?$select=id,name,eTag,size',files=[];
   do{const page=await api(path);files.push(...page.value);path=page['@odata.nextLink']}while(path);
   photoFiles=files.filter(x=>photos?.remoteId(name,x.name));
   return files.filter(x=>x.name.startsWith(name+'-')&&x.name.endsWith('.gj1'));
 }
 const cache=new Map();
 async function downloadText(file){
   const meta=await api('items/'+encodeURIComponent(file.id)+'?select=id,@microsoft.graph.downloadUrl');
   checkpoint('file address');
   const u=new URL(meta['@microsoft.graph.downloadUrl']);
   if(u.protocol!=='https:')throw Error('invalid');
   checkpoint('download');
   const r=await fetch(u,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});
   responseStatus=r.status;
   if(!r.ok)throw Error('network');
   return r.text();
 }
 async function read(file,code){
   const tag=file.id+':'+file.eTag;
   if(file.eTag&&cache.has(tag)&&cache.get(tag).code===code)return cache.get(tag).doc;
   const body=await downloadText(file);
   checkpoint('decrypt');
   const doc=await decrypt(body,code);
   for(const k of cache.keys())if(k.startsWith(file.id+':'))cache.delete(k);
   cache.set(tag,{code,doc});return doc;
 }
 // Book-page photos are separately encrypted; they never enter the existing
 // localStorage ledger or overwrite historical entries. Prior clients ignore .gjphoto.
 async function exchangeReflectionPhotos(){
   if(!photos?.store)return {pending:0,count:0,unavailable:true};
   const connection=link,active=()=>{const current=load();return current?.device===connection.device&&!current.paused&&!blocked&&!review};
   return photos.sync({prefix:name,files:photoFiles,active,read:async file=>photos.validate(await decryptJson(await downloadText(file),connection.code)),write:async (fileName,record)=>{
     if(!active())throw Error('retry');
     const encrypted=await encrypt(record,connection.code);
     const file=await api('items/'+encodeURIComponent(folder)+':/'+fileName+':/content',{method:'PUT',headers:{'Content-Type':'text/plain'},body:encrypted});
     if(!file.id||file.name!==fileName)throw Error('network');
     const verified=photos.validate(await decryptJson(await downloadText(file),connection.code));
     if(json(verified)!==json(record))throw Error('network');
     return file;
   }});
 }
 const filename=l=>name+'-'+l.device+'.gj1';
 async function put(l,text){
   const file=await api('items/'+encodeURIComponent(folder)+':/'+filename(l)+':/content',{method:'PUT',headers:{'Content-Type':'text/plain'},body:text});
   if(!file.id||file.name!==filename(l))throw Error('network');
   const stored=await read(file,l.code);
   checkpoint('verify');
   if(json(stored)!==json(await decrypt(text,l.code)))throw Error('network');
   return file;
 }
 function fail(e){
   const why=e.message;
   if(why==='signin'){
     blocked=true;render();$('odLogin').hidden=false;status('Sign in','Sign in to the same personal Microsoft account to continue.');return;
   }
   if(why==='retry'){schedule(300);return}
   const msg={unlock:'Could not unlock the OneDrive copy. Check the code. Nothing was replaced.',invalid:'These records need review. Nothing was overwritten.',full:'OneDrive is full. Free space before switching devices.',missing:'The connected files are missing. Check OneDrive before making changes.',different:'This device already has separate entries. Keep both copies and ask Jen for help.'};
   if(msg[why]||e.name==='QuotaExceededError'){blocked=!!link;status('Check setup',msg[why]||'Device storage is full. Keep this window open and free space.');return}
   backoff=Math.max(backoff,Date.now()+15000);
   status('Waiting',(link?'Saved locally. Check the internet connection. GrizzlyJohn will retry while open.':'Connection unavailable. Check your internet and sign in again. No pairing was completed.')+' ('+stage+' • '+(responseStatus||e.name)+')');
 }
 function schedule(ms=1000){
   clearTimeout(timer);if(!link||blocked||link.paused||review)return;
   timer=setTimeout(run,Math.max(ms,backoff-Date.now()));
 }
 function activity(){
   dirtyAt=Date.now();if(link&&!link.paused&&!blocked&&!review){status('Saving…','Changes saved locally. Waiting for OneDrive.');schedule(650)}
 }
 const same=(a,b)=>{const x=M.unpack(a),y=M.unpack(b);return Object.keys(x).length===Object.keys(y).length&&Object.keys(x).every(k=>json(x[k])===json(y[k]))};
 const idle=()=>!document.querySelector('dialog[open]')&&!document.querySelector('#laneNote')?.value&&!document.activeElement?.matches('textarea,input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),[contenteditable=true]')&&Date.now()-dirtyAt>900;
 const ledgerDoc=async()=>localStorage.getItem(ledger)?decrypt(localStorage.getItem(ledger),link.code):M.empty();
 function decide(result,raw,base){
   review={result,raw,base};const f=result.conflicts[0];
   status('Review edits','Both devices changed this entry. Automatic updates are paused. Compare the two versions before choosing.');
   $('odReview').hidden=false;$('odField').textContent=JSON.parse(f.k)[0];
   $('odLocal').textContent='This device • '+(f.a===null?'Removed':json(f.a));
   $('odOther').textContent='Other device • '+(f.b===null?'Removed':json(f.b));
 }
 function resolve(local){
   if(!review||busy)return;
   const {result,raw,base}=review;
   if(json(M.read())!==json(raw)||base!==localStorage.getItem(ledger)){review=null;$('odReview').hidden=true;schedule(0);return}
   const f=result.conflicts.shift(),doc=result.doc;
   doc.clock={...doc.clock,[link.device]:(doc.clock[link.device]||0)+1};
   doc.rows[f.k]={v:local?f.a:f.b,c:doc.clock};
   if(result.conflicts.length)return decide(result,raw,base);
   busy=true;
   encrypt(doc,link.code).then(box=>{
     if(base!==localStorage.getItem(ledger))throw Error('retry');
     M.commit(raw,M.pack(doc,raw),ledger,box);
   }).catch(fail).finally(()=>{busy=false;review=null;$('odReview').hidden=true;schedule(0)});
 }
 $('odKeep').onclick=()=>resolve(true);$('odTake').onclick=()=>resolve(false);
 let observed=json(M.read());
 async function exchange(){
   if(!link||link.paused||blocked||review||load()?.device!==link.device||load()?.paused)return;
   link=load();
   if(!navigator.onLine)throw Error('network');
   const files=await list(),ours=filename(link);
   if(link.uploaded&&!files.some(x=>x.name===ours))throw Error('missing');
   checkpoint('local history');
   const base=localStorage.getItem(ledger),raw=M.read(),old=await ledgerDoc();
   let doc=M.changed(old,raw,link.device),mine;
   for(const file of files){
     const remote=await read(file,link.code);
     if(file.name===ours)mine=remote;
     checkpoint('compare');
     const result=M.merge(doc,remote);
     if(result.conflicts.length)return decide(result,raw,base);
     doc=result.doc;
   }
   checkpoint('local update');
   const next=M.pack(doc,raw);
   const incoming=!same(raw,next);
   if(incoming&&!idle()){status('Update ready','Finish editing or leave the text field to receive changes.');return}
   if(json(raw)!==json(M.read())||localStorage.getItem(ledger)!==base||load()?.paused)throw Error('retry');
   const needsWrite=!mine||Object.entries(doc.clock).some(([id,n])=>(mine.clock[id]||0)<n);
   if(incoming||needsWrite||!base){
     const box=await encrypt(doc,link.code);
     if(base!==localStorage.getItem(ledger)||load()?.paused||(incoming&&!idle()))throw Error('retry');
     M.commit(raw,next,ledger,box);observed=json(M.read());
     if(needsWrite){await put(link,box);link.uploaded=true}
   }
   if(load()?.paused||load()?.device!==link.device)return;
   link.at=Date.now();localStorage.setItem(linkKey,json(link));render();
   if(!same(M.read(),next))return activity();
   // Ordinary records have been saved first. A photo error cannot roll them back.
   try{
     const result=await exchangeReflectionPhotos();
     if(result.unavailable){photos?.setStatus('Photo storage is unavailable on this device. Other entries still sync.');status('Up to date','Your saved records are in OneDrive. Photo storage is unavailable on this device.');return}
     if(result.downloaded)await photos.refresh();
     if(load()?.paused||load()?.device!==link.device)return;
     if(result.pending){photos.setStatus('Synchronizing reflection photos… '+result.pending+' remaining. Keep the app open.');status('Saving photos…','Your other records are up to date. Reflection photos are still syncing.');return}
     photos.setStatus(result.count?`${result.count} ${result.count===1?'photo':'photos'} available on this device and in your personal OneDrive.`:'Reflection photos will sync automatically with your connected devices.');
     status('Up to date','Automatic updates are on. Your saved entries and reflection photos are in your personal OneDrive.');
   }catch(error){
     photos?.setStatus('Photo sync is waiting for OneDrive. Existing photos are kept on this device; the app will retry while open.');
     if(error.message==='signin'){fail(error);return}
     status('Photos waiting','Your other records are up to date. Reflection photos are waiting for OneDrive; existing photos are not removed.');
   }
 }
 async function run(){
   if(!link||blocked||review||link.paused)return;
   if(backoff>Date.now())return schedule(backoff-Date.now());
   if(busy)return schedule(1200);
   busy=true;
   try{
     if(navigator.locks)await navigator.locks.request('grizzly-one-drive',exchange);
     else await exchange();
   }catch(e){fail(e)}finally{busy=false;if(!document.hidden)schedule(display.textContent==='Saving…'||display.textContent==='Saving photos…'||display.textContent==='Update ready'?1400:15000)}
 }
 async function prepare(){
   if(!account)throw Error('signin');
   if(link){
     if(link.account!==account.homeAccountId)throw Error('signin');
     blocked=false;render();schedule(0);return;
   }
   showPanel();render();
   status('Checking…','Looking for your GrizzlyJohn folder…');
   const files=await list();
   $('odCreate').hidden=!!files.length;$('odSetup').hidden=!files.length;
   status('OneDrive',files.length?'Enter your private pairing code from your first device.':'Start on the device with your history. This will upload encrypted entries to your personal OneDrive.');
 }
 async function pair(create){
   if(busy||link)return;busy=true;
   try{
     const files=await list();
     if(create===!!files.length){await prepare();return}
     const code=create?random(16):$('odInput').value.replace(/[\s-]/g,'').toLowerCase();
     if(!/^[a-f0-9]{32}$/.test(code))throw Error('unlock');
     const raw=M.read();
     if(!create){
       const copies=await Promise.all(files.map(file=>read(file,code)));
       if(Object.keys(M.unpack(raw)).length&&!copies.some(doc=>{const flat=M.unpack(raw);return Object.entries(flat).every(([k,v])=>json(v)===json(doc.rows[k]?.v))}))throw Error('different');
     }
     if(create&&!confirm('Store encrypted copies of these records and drafts, including health and recovery entries, in your personal OneDrive?'))return;
     if(json(raw)!==json(M.read())||load())throw Error('retry');
     const fresh={code,account:account.homeAccountId,device:random(12)};
     localStorage.removeItem(ledger);localStorage.setItem(linkKey,json(fresh));link=fresh;
     $('odInput').value='';$('odSetup').hidden=$('odCreate').hidden=true;
     render();if(create)reveal();status('Saving…','Connecting your devices…');schedule(0);
   }catch(e){fail(e)}finally{busy=false}
 }
 $('odCreate').onclick=()=>pair(true);$('odJoin').onclick=()=>pair(false);
 $('odLogin').onclick=()=>auth.loginRedirect({scopes,prompt:'select_account',redirectStartPage:location.origin+'/'}).catch(fail);
 for(const event of ['input','change','submit','click'])document.addEventListener(event,()=>setTimeout(detect,20));
 function detect(){
   if(!link)return;
   const next=json(M.read());
   if(next!==observed){observed=next;activity()}
 }
 setInterval(()=>{if(!document.hidden&&link)detect()},1300);
 window.addEventListener('gj-photo-saved',()=>{if(link&&!blocked&&!link.paused)schedule(200)});
 window.addEventListener('online',()=>{backoff=0;schedule(0)});
 window.addEventListener('focus',()=>schedule(150));
 window.addEventListener('pageshow',()=>schedule(0));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hideCode();detect();schedule(0)});
 window.addEventListener('storage',event=>{if(event.key===linkKey){link=load();render()}if(event.key===ledger&&idle())window.dispatchEvent(new Event('gj-drive-applied'))});
 try{
   auth=new msal.PublicClientApplication({auth:{clientId:window.GJ_CLIENT,authority:'https://login.microsoftonline.com/consumers',redirectUri:location.origin+'/',navigateToLoginRequestUrl:false},cache:{cacheLocation:'localStorage'}});
   await auth.initialize();
   const login=await auth.handleRedirectPromise();
   account=login?.account||auth.getAllAccounts().find(a=>a.homeAccountId===link?.account);
   $('odLogin').disabled=false;render();
   if(login||link){if(link?.paused)status('Paused','Automatic updates are paused.');else await prepare()}
   else status('OneDrive','Connect once on each device to enable automatic updates.');
 }catch(e){$('odLogin').disabled=!auth;fail(e)}
});
