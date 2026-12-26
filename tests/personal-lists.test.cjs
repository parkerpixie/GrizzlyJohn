const {test}=require('node:test'),assert=require('node:assert/strict');
const {createStorageLayer,V2_KEYS,LEGACY_KEYS}=require('../storage-v2.js');
global.window={};require('../drive-merge.js');const M=window.GJMerge;
class Storage{constructor(values={}){this.data={...values}}get length(){return Object.keys(this.data).length}key(n){return Object.keys(this.data)[n]??null}getItem(k){return this.data[k]??null}setItem(k,v){this.data[k]=String(v)}removeItem(k){delete this.data[k]}}
const now=()=> '2026-12-26T14:00:00Z';let seq=0;
const build=(data={})=>{const storage=new Storage(data),api=createStorageLayer(storage,{now,idFactory:()=>String(++seq)});return {storage,api}};
const historical={ [LEGACY_KEYS.questCount]:'37',[V2_KEYS.sideQuestEvents]:JSON.stringify([{id:'old',date:'2026-08-23',timestamp:'2026-08-23T15:00:00Z',questId:'old-quest',title:'Old quest',resultingCount:37}]),[LEGACY_KEYS.listeningLog]:JSON.stringify([{id:'historic',podcast:'Original show',thought:'Important note',date:'2026-08-23T15:00:00Z'}]),[V2_KEYS.campfireItems]:JSON.stringify([{id:'saved',kind:'stream',title:'Existing saved link',url:'https://example.org'}])};
test('personal quests can be added, edited, archived, restored and completed without changing history',()=>{
 const {storage,api}=build(historical),p=api.personalLists;assert.deepEqual(p.list('quest').items,[]);
 const q=p.save('quest',{title:'Take Blue hiking',description:'Try a different trail'}).item;assert.ok(q.id.startsWith('custom-quest-'));
 assert.equal(p.save('quest',{title:'take blue hiking'}).ok,false);
 const event=api.sideQuestEvents.add(q,{id:'new-event',resultingCount:38}).event;assert.equal(event.questId,q.id);assert.equal(event.title,q.title);
 assert.ok(p.save('quest',{title:'Take Blue on an adventure'},q.id).ok);
 assert.equal(api.sideQuestEvents.all().events[0].title,'Take Blue hiking');
 assert.ok(p.setArchived('quest',q.id,true).ok);assert.equal(p.list('quest').items[0].archived,true);
 assert.ok(p.setArchived('quest',q.id,false).ok);assert.equal(p.list('quest').items[0].archived,false);
 assert.equal(storage.getItem(LEGACY_KEYS.questCount),'37');assert.equal(storage.getItem(LEGACY_KEYS.listeningLog),historical[LEGACY_KEYS.listeningLog]);
 assert.equal(api.sideQuestEvents.all().events.at(-1).id,'old');
});
test('podcasts accept valid links, support edit, archive and restore of both custom and built-in shows without touching notes',()=>{
 const {storage,api}=build(historical),p=api.personalLists;assert.equal(p.save('podcast',{title:'Bad',url:'javascript:alert(1)'}).ok,false);
 const show=p.save('podcast',{title:'New show',url:'https://example.org/podcast'}).item;
 assert.ok(p.save('podcast',{title:'Updated show',url:'https://example.org/updated'},show.id).ok);
 assert.ok(p.setArchived('podcast',show.id,true).ok);assert.ok(p.setArchived('podcast',show.id,false).ok);
 assert.ok(p.setArchived('podcast','builtin-podcast-mel-robbins',true,{id:'mel-robbins',title:'The Mel Robbins Podcast'}).ok);
 assert.equal(p.list('podcast').items.find(item=>item.builtin).archived,true);
 assert.ok(p.setArchived('podcast','builtin-podcast-mel-robbins',false).ok);
 for(const [key,value] of Object.entries(historical))assert.equal(storage.getItem(key),value);
 assert.equal(api.createBackup().backup.data[V2_KEYS.personalLists],storage.getItem(V2_KEYS.personalLists));
});
test('new records sync from different devices without overwriting historical events, campfire items or listening notes',()=>{
 const phone='a'.repeat(24),laptop='b'.repeat(24),{storage,api}=build(historical),raw=s=>Object.fromEntries(Object.entries(s.data).map(([k,v])=>[k.replace(/^grizzlyjohn:/,''),v]));
 const base=M.changed(M.empty(),raw(storage),phone);
 api.personalLists.save('quest',{title:'Pack lunch for Blue'});
 const other=build(historical);other.api.personalLists.save('podcast',{title:'New show',url:'https://example.org/show'});
 const joined=M.merge(M.changed(base,raw(storage),phone),M.changed(base,raw(other.storage),laptop));assert.equal(joined.conflicts.length,0);
 const target=M.pack(joined.doc,raw(storage));assert.equal(JSON.parse(target['v2:personalLists']).length,2);
 for(const [key,value] of Object.entries(historical))assert.equal(target[key.replace(/^grizzlyjohn:/,'')],value);
 const restored=build(Object.fromEntries(Object.entries(target).map(([k,v])=>['grizzlyjohn:'+k,v])));assert.equal(restored.api.personalLists.list('podcast').items[0].title,'New show');
});
test('malformed personal lists are not overwritten',()=>{const {storage,api}=build({...historical,[V2_KEYS.personalLists]:'not JSON'});assert.equal(api.personalLists.save('quest',{title:'Do a thing'}).ok,false);assert.equal(storage.getItem(V2_KEYS.personalLists),'not JSON')});
