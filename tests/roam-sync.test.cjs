const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../park-badges.js'),'utf8');
global.window={};require('../drive-merge.js');
const m=window.GJMerge,phone='a'.repeat(24),laptop='b'.repeat(24);
const data=(parks,places,pack)=>({parkBadges:JSON.stringify(parks),places:JSON.stringify(places),trailPack:JSON.stringify(pack)});
const historic=[{id:'old-trip',name:'Yellowstone National Park',status:'visited',memory:'Previous trip',addedAt:'2025-01-01'}];
const fromPhone=data(['yellowstone','acadia'],historic,{0:true,2:true});
test('initial laptop sync includes historical passports, saved places and existing packing checkmarks',()=>{
  const remote=m.changed(m.empty(),fromPhone,phone),merged=m.merge(m.empty(),remote);
  assert.equal(merged.conflicts.length,0);
  assert.deepEqual(m.unpack(m.pack(merged.doc,{})),m.unpack(fromPhone));
});
test('the real passport incoming-event handler refreshes from storage and never writes during refresh',()=>{
  const listeners={},local=new Map(),renders=[];
  const ctx={window:{addEventListener:(name,fn)=>listeners[name]=fn},document:{readyState:'loading',addEventListener(){},getElementById(){return null}},localStorage:{getItem:k=>local.get(k)||null,setItem(){throw Error('incoming refresh must not write')}},console};
  // Instrument the actual script only at the render boundary; all storage and event code is unchanged.
  vm.runInNewContext(source.replace('  function renderBackpack() {','  function renderBackpack() {\n    __render([...backpackState.badges]);return;'),{...ctx,__render:x=>renders.push(Array.from(x))});
  local.set('grizzlyjohn:parkBadges','["yellowstone","acadia"]');
  listeners['gj-drive-applied']();
  assert.deepEqual(renders.at(-1),['yellowstone','acadia']);
  local.set('grizzlyjohn:parkBadges','["zion"]');listeners['gj-drive-applied']();
  assert.deepEqual(renders.at(-1),['zion']);
});
const trail=fs.readFileSync(require.resolve('../trail.js'),'utf8');
const P=vm.runInNewContext(trail.slice(trail.indexOf('  const packingList ='),trail.indexOf('  function pack(){'))+'\npackingList');
const gear='gear-12345678-1234-1234-1234-123456789abc';
test('editable packing preserves existing checked defaults, and remove/restore retains checked state',()=>{
  const old={0:true,2:true};
  assert.equal(P.list(old).filter(i=>i.packed).length,2);
  const added=P.add(old,'First-aid kit',gear).data;
  assert.equal(added[0],true);assert.equal(added[2],true);
  assert.ok(P.add(added,'first-aid kit',gear).error);
  const checked=P.set(added,gear,'check',true);
  const removed=P.set(P.set(checked,gear,'remove'),'0','remove');
  assert.equal(P.list(removed).filter(i=>!i.removed).length,3);
  const restored=P.set(removed,gear,'restore');
  assert.equal(P.list(restored).find(i=>i.id===gear).packed,true);
  assert.equal(P.list(restored).find(i=>i.id===gear).removed,false);
});
test('new packing edits merge with old clients and preserve all preexisting passports and places',()=>{
  const base=m.changed(m.empty(),fromPhone,phone),added=P.add({0:true,2:true},'First-aid kit',gear).data;
  const left=m.changed(base,data(['yellowstone','acadia'],historic,P.set(added,gear,'check',true)),phone);
  const right=m.changed(base,data(['yellowstone','acadia','zion'],[...historic,{id:'new-trip',name:'Zion'}],{0:true,2:true,1:true}),laptop);
  const joined=m.merge(left,right);assert.equal(joined.conflicts.length,0);
  const result=m.pack(joined.doc,fromPhone);
  assert.equal(JSON.parse(result.parkBadges).length,3);assert.equal(JSON.parse(result.places).length,2);
  assert.equal(P.list(JSON.parse(result.trailPack)).filter(i=>i.packed).length,4);
  const removed=P.set(JSON.parse(result.trailPack),gear,'remove');
  const after=m.changed(joined.doc,{...result,trailPack:JSON.stringify(removed)},phone);
  const out=m.pack(m.merge(joined.doc,after).doc,result);
  assert.equal(P.list(JSON.parse(out.trailPack)).find(i=>i.id===gear).removed,true);
});
