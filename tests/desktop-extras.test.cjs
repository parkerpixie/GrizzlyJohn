const {test}=require('node:test');
const assert=require('node:assert/strict');
const {PARKS,nearestPark,dayGroups,localDay}=require('../desktop-extras.js');
test('63 official national park records, all unique and valid, with official NPS links',()=>{
 assert.equal(PARKS.length,63);assert.equal(new Set(PARKS.map(x=>x[0])).size,63);
 for(const [code,name,latitude,longitude] of PARKS){assert.match(code,/^[a-z]{4}$/);assert.ok(name.includes('National Park'));const p=nearestPark({latitude,longitude});assert.equal(p.code,code);assert.equal(p.url,'https://www.nps.gov/'+code+'/index.htm');assert.equal(Math.round(p.miles),0)}
});
test('closest park updates with location, invalid location does not guess',()=>{
 assert.equal(nearestPark({latitude:32.2,longitude:-110.8}).code,'sagu');
 assert.equal(nearestPark({latitude:41.65,longitude:-87.05}).code,'indu');
 assert.equal(nearestPark({latitude:37.9,longitude:-81.04}).code,'neri');
 assert.equal(nearestPark({latitude:90.1,longitude:0}),null);assert.equal(nearestPark(null),null);assert.equal(nearestPark({latitude:'32',longitude:-110}),null);
});
test('Journal groups read only dated daily records without editing or clearing storage',()=>{
 const date='2026-12-26',old='2026-12-25';
 const records={'v2:goldStarDefinitions':[{id:'x',label:'Take Blue outside'}],'v2:goldStarDays':[{date,completedStarIds:['x']}],
 'v2:gratitudeEntries':[{date,text:'Grateful today'},{date:old,text:'Yesterday only'}],
 'v2:guidedSkillSessions':[{date,skill:'HALT',feeling:'Hungry',responses:[{prompt:'Need?',response:'Hungry'}]}],
 'laneCheckIns':[{date,laneId:'rv-tow-mode',note:'Steady'}],
 'v2:sideQuestEvents':[{date,title:'Go for a walk'}],
 'v3:health:bodyFeels':[{date,value:'Good'}],'v3:health:mealDays':[{date,breakfast:true,note:'Toast'}],
 'trailNotes':[{date,title:'Journal',text:'A day with Blue'}]};
 const storage={getItem(k){return JSON.stringify(records[k.replace('grizzlyjohn:','')]||[])},setItem(){throw Error('Unexpected write')},removeItem(){throw Error('Unexpected removal')}};
 const groups=dayGroups(storage,date),view=JSON.stringify(groups);for(const expected of ['Take Blue outside','Grateful today','HALT','Hungry','RV Tow Mode','Go for a walk','Good','Toast','A day with Blue'])assert.ok(view.includes(expected),expected);
 assert.ok(!view.includes('Yesterday only'));assert.equal(localDay(date),date);assert.deepEqual(dayGroups(storage,'2026-12-24'),[]);
});
test('phone toolbox remains original and laptop-only extras have explicit guards',()=>{
 const fs=require('node:fs'),trail=fs.readFileSync(require('node:path').join(__dirname,'../trail.js'),'utf8'),css=fs.readFileSync(require('node:path').join(__dirname,'../trail.css'),'utf8');
 assert.match(trail,/if\(journalOnLaptop\)\{\s*window\.GrizzlyJohnDesktopExtras\?\.mountPark/);
 assert.match(trail,/toggle\('trailLaptopExtras',journalOnLaptop&&wide.matches\(\)\)/);assert.match(css,/\.trailDesktopOnly\{display:none!important\}/);assert.match(css,/html\.trailDesktop\.trailLaptopExtras \.trailMobileOnly/);
 assert.match(trail,/RAIN Skill|RAIN%20Skill/);assert.match(trail,/See my day/);
});
