const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'install.js'), 'utf8');
function load({width, ua, platform, touch=0, installed=false, standalone=false}) {
  let size = width, listeners = [], writes = [], active=false;
  const element=()=>({hidden:true,querySelectorAll:()=>[],classList:{toggle(){},add(){},remove(){}},addEventListener(){}});
  const elements=new Map(); const document={getElementById(id){if(!elements.has(id))elements.set(id,element());return elements.get(id)},body:{classList:{add(){active=true},remove(){active=false}}}};
  const window={navigator:{standalone},matchMedia(query){return {get matches(){return query.includes('display-mode')?standalone:size>=Number(query.match(/min-width:(\d+)px/)[1])},addEventListener(_,fn){listeners.push(fn)}}},addEventListener(){}};
  vm.runInNewContext(source,{document,window,navigator:{userAgent:ua,platform,maxTouchPoints:touch},localStorage:{getItem:key=>installed&&key==='grizzlyjohn:installComplete'?'true':null,setItem:(...args)=>writes.push(args),removeItem(){}},setTimeout(){}});
  return {isDesktop:()=>window.GrizzlyJohnDesktopLayout.matches(),gate:()=>!document.getElementById('installGate').hidden,active:()=>active,writes,subscribe:fn=>window.GrizzlyJohnDesktopLayout.onChange(fn),resize:w=>{size=w;listeners.forEach(fn=>fn())}};
}
const desktop={ua:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edg/140',platform:'Win32'};
const iphone={ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Mobile Safari',platform:'iPhone',touch:5};
test('Windows app keeps desktop navigation at scaled or compact widths without phone install instructions',()=>{
  const view=load({...desktop,width:820});assert.equal(view.isDesktop(),true);assert.equal(view.gate(),false);assert.deepEqual(view.writes,[]);
  let called=0;view.subscribe(()=>called++);view.resize(600);assert.equal(view.isDesktop(),false);view.resize(640);assert.equal(view.isDesktop(),true);view.resize(1280);assert.equal(view.isDesktop(),true);assert.ok(called>0);
});
test('phone retains current layout and install behavior, including landscape width below original breakpoint',()=>{
  for(const width of [390,844]){const view=load({...iphone,width});assert.equal(view.isDesktop(),false);assert.equal(view.gate(),true);assert.equal(view.active(),true);assert.deepEqual(view.writes,[]);}
  const installed=load({...iphone,width:390,installed:true});assert.equal(installed.gate(),false);assert.equal(installed.isDesktop(),false);
});
test('iPad desktop user agent does not accidentally trigger compact laptop mode',()=>{
  const view=load({width:820,ua:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)',platform:'MacIntel',touch:5,installed:true});assert.equal(view.isDesktop(),false);
});
