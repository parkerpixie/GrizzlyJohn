/* Photos are deliberately outside localStorage and the ordinary OneDrive ledger. */
(function (root) {
  'use strict';
  const MAX_DATA = 2400000;
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const FORMAT = 'grizzlyjohn-reflection-photos-v1';
  function validate(record) {
    if (!record || typeof record !== 'object' || !UUID.test(record.id || '') || typeof record.title !== 'string' || !record.title.trim() || record.title.length > 180 || typeof record.createdAt !== 'string' || !Number.isFinite(Date.parse(record.createdAt)) || typeof record.data !== 'string' || record.data.length > MAX_DATA || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(record.data)) throw Error('Invalid reflection photo.');
    return { id: record.id.toLowerCase(), title: record.title.trim(), createdAt: record.createdAt, data: record.data };
  }
  function photoName(prefix, id) { if (!UUID.test(id)) throw Error('Invalid photo ID.'); return `${prefix}-photo-${id.toLowerCase()}.gjphoto`; }
  function remoteId(prefix, name) {
    if (typeof name !== 'string' || !name.startsWith(prefix+'-photo-') || !name.endsWith('.gjphoto')) return null;
    const id=name.slice((prefix+'-photo-').length,-'.gjphoto'.length);return UUID.test(id)?id.toLowerCase():null;
  }
  function createStore(indexedDB) {
    let opening;
    const db = () => opening || (opening = new Promise((resolve, reject) => {
      const req = indexedDB.open('grizzlyjohn-reflection-photos', 1);
      req.onupgradeneeded = () => { const d=req.result; if(!d.objectStoreNames.contains('metadata'))d.createObjectStore('metadata',{keyPath:'id'});if(!d.objectStoreNames.contains('images'))d.createObjectStore('images',{keyPath:'id'}); };
      req.onsuccess=()=>{const d=req.result;d.onversionchange=()=>{d.close();opening=null};resolve(d)};
      req.onerror=()=>{opening=null;reject(req.error||Error('Photo storage unavailable.'))};
      req.onblocked=()=>{opening=null;reject(Error('Photo storage is busy. Reopen the app.'))};
    }));
    const request = req => new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
    return {
      async list(){const d=await db(),tx=d.transaction('metadata','readonly');return request(tx.objectStore('metadata').getAll())},
      async get(id){const d=await db(),tx=d.transaction(['metadata','images'],'readonly');const [meta,image]=await Promise.all([request(tx.objectStore('metadata').get(id)),request(tx.objectStore('images').get(id))]);return meta&&image?validate({...meta,data:image.data}):null},
      async addMany(records){
        const items=records.map(validate),unique=new Set();if(items.some(r=>{if(unique.has(r.id))return true;unique.add(r.id);return false}))throw Error('Duplicate reflection IDs in this file.');
        const d=await db();return new Promise((resolve,reject)=>{
          let added=0;const tx=d.transaction(['metadata','images'],'readwrite'),meta=tx.objectStore('metadata'),images=tx.objectStore('images');
          tx.oncomplete=()=>resolve(added);tx.onerror=()=>reject(tx.error||Error('Photo could not be saved.'));tx.onabort=()=>reject(tx.error||Error('Photo could not be saved.'));
          for(const item of items){const req=meta.get(item.id);req.onsuccess=()=>{if(req.result)return;const {data,...rest}=item;meta.add(rest);images.add({id:item.id,data});added++};}
        });
      }
    };
  }
  // Each photo is an immutable, separately encrypted file. Never delete or replace
  // existing local photos. Old app versions ignore the separate .gjphoto extension.
  async function syncPhotos(store, {prefix, files, read, write, active=()=>true, limit=4}) {
    const local=new Map((await store.list()).map(x=>[x.id,x]));
    const remote=new Map(files.map(file=>[remoteId(prefix,file.name),file]).filter(([id])=>id));
    let uploaded=0,downloaded=0,left=limit;
    for(const [id] of local){if(!active()||left<=0)break;if(remote.has(id))continue;const record=validate(await store.get(id));const file=await write(photoName(prefix,id),record);if(!file||remoteId(prefix,file.name)!==id)throw Error('Photo upload could not be verified.');remote.set(id,file);uploaded++;left--;}
    for(const [id,file] of remote){if(!active()||left<=0)break;if(local.has(id))continue;const record=validate(await read(file));if(record.id!==id)throw Error('Photo file did not match its ID.');await store.addMany([record]);local.set(id,record);downloaded++;left--;}
    const finalLocal = new Set((await store.list()).map(item=>item.id));
    const pending=[...finalLocal].filter(id=>!remote.has(id)).length+[...remote.keys()].filter(id=>!finalLocal.has(id)).length;
    return {uploaded,downloaded,pending,count:finalLocal.size};
  }
  const api={validate,photoName,remoteId,createStore,syncPhotos,FORMAT,MAX_DATA};
  if(typeof module==='object'&&module.exports){module.exports=api;return;}
  const store=root.indexedDB?createStore(root.indexedDB):null;
  root.GJReflectionPhotos={...api,store, sync: options=>syncPhotos(store,options), setStatus(message){const status=document.getElementById('reflectionPhotoSync');if(status)status.textContent=message}, refresh:()=>refresh()};
  const $=id=>document.getElementById(id);
  let selected=null,previewUrl='',viewingId='',renderVersion=0;
  async function refresh(){
    const version=++renderVersion;
    try{if(!store)throw Error('Photo storage is unavailable in this browser.');const list=await store.list();if(version!==renderVersion)return;
      list.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));$('reflectionPhotoCount').textContent=`${list.length} saved ${list.length===1?'reflection':'reflections'}`;
      const holder=$('reflectionPhotoList');holder.replaceChildren();
      if(!list.length){const p=document.createElement('p');p.className='reflection-photo-empty';p.textContent='No photos yet. Capture a page that means something to you.';holder.append(p);return;}
      for(const item of list){const button=document.createElement('button');button.type='button';button.className='reflection-photo-row card';button.dataset.photoId=item.id;const mark=document.createElement('span');mark.className='reflection-photo-icon';mark.textContent='📖';mark.setAttribute('aria-hidden','true');const copy=document.createElement('span');const title=document.createElement('strong');title.textContent=item.title;const date=document.createElement('small');date.textContent=new Date(item.createdAt).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'});copy.append(title,date);const arrow=document.createElement('span');arrow.textContent='›';arrow.setAttribute('aria-hidden','true');button.append(mark,copy,arrow);holder.append(button);}
    }catch(e){if(version!==renderVersion)return;$('reflectionPhotoList').textContent='Photo library could not be opened. Existing records have not been changed.';$('reflectionPhotoStatus').textContent=e.message;}
  }
  function clearPreview(){selected=null;if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl='';$('reflectionPhotoPreview').removeAttribute('src');$('reflectionPhotoPreview').hidden=true;$('reflectionPhotoChosen').textContent='No photo selected';$('reflectionPhotoFile').value='';$('reflectionPhotoCamera').value='';}
  function choose(file){if(!file)return;if(!file.type.startsWith('image/')&&file.type!==''){$('reflectionPhotoStatus').textContent='Choose an image or take a photo.';return;}clearPreview();selected=file;previewUrl=URL.createObjectURL(file);$('reflectionPhotoPreview').src=previewUrl;$('reflectionPhotoPreview').hidden=false;$('reflectionPhotoChosen').textContent='Photo selected';$('reflectionPhotoStatus').textContent='';}
  function dataUrl(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)})}
  async function compress(file){
    const url=URL.createObjectURL(file),img=new Image();try{await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('This picture could not be opened. Try a JPEG or PNG image.'));img.src=url});
      if(!img.naturalWidth||!img.naturalHeight)throw Error('This image could not be read.');
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw Error('Image preparation is unavailable.');
      for(const [max,quality] of [[2400,.86],[2200,.8],[2000,.76],[1600,.72]]){const scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));if(!blob)continue;const data=await dataUrl(blob);if(data.length<=MAX_DATA)return data;}
      throw Error('This photo is too large to save safely. Try a closer picture of the page.');
    }finally{URL.revokeObjectURL(url)}
  }
  function begin(){clearPreview();$('reflectionPhotoTitle').value='';$('reflectionPhotoStatus').textContent='';$('reflectionPhotoForm').hidden=false;$('reflectionPhotoTitle').focus();}
  function notifySaved(){root.dispatchEvent(new Event('gj-photo-saved'));root.GJReflectionPhotos.setStatus('Saved on this device. If OneDrive is connected, photos sync automatically while the app is open.');}
  function bind(){
    if(!$('reflectionPhotoList'))return;
    $('newReflectionPhoto').onclick=begin;
    $('cancelReflectionPhoto').onclick=()=>{clearPreview();$('reflectionPhotoForm').hidden=true;$('reflectionPhotoStatus').textContent=''};
    $('chooseReflectionPhoto').onclick=()=>$('reflectionPhotoFile').click();$('takeReflectionPhoto').onclick=()=>$('reflectionPhotoCamera').click();
    $('reflectionPhotoFile').onchange=e=>choose(e.target.files[0]);$('reflectionPhotoCamera').onchange=e=>choose(e.target.files[0]);
    $('reflectionPhotoForm').onsubmit=async e=>{e.preventDefault();const title=$('reflectionPhotoTitle').value.trim();if(!title||!selected){$('reflectionPhotoStatus').textContent='Enter a title and choose or take a picture.';return;}const button=$('saveReflectionPhoto');if(button.disabled)return;button.disabled=true;$('cancelReflectionPhoto').disabled=true;button.textContent='Saving…';try{if(!store)throw Error('Photo storage is unavailable.');const data=await compress(selected);await store.addMany([{id:crypto.randomUUID(),title,createdAt:new Date().toISOString(),data}]);clearPreview();$('reflectionPhotoForm').hidden=true;$('reflectionPhotoStatus').textContent='Reflection saved.';notifySaved();await refresh();}catch(error){$('reflectionPhotoStatus').textContent='Could not save this photo. Keep the original picture. '+error.message}finally{button.disabled=false;$('cancelReflectionPhoto').disabled=false;button.textContent='Save reflection'}};
    $('reflectionPhotoList').onclick=async e=>{const button=e.target.closest('[data-photo-id]');if(!button)return;try{const item=await store.get(button.dataset.photoId);if(!item)throw Error('Photo not found on this device.');viewingId=item.id;$('reflectionViewerTitle').textContent=item.title;$('reflectionViewerImage').src=item.data;$('reflectionViewerImage').alt=item.title;$('reflectionViewerImage').classList.remove('is-zoomed');$('zoomReflectionPhoto').textContent='Zoom in';$('reflectionPhotoViewer').showModal()}catch(error){$('reflectionPhotoStatus').textContent=error.message}};
    const close=()=>{$('reflectionPhotoViewer').close()};$('closeReflectionPhoto').onclick=close;$('reflectionPhotoViewer').addEventListener('close',()=>{$('reflectionViewerImage').removeAttribute('src');viewingId=''});
    $('zoomReflectionPhoto').onclick=()=>{$('zoomReflectionPhoto').textContent=$('reflectionViewerImage').classList.toggle('is-zoomed')?'Zoom out':'Zoom in'};
    $('downloadReflectionPhoto').onclick=async()=>{try{const record=await store.get(viewingId);if(!record)return;const a=document.createElement('a');a.href=record.data;a.download=`${record.title.replace(/[^a-z0-9 -]/gi,'_').slice(0,80)||'reflection'}.jpg`;a.click()}catch(error){$('reflectionPhotoStatus').textContent=error.message}};
    $('backupReflectionPhotos').onclick=async()=>{const b=$('backupReflectionPhotos');b.disabled=true;try{const list=await store.list(),photos=[];for(const item of list)photos.push(await store.get(item.id));const url=URL.createObjectURL(new Blob([JSON.stringify({format:FORMAT,createdAt:new Date().toISOString(),photos})],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=`grizzlyjohn-reflection-photos-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('reflectionPhotoStatus').textContent='Photo backup downloaded. Keep it somewhere private.'}catch(error){$('reflectionPhotoStatus').textContent='Could not export photos: '+error.message}finally{b.disabled=false}};
    $('restoreReflectionPhotos').onclick=()=>$('reflectionPhotoBackupFile').click();
    $('reflectionPhotoBackupFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>250000000)throw Error('This backup is too large for this browser.');const backup=JSON.parse(await f.text());if(backup.format!==FORMAT||!Array.isArray(backup.photos))throw Error('Choose a GrizzlyJohn reflection photo backup.');const added=await store.addMany(backup.photos);$('reflectionPhotoStatus').textContent=`${added} new reflections imported. Existing photos were kept.`;if(added)notifySaved();await refresh()}catch(error){$('reflectionPhotoStatus').textContent='Import did not change existing photos: '+error.message}finally{e.target.value=''}};
    document.addEventListener('click',e=>{if(e.target.closest('[data-nav="reflectionPhotos"]'))refresh()});root.addEventListener('pageshow',refresh);refresh();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})(typeof window==='object'?window:globalThis);
