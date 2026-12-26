const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs');
const {validate,photoName,remoteId,syncPhotos,MAX_DATA}=require('../reflection-photos.js');
const id1='11111111-1111-4111-8111-111111111111',id2='22222222-2222-4222-8222-222222222222',id3='33333333-3333-4333-8333-333333333333';
const photo=(id,title)=>({id,title,createdAt:'2026-12-26T15:00:00Z',data:'data:image/jpeg;base64,/9j/4AAQ'});
class Store{constructor(rows=[]){this.rows=new Map(rows.map(r=>[r.id,validate(r)]))}async list(){return [...this.rows.values()].map(({data,...m})=>m)}async get(id){return this.rows.get(id)}async addMany(rows){let n=0;for(const raw of rows){const r=validate(raw);if(!this.rows.has(r.id)){this.rows.set(r.id,r);n++}}return n}}
function cloud(){const files=new Map();return {files,push:async(name,record)=>{const f={id:name,name,record};files.set(name,f);return f},read:async f=>f.record}}
const run=(store,c,extra={})=>syncPhotos(store,{prefix:'trail',files:[...c.files.values()],read:c.read,write:c.push,...extra});
test('book photo files use separate, backward-compatible names and strict validation',()=>{
 assert.equal(photoName('trail',id1),`trail-photo-${id1}.gjphoto`);assert.equal(remoteId('trail',photoName('trail',id1)),id1);assert.equal(remoteId('practice',photoName('trail',id1)),null);assert.equal(remoteId('trail','trail-device.gj1'),null);
 assert.throws(()=>validate({...photo(id1,'title'),data:'data:text/html;base64,AA=='}));assert.throws(()=>validate({...photo(id1,'title'),data:'data:image/jpeg;base64,'+'A'.repeat(MAX_DATA)}));assert.throws(()=>validate({...photo(id1,'title'),title:''}));
});
test('phone and laptop exchange photos independently without removing older reflections',async()=>{
 const phone=new Store([photo(id1,'Morning reading')]),laptop=new Store([photo(id2,'Evening reading')]),c=cloud();
 assert.deepEqual(await run(phone,c),{uploaded:1,downloaded:0,pending:0,count:1});
 assert.deepEqual(await run(laptop,c),{uploaded:1,downloaded:1,pending:0,count:2});
 assert.deepEqual(await run(phone,c),{uploaded:0,downloaded:1,pending:0,count:2});
 assert.equal((await phone.get(id1)).title,'Morning reading');assert.equal((await laptop.get(id2)).title,'Evening reading');assert.equal(c.files.size,2);
 assert.deepEqual(await run(phone,c),{uploaded:0,downloaded:0,pending:0,count:2});
});
test('missing cloud copy is recovered from local rather than deleting photo; upload failures preserve originals',async()=>{
 const c=cloud(),phone=new Store([photo(id1,'One'),photo(id2,'Two')]);await run(phone,c);c.files.delete(photoName('trail',id1));
 await assert.rejects(()=>run(phone,c,{write:async()=>{throw Error('offline')}}));assert.equal((await phone.list()).length,2);
 await run(phone,c);assert.equal(c.files.size,2);
});
test('bounded batches, paused sync, and mismatched files do not overwrite existing photos',async()=>{
 const c=cloud(),phone=new Store([photo(id1,'One'),photo(id2,'Two'),photo(id3,'Three')]);
 assert.equal((await run(phone,c,{limit:1})).pending,2);assert.equal((await run(phone,c,{active:()=>false})).pending,2);await run(phone,c);
 const laptop=new Store([photo(id1,'Keep one')]);c.files.set(photoName('trail',id2),{name:photoName('trail',id2),record:photo(id3,'Wrong ID')});
 await assert.rejects(()=>run(laptop,c),/did not match/);assert.equal((await laptop.get(id1)).title,'Keep one');assert.equal(await laptop.get(id2),undefined);
});
test('photo sync does not expand main ledger, and existing backup remains separate',()=>{
 const drive=fs.readFileSync(require.resolve('../drive-merge.js'),'utf8'),app=fs.readFileSync(require.resolve('../onedrive.js'),'utf8'),html=fs.readFileSync(require.resolve('../index.html'),'utf8');
 assert.doesNotMatch(drive,/gjphoto|reflectionPhoto/);assert.match(app,/const box=await encrypt\(doc,link.code\)/);assert.match(app,/exchangeReflectionPhotos/);assert.match(html,/id="reflectionPhotoCamera"[^>]*capture="environment"/);assert.match(html,/Photo backups are separate/);
});
