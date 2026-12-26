/* Laptop-only UI helpers. No recovery records are modified here.
   NPS public-domain administrative boundary centroids, fetched 2026-12-26:
   https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/NPS_Land_Resources_Division_Boundary_and_Tract_Data_Service/FeatureServer/0
   National Park units plus NERI (classified as National Preserve in this layer).
   Coordinates are park centroids, not entrances or driving distances. */
(function(root){
'use strict';
const PARKS = [["acad","Acadia National Park",44.33794,-68.24546],["arch","Arches National Park",38.70792,-109.59547],["badl","Badlands National Park",43.83407,-102.39396],["bibe","Big Bend National Park",29.33384,-103.19408],["bisc","Biscayne National Park",25.46969,-80.2183],["blca","Black Canyon of the Gunnison National Park",38.57941,-107.7437],["brca","Bryce Canyon National Park",37.5708,-112.18562],["cany","Canyonlands National Park",38.27208,-109.88316],["care","Capitol Reef National Park",38.17061,-111.14273],["cave","Carlsbad Caverns National Park",32.12007,-104.60125],["chis","Channel Islands National Park",34.01854,-119.70617],["cong","Congaree National Park",33.79406,-80.76352],["crla","Crater Lake National Park",42.94507,-122.13431],["cuva","Cuyahoga Valley National Park",41.2092,-81.56969],["deva","Death Valley National Park",36.56682,-117.1388],["dena","Denali National Park",63.32629,-150.60297],["drto","Dry Tortugas National Park",24.64575,-82.87411],["ever","Everglades National Park",25.28257,-80.95484],["gaar","Gates of the Arctic National Park",67.76226,-153.26988],["jeff","Gateway Arch National Park",38.62346,-90.17541],["glba","Glacier Bay National Park",58.82741,-136.86913],["glac","Glacier National Park",48.61886,-113.75628],["grca","Grand Canyon National Park",36.30988,-112.2997],["grte","Grand Teton National Park",43.8263,-110.68559],["grba","Great Basin National Park",38.92719,-114.24427],["grsa","Great Sand Dunes National Park",37.7669,-105.61301],["grsm","Great Smoky Mountains National Park",35.62215,-83.4981],["gumo","Guadalupe Mountains National Park",31.90686,-104.90081],["hale","Haleakala National Park",20.69943,-156.13255],["havo","Hawai'i Volcanoes National Park",19.30309,-155.23954],["hosp","Hot Springs National Park",34.52917,-93.02997],["indu","Indiana Dunes National Park",41.65959,-87.03288],["isro","Isle Royale National Park",48.03105,-88.80674],["jotr","Joshua Tree National Park",33.89934,-115.95329],["katm","Katmai National Park",58.51045,-155.08304],["kefj","Kenai Fjords National Park",59.80919,-150.24659],["kica","Kings Canyon National Park",36.87495,-118.59385],["kova","Kobuk Valley National Park",67.39617,-159.06253],["lacl","Lake Clark National Park",60.58858,-153.26187],["lavo","Lassen Volcanic National Park",40.49714,-121.40464],["maca","Mammoth Cave National Park",37.18863,-86.12032],["meve","Mesa Verde National Park",37.25354,-108.45562],["mora","Mount Rainier National Park",46.85465,-121.70644],["npsa","National Park of American Samoa",-14.24881,-169.44883],["neri","New River Gorge National Park and Preserve",37.89697,-81.04294],["noca","North Cascades National Park",48.82838,-121.35007],["olym","Olympic National Park",47.78673,-123.53426],["pefo","Petrified Forest National Park",34.93106,-109.77266],["pinn","Pinnacles National Park",36.47538,-121.17338],["redw","Redwood National Park",41.27761,-124.00446],["romo","Rocky Mountain National Park",40.35734,-105.70366],["sagu","Saguaro National Park",32.17072,-110.61844],["sequ","Sequoia National Park",36.49637,-118.56039],["shen","Shenandoah National Park",38.47243,-78.46395],["thro","Theodore Roosevelt National Park",46.95576,-103.46299],["viis","Virgin Islands National Park",18.34395,-64.73986],["voya","Voyageurs National Park",48.46568,-92.88555],["whsa","White Sands National Park",32.76477,-106.32595],["wica","Wind Cave National Park",43.57532,-103.42879],["wrst","Wrangell-St. Elias National Park",61.21559,-143.86601],["yell","Yellowstone National Park",44.58304,-110.4901],["yose","Yosemite National Park",37.84128,-119.54284],["zion","Zion National Park",37.27952,-113.04573]];
const validLocation=p=>p&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude)&&Math.abs(p.latitude)<=90&&Math.abs(p.longitude)<=180;
const rad=n=>n*Math.PI/180;
function nearestPark(location){
  if(!validLocation(location))return null;
  let best=null;
  for(const [code,name,latitude,longitude] of PARKS){
    const a=Math.sin(rad(latitude-location.latitude)/2)**2+Math.cos(rad(location.latitude))*Math.cos(rad(latitude))*Math.sin(rad(longitude-location.longitude)/2)**2;
    const miles=3958.76*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,a))));
    if(!best||miles<best.miles)best={code,name,miles,url:'https://www.nps.gov/'+code+'/index.htm'};
  }
  return best;
}
const read=(storage,key)=>{try {const value=JSON.parse(storage.getItem('grizzlyjohn:'+key)||'null');return Array.isArray(value)?value:[];}catch{return [];}};
function localDay(value){if(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value))return value;const d=new Date(value);if(!value||isNaN(d))return '';return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function dayGroups(storage,day){
  const groups=[];
  const dateOf=r=>localDay(r?.date||r?.timestamp||r?.addedAt||r?.createdAt||r?.updatedAt||r?.awardedAt);
  const forDay=key=>read(storage,key).filter(r=>r&&dateOf(r)===day);
  const join=(...parts)=>parts.filter(p=>p!==undefined&&p!==null&&p!=='').join(' · ');
  const text=v=>typeof v==='string'?v:'';
  const group=(name,items)=>{const cleaned=items.filter(Boolean);if(cleaned.length)groups.push({name,items:cleaned});};
  const time=r=>{const d=new Date(r.timestamp||r.addedAt||r.updatedAt||r.createdAt||r.date);return isNaN(d)||/^\d{4}-\d{2}-\d{2}$/.test(r.date||'')&&!r.timestamp&&!r.updatedAt?'':d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});};
  const laneNames={'express-weaving':'Express / Weaving','nascar-15mph':'NASCAR 15–20','third-cruise':'3rd / Cruise','rv-tow-mode':'RV Tow Mode','wisconsin-nice':'Wisconsin Nice'};
  group('Lane check-ins',forDay('laneCheckIns').map(r=>join(time(r),laneNames[r.laneId]||text(r.laneId),text(r.note))));
  group('Gratitude',forDay('v2:gratitudeEntries').map(r=>join(time(r),text(r.text))));
  const defs=new Map(read(storage,'v2:goldStarDefinitions').map(r=>[r.id,r.label]));
  group('Gold Stars',forDay('v2:goldStarDays').flatMap(r=>(Array.isArray(r.completedStarIds)?r.completedStarIds:[]).map(id=>defs.get(id)||'Completed Gold Star')));
  group('Feelings',forDay('v2:feelingCheckIns').map(r=>join(time(r),(Array.isArray(r.feelings)?r.feelings:[]).map(f=>typeof f==='string'?f:f?.word).filter(Boolean).join(', '),text(r.note),text(r.context))));
  group('Recovery tools',forDay('v2:guidedSkillSessions').map(r=>join(time(r),text(r.skill),text(r.feeling),(Array.isArray(r.responses)?r.responses:[]).map(x=>join(text(x.prompt),text(x.response))).filter(Boolean).join(' | '))));
  group('Quests',forDay('v2:sideQuestEvents').map(r=>join(time(r),text(r.title)||'Side quest completed')));
  group('Badges',forDay('v2:dailyBadgeAwards').map(r=>join(time(r),text(r.title)||'Gold Star Trail Day earned')));
  group('Wisdom cards',forDay('v2:reflectionCardPulls').map(r=>join(time(r),text(r.title)||text(r.cardName)||text(r.name)||text(r.cardId)||'Reflection card drawn')));
  group('Sleep',forDay('v3:health:sleepEntries').map(r=>join(Number.isFinite(r.hours)?(Math.round(r.hours*60)/60).toFixed(1)+' hours':'Sleep logged',text(r.subjectiveLabel)||text(r.quality),text(r.note))));
  group('Vitals',forDay('v3:health:vitals').map(r=>join(time(r),r.systolic!=null&&r.diastolic!=null?'BP '+r.systolic+'/'+r.diastolic:'',r.pulse!=null?'Pulse '+r.pulse:'',text(r.note))));
  group('Weight',forDay('v3:health:weightEntries').map(r=>join(time(r),r.weight!=null?r.weight+' lb':'')));
  group('Activity',forDay('v3:health:activityEntries').map(r=>join(time(r),text(r.activityType),r.durationMinutes!=null?r.durationMinutes+' min':'',text(r.intensity),text(r.note))));
  group('Medication check-ins',forDay('v3:health:medicationDays').map(r=>join(...[['morning','Morning'],['midday','Nap'],['evening','Evening']].filter(([k])=>r[k]).map(([,label])=>label+' checked'))||'Medication checklist recorded'));
  group('Meals',forDay('v3:health:mealDays').map(r=>join(...['breakfast','lunch','dinner','snacks'].filter(k=>r[k]).map(k=>k[0].toUpperCase()+k.slice(1)),text(r.note))||'Meal checklist recorded'));
  group('Body & health notes',[...forDay('v3:health:bodyFeels').map(r=>join(time(r),text(r.label),text(r.feeling),text(r.bodyFeel),text(r.value),text(r.note),text(r.text))||'Body feeling recorded'),...forDay('v3:health:notes').map(r=>join(time(r),text(r.text),text(r.severity),(Array.isArray(r.tags)?r.tags:[]).join(', ')))]);
  group('Campfire listening',forDay('listeningLog').map(r=>join(time(r),text(r.podcast),text(r.thought))));
  group('Campfire saved items',forDay('v2:campfireItems').map(r=>join(time(r),text(r.title),text(r.body)||text(r.description))));
  group('Roaming places',read(storage,'places').filter(r=>r&&(localDay(r.addedAt)===day||localDay(r.updatedAt)===day)).map(r=>join(text(r.name),text(r.state),text(r.status),text(r.memory))));
  group('Journal & recovery reflections',forDay('trailNotes').map(r=>join(time(r),text(r.title),text(r.text))));
  return groups;
}
function mountPark(doc,win,host){
  if(!host||host.dataset.initialized)return;
  host.dataset.initialized='true';
  host.innerHTML='<p id="nearbyParkName" class="nearbyParkName">Find a national park near you</p><p id="nearbyParkDistance"></p><a id="nearbyParkWebsite" class="trailBtn" href="https://www.nps.gov/findapark/index.htm" target="_blank" rel="noopener noreferrer">Find a national park ↗</a><button id="nearbyParkLocation" class="trailBtn" type="button">Use current location</button><p id="nearbyParkStatus" role="status" aria-live="polite"></p><small>Check the park’s pet rules before taking Blue.</small>';
  const q=s=>host.querySelector(s),locationKey='grizzlyjohn:weatherLocation';
  let sessionLocation=null;
  const saved=()=>{try{const p=JSON.parse(win.localStorage.getItem(locationKey)||'null');return validLocation(p)?p:null}catch{return null}};
  function render(location=sessionLocation||saved()){
    const park=nearestPark(location);
    q('#nearbyParkName').textContent=park?park.name:'Find a national park near you';
    q('#nearbyParkDistance').textContent=park?'About '+Math.round(park.miles)+' mi straight-line to the park center. Driving distance may differ.':'Save your location in Weather or use your current location.';
    q('#nearbyParkWebsite').href=park?park.url:'https://www.nps.gov/findapark/index.htm';
    q('#nearbyParkWebsite').textContent=park?'Official park website ↗':'Find a national park ↗';
    q('#nearbyParkLocation').textContent=park?'Update my location':'Use current location';
  }
  q('#nearbyParkLocation').onclick=()=>{
    if(!doc.documentElement.classList.contains('trailLaptopExtras'))return;
    const status=q('#nearbyParkStatus'),button=q('#nearbyParkLocation');
    if(!win.navigator.geolocation){status.textContent='Location is unavailable on this device. Use Find a national park instead.';return;}
    button.disabled=true;status.textContent='Finding the closest national park…';
    win.navigator.geolocation.getCurrentPosition(({coords})=>{
      button.disabled=false;
      if(!validLocation(coords)){status.textContent='Location was unavailable. Your saved location is unchanged.';return;}
      sessionLocation={latitude:Number(coords.latitude.toFixed(2)),longitude:Number(coords.longitude.toFixed(2))};
      render();
      try{win.localStorage.setItem(locationKey,JSON.stringify(sessionLocation));status.textContent='Location saved for future park and weather lookups on this device.';}catch{status.textContent='Using your current location for this session; browser storage is unavailable.';}
    },()=>{button.disabled=false;status.textContent='Location wasn’t available. Your saved location is unchanged.';},{enableHighAccuracy:false,timeout:10000,maximumAge:0});
  };
  win.addEventListener('grizzly-weather-updated',()=>{sessionLocation=null;render()});
  win.addEventListener('storage',event=>{if(event.key===locationKey){sessionLocation=null;render()}});
  doc.addEventListener('click',event=>{if(event.target.closest('[data-nav="roam"]'))render()});
  render();
}
const SKILL_GROUPS=[
 ['When emotions feel intense',['STOP','TIPP','5-4-3-2-1 Grounding','Self Soothe','IMPROVE']],
 ['When thoughts and feelings get tangled',['RAIN','Check The Facts','Opposite Action','WISE MIND','Radical Acceptance','Problem Solving']],
 ['When dealing with other people',['DEAR MAN','FAST','GIVE']],
 ['For everyday resilience',['ABC Please','Cope Ahead','How','What']]
];
function mountToolbox(doc,win){
  const holder=doc.getElementById('toolbox');if(!holder||holder.querySelector('#desktopSkillFeature'))return;
  const pair=holder.querySelector('.trailPair'),legacy=pair.firstElementChild,editor=pair.lastElementChild,input=editor.querySelector('input');
  legacy.classList.add('trailMobileToolCard');
  const feature=doc.createElement('article');feature.id='desktopSkillFeature';feature.className='card trailDesktopOnly';
  feature.innerHTML='<p class="eyebrow">JOHN’S GO-TO SKILL</p><h2>HALT</h2><p>Before reacting, check what your body and mind might need.</p><div class="desktopHaltNeeds"><div><strong>H · Hungry</strong><span>Have I had something to eat?</span></div><div><strong>A · Angry</strong><span>What am I reacting to?</span></div><div><strong>L · Lonely</strong><span>Could I reach out to someone?</span></div><div><strong>T · Tired</strong><span>Do I need a little rest?</span></div></div><div class="desktopSkillActions"><button class="trailBtn primaryTrail" id="desktopHaltCheck" type="button">Start HALT check</button><button class="trailBtn" id="desktopHaltArt" type="button">View HALT artwork</button></div><p id="desktopHaltStatus" role="status" aria-live="polite"></p>';
  pair.insertBefore(feature,legacy);
  const list=doc.createElement('section');list.id='desktopSkillLibrary';list.className='card trailDesktopOnly';
  list.innerHTML='<div class="desktopSkillHeading"><h2>All recovery tools</h2><p>Choose what fits the moment. Open any skill to read, save or share its artwork.</p></div><div id="desktopSkillGroups"></div>';
  holder.append(list);
  let selected='HALT';
  const label=doc.createElement('p');label.className='trailDesktopOnly desktopSkillContext';label.textContent='Reflect on HALT, or choose another skill below.';editor.querySelector('h2').after(label);
  function sync(){input.placeholder=doc.documentElement.classList.contains('trailLaptopExtras')?selected+' reflection':'RAIN reflection';label.textContent='Reflect on '+selected+', or choose another skill below.';}
  function select(name){selected=name;sync();}
  function originalCards(){return [...doc.querySelectorAll('#dbtCardGrid [data-dbt-index]')];}
  function open(name){const original=originalCards().find(card=>card.querySelector('strong')?.textContent.trim()===name);if(original){select(name);original.click();}}
  function build(){
    const source=originalCards();if(!source.length)return;
    const byName=new Map(source.map(card=>[card.querySelector('strong')?.textContent.trim(),card]));
    const container=list.querySelector('#desktopSkillGroups');container.replaceChildren();
    const added=new Set(['HALT']);
    function appendGroup(title,names){
      const section=doc.createElement('section'),heading=doc.createElement('h3'),grid=doc.createElement('div');heading.textContent=title;grid.className='desktopSkillGrid';section.append(heading,grid);
      for(const name of names){const card=byName.get(name);if(!card||added.has(name))continue;added.add(name);const button=doc.createElement('button');button.type='button';button.className='desktopSkillButton';const strong=doc.createElement('strong'),description=doc.createElement('span');strong.textContent=name;description.textContent=card.querySelector('.dbt-card-description')?.textContent.trim()||'Read the recovery skill.';button.append(strong,description);button.onclick=()=>open(name);grid.append(button);}
      if(grid.children.length)container.append(section);
    }
    SKILL_GROUPS.forEach(([title,names])=>appendGroup(title,names));
    appendGroup('More tools',[...byName.keys()]);
  }
  feature.querySelector('#desktopHaltCheck').onclick=()=>{select('HALT');const button=doc.getElementById('openJohnHalt');if(button)button.click();else feature.querySelector('#desktopHaltStatus').textContent='The HALT check is still loading. Try again in a moment.';};
  feature.querySelector('#desktopHaltArt').onclick=()=>open('HALT');
  doc.addEventListener('grizzly-guided-skill-saved',e=>{if(e.detail?.skill==='HALT')feature.querySelector('#desktopHaltStatus').textContent='HALT check saved to your daily history.'});
  build();sync();
  win.GrizzlyJohnDesktopLayout?.onChange(sync);
  win.addEventListener('load',()=>{if(!list.querySelector('.desktopSkillButton'))build();sync()});
}
function renderDay(doc,storage,day,host,photoStore){
  const groups=dayGroups(storage,day);
  const version=String(Number(host.dataset.dayRender||0)+1);host.dataset.dayRender=version;
  host.replaceChildren();
  if(!groups.length){const p=doc.createElement('p');p.className='journalDayEmpty';p.textContent='No dated entries yet today.';host.append(p);}
  for(const group of groups){const section=doc.createElement('section'),heading=doc.createElement('h3'),list=doc.createElement('ul');heading.textContent=group.name;for(const text of group.items){const li=doc.createElement('li');li.textContent=text;list.append(li)}section.append(heading,list);host.append(section)}
  if(photoStore?.list)Promise.resolve(photoStore.list()).then(photos=>{
    if(host.dataset.dayRender!==version)return;
    const titles=photos.filter(p=>localDay(p.createdAt)===day).map(p=>p.title).filter(Boolean);
    if(!titles.length)return;
    host.querySelector('.journalDayEmpty')?.remove();
    const section=doc.createElement('section'),heading=doc.createElement('h3'),list=doc.createElement('ul');heading.textContent='Photographed reflections';for(const title of titles){const li=doc.createElement('li');li.textContent=title;list.append(li)}section.append(heading,list);host.append(section);
  }).catch(()=>{});
}
const api={PARKS,nearestPark,dayGroups,localDay,mountPark,mountToolbox,renderDay};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GrizzlyJohnDesktopExtras=api;
})(typeof window!=='undefined'?window:globalThis);
