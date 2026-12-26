const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const trail = fs.readFileSync(path.join(__dirname,'..','trail.js'),'utf8');
const originalNav = [['today','Today'],['wisdom','Wisdom'],['quest','Quest'],['roam','Roam'],['listen','Campfire'],['health','Health']];
function rail(device,wide=false) {
  const first = trail.slice(0,trail.indexOf("  $('.topbar').insertAdjacentHTML"))+'\n});';
  let markup='',flag;
  const document={
    addEventListener(name,fn){fn()},
    documentElement:{classList:{toggle(name,value){if(name==='trailJournalLaptop')flag=value}}},
    querySelectorAll(){return originalNav.map(([id,label])=>({dataset:{nav:id},querySelector(){return {textContent:label}}}))},
    querySelector(){return {insertAdjacentHTML(_,html){markup=html}}}
  };
  vm.runInNewContext(first,{document,window:{GrizzlyJohnDesktopLayout:{desktopDevice:device,matches:()=>wide}}});
  return {flag,nav:[...markup.matchAll(/data-nav="([^"]+)"/g)].map(m=>m[1]),markup};
}
test('desktop rail starts with phone tabs in their exact order and Journal is the last button',()=>{
  const {nav,markup,flag}=rail(true,true);
  assert.deepEqual(nav,['today','wisdom','quest','roam','listen','health','days','toolbox','night','sync','journal']);
  assert.match(markup, /data-nav="journal">Journal<\/button><\/aside>$/);
  assert.equal(flag,true);
});
test('phone and wide tablet do not receive Journal navigation; laptop keeps it even in a narrow window',()=>{
  for(const wide of [false,true]){const {nav,flag}=rail(false,wide);assert.equal(flag,false);assert.ok(!nav.includes('journal'));}
  assert.equal(rail(true,false).flag,true);
  assert.match(trail,/innerHTML:\[\.\.\.phoneShortcuts,\.\.\.journalNav\]/);
  assert.match(trail,/journalOnLaptop\?link\('journal','Open journal'\)/);
  assert.match(trail,/for\(const x of read\('trailNotes'\)\)add\(x\.date/);
});
