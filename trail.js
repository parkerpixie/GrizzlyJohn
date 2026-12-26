document.addEventListener('DOMContentLoaded',()=>{
  const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
  const esc=s=>String(s??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
  const key=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const today=()=>key(new Date()), date=s=>new Date(s+'T12:00:00');
  const read=(k,def=[])=>JSON.parse(localStorage.getItem('grizzlyjohn:'+k)??JSON.stringify(def));
  const write=(k,v)=>{try{localStorage.setItem('grizzlyjohn:'+k,JSON.stringify(v));return true}catch{alert('Could not save. Keep this screen open and check available storage.');return false}};
  const wide=window.GrizzlyJohnDesktopLayout || {matches:()=>window.matchMedia('(min-width:950px)').matches,onChange:fn=>window.matchMedia('(min-width:950px)').addEventListener('change',fn)};
  const journalOnLaptop=wide.desktopDevice ?? wide.matches();
  document.documentElement.classList.toggle('trailJournalLaptop',journalOnLaptop);
  // Mirror the actual phone's primary tabs, then append secondary destinations.
  const primaryNav=all('.bottom-nav [data-nav]').map(button=>[button.dataset.nav,(button.querySelector('small')?.textContent || button.textContent).trim()]);
  const phoneShortcuts=[['days','My Days'],['toolbox','Toolbox'],['night','Sleep']];
  const nav=[...primaryNav,...phoneShortcuts,['health','Health'],['sync','OneDrive']].filter(([id],index,list)=>list.findIndex(([key])=>key===id)===index);
  const journalNav=journalOnLaptop?[['journal','Journal']]:[];
  const link=(id,label,cls='')=>'<button class="trailBtn '+cls+'" data-nav="'+id+'">'+label+'</button>';
  const art=(n,alt='Grizz and Blue')=>'<img class="trailArt" src="graphics/GrizzlyJohn%20Blue%200'+n+'.png" alt="'+alt+'">';
  const panel=(id,title,markup)=>$('main').insertAdjacentHTML('beforeend','<section class="screen trailScreen" id="'+id+'" data-screen><p class="eyebrow">GRIZZLYJOHN &nbsp; / &nbsp; FIELD GUIDE</p><h1>'+title+'</h1>'+markup+'</section>');
  $('.app-shell').insertAdjacentHTML('afterbegin','<aside id="trailRail"><div><img src="GrizzlyJohn%20App%20Icon.png" alt="">GrizzlyJohn</div>'+nav.map(([id,s])=>link(id,s)).join('')+'<button class="trailBtn" id="trailSettings">Settings</button><button class="trailBtn" id="trailText">A+ Larger text</button>'+journalNav.map(([id,label])=>link(id,label)).join('')+'</aside>');
  $('.topbar').insertAdjacentHTML('beforeend','<div id="trailActions"><button class="trailBtn" id="jumpStars">Gold Stars</button><button class="trailBtn" id="jumpLane">Choose lane</button>'+link('sync','OneDrive')+'<button id="trailInstall" class="trailBtn">Laptop setup</button></div>');
  $('#trailSettings').onclick=()=>$('#settingsButton').click();
  function scale(on){document.documentElement.classList.toggle('trailBig',on);$('#trailText').textContent=on?'A− Standard text':'A+ Larger text'}
  scale(localStorage.trailLarge==='yes');
  $('#trailText').onclick=()=>{localStorage.trailLarge=localStorage.trailLarge==='yes'?'no':'yes';scale(localStorage.trailLarge==='yes')};
  document.body.insertAdjacentHTML('beforeend','<dialog id="trailGuide"><h2>Park Grizz on your laptop</h2><p>Open grizzlyjohn.netlify.app in your usual Microsoft Edge profile. Press <b>Ctrl + D</b>, then choose <b>Done</b> to keep a favorite.</p><p>For an app icon, open the Edge menu (…) and look for <b>Apps → Install this site as an app</b>. Apps may be under More tools. Select Install, then Pin to taskbar if offered.</p><p>Use the same Edge profile every time. Open OneDrive in GrizzlyJohn to link your phone once.</p><button class="trailBtn">Got it</button></dialog>');
  $('#trailInstall').onclick=()=>$('#trailGuide').showModal();$('#trailGuide button').onclick=()=>$('#trailGuide').close();
  
  // Keep the original phone dashboard order. Move existing nodes only for the wide layout.
  const hero=$('.home-hero-v2'), home=$('#today'), greeting=$('#dynamicGreetingSub');
  const weeklyLabel='Your day at a glance.';
  let mobileGreeting=greeting.textContent;
  hero.insertAdjacentHTML('afterend','<div id="trailColumns"><div id="trailLeft"></div><div id="trailRight"></div></div>');
  const columns=$('#trailColumns'), left=$('#trailLeft'), right=$('#trailRight');
  const movable=['.gold-stars-card','.gratitude-card','.daily-meetings','#weatherCard','.keep-close-section','.today-so-far'].map(selector=>{
    const node=$(selector), anchor=document.createComment('Original mobile card position');
    node.before(anchor);return {node,anchor};
  });
  home.append(Object.assign(document.createElement('div'),{id:'trailShort',innerHTML:[...phoneShortcuts,...journalNav].map(([id,l])=>link(id,l)).join('')}));
  home.insertAdjacentHTML('beforeend','<details id="trailWeek"><summary>Weekly progress</summary><div id="trailCharts"></div></details>');
  const week=$('#trailWeek'), charts=$('#trailCharts');
  const starHint=Object.assign(document.createElement('p'),{id:'trailStarHint',textContent:'Check a box to give yourself a star.'});
  const checklist=$('#goldStarChecklist');
  checklist.before(starHint);
  checklist.insertAdjacentHTML('afterend','<div id="trailStarControls"><button class="trailBtn" id="trailExpandStars" type="button" aria-expanded="false" aria-controls="goldStarChecklist">Show all stars</button></div>');
  $('#trailExpandStars').onclick=()=>{
    const expanded=checklist.classList.toggle('trailStarsExpanded');
    $('#trailExpandStars').setAttribute('aria-expanded',String(expanded));
    $('#trailExpandStars').textContent=expanded?'Show compact list':'Show all stars';
  };
  $('#jumpLane').onclick=()=>window.GrizzlyJohnLanes?.openLaneChooser();
  $('#jumpStars').onclick=()=>{
    $('#trailRail [data-nav=today]').click();
    setTimeout(()=>$('.gold-stars-card').scrollIntoView({block:'start'}),320);
  };
  function placeLane(){
    const lane=$('#todayLaneCard'),weather=$('#weatherCard');
    if(!lane)return;
    if(wide.matches()){if(lane.parentNode!==right)right.prepend(lane)}
    else if(lane.previousElementSibling!==weather)weather.after(lane);
  }
  function layout(){
    document.documentElement.classList.toggle('trailDesktop',wide.matches());
    document.documentElement.classList.toggle('trailLaptopExtras',journalOnLaptop&&wide.matches());
    if(wide.matches()){
      if(greeting.textContent!==weeklyLabel)mobileGreeting=greeting.textContent;
      greeting.textContent=weeklyLabel;
      hero.after(movable[2].node);
      const shortcuts=home.querySelector('.trailSectionNav');
      if(shortcuts){movable[2].node.after(shortcuts);shortcuts.after(columns)}
      else movable[2].node.after(columns);
      left.append(movable[0].node,movable[1].node);
      right.append(movable[3].node,movable[4].node,movable[5].node);
      columns.after(charts);
      $('#trailRail').insertBefore($('#trailInstall'),$('#trailRail [data-nav=journal]')||null);
    }else{
      if(greeting.textContent===weeklyLabel)greeting.textContent=mobileGreeting;
      for(const {node,anchor} of movable)anchor.after(node);
      $('#trailActions').append($('#trailInstall'));
      week.append(charts);
      week.open=false;
    }
    placeLane();
    const daypack=$('#roam .trailPack');
    if(daypack){
      if(wide.matches())$('#roam').prepend(daypack);
      else $('#roam').append(daypack);
    }
  }
  layout();
  wide.onChange(layout);
  // Local navigation for long desktop sections. Existing cards stay mounted, so
  // current forms, navigation, phone ordering and recorded history are unchanged.
  const dashboardLinks={
    today:[['Gold stars','.gold-stars-card'],['Choose lane','#todayLaneCard'],['Weather','#weatherCard'],['Readings','.keep-close-section'],['Weekly progress','#trailCharts'],['Gratitude','.gratitude-card']],
    quest:[['Pick a quest','#questCategoryPicker'],['My quests','#myQuests'],['Trail badges','#questTrailBadges']],
    roam:[['Packing list','.trailPack'],['Park passport','#nationalParkPassport'],['Saved places','#johnRoamingList'],['Trailhead tools','#roamV2Hub']],
    listen:[['Podcasts','#podcastEditor'],['John’s reflections','#johnReflectionsEntry'],['Saved Campfire items','.saved-campfire'],['Add to Campfire','.campfire-add-launch']],
    wisdom:[['Wisdom shelf','.john-wisdom-shelf'],['Toolbox','#dbtToolbox'],['Wisdom cards','#wisdomGrid']]
  };
  Object.entries(dashboardLinks).forEach(([id,items])=>{
    const screen=$('#'+id);if(!screen)return;
    const shortcuts=document.createElement('nav');shortcuts.className='trailSectionNav';shortcuts.setAttribute('aria-label','On this page');
    items.forEach(([label,selector])=>{
      const button=document.createElement('button');button.className='trailBtn';button.type='button';button.textContent=label;
      button.addEventListener('click',()=>{const target=screen.querySelector(selector);if(target&&!target.hidden)target.scrollIntoView({block:'start',behavior:'smooth'});});
      shortcuts.append(button);
    });
    if(id==='today')movable[2].node.after(shortcuts);else (screen.querySelector('.screen-intro')||screen.firstElementChild).after(shortcuts);
  });
  window.addEventListener('load',placeLane);
  function chart(){
    $('#jumpStars').textContent='★ '+all('#goldStarChecklist input:checked').length+' / '+all('#goldStarChecklist input').length+' stars';
    const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()+i-6);return key(d)});
    const stars=read('v2:goldStarDays'),sleep=read('v3:health:sleepEntries'),lanes=read('laneCheckIns');
    const series=(label,values,unit,id,color)=>{
      const max=Math.max(1,...values),total=values.reduce((a,v)=>a+(v||0),0);
      const count=values.filter(v=>v!=null).length;
      const summary=unit==='h'?(count?(total/count).toFixed(1)+' h avg':'No nights'):total+' total';
      return '<button class="trailGraph" style="--series:'+color+'" data-nav="'+id+'"><strong>'+label+'<span>'+summary+'</span></strong><div>'+values.map((v,i)=>'<div title="'+days[i]+'"><b>'+(v==null?'–':Number(v.toFixed(1)))+'</b><i style="--fraction:'+((v||0)/max)+'"></i>'+date(days[i]).toLocaleDateString('en-US',{weekday:'short'})+'</div>').join('')+'</div></button>';
    };
    $('#trailCharts').innerHTML=series('Gold Stars',days.map(d=>stars.find(s=>s.date===d)?.completedStarIds?.length||0),'','days','#ce8a21')+series('Sleep • hours',days.map(d=>sleep.find(s=>s.date===d)?.hours??null),'h','night','#39766a')+series('Lane check-ins',days.map(d=>lanes.filter(l=>l.date===d).length),'','days','#b05435');
    if(wide.matches()){if(greeting.textContent!==weeklyLabel)mobileGreeting=greeting.textContent;greeting.textContent=weeklyLabel}
  }
  function refresh(){try{chart()}catch{$('#trailCharts').textContent='Some history could not be read. Your saved entries are unchanged.'}}
  refresh();new MutationObserver(refresh).observe($('#goldStarChecklist'),{childList:true});
  window.addEventListener('grizzlyjohn:lane-saved',refresh);
  panel('days','My Days','<div class="trailPair"><article class="card" id="trailCal"></article><article class="card" id="trailDay"></article></div>');
  let selected=today();
  function renderDays(){
    const d=date(selected), y=d.getFullYear(),m=d.getMonth(),start=new Date(y,m,1);
    const records={};
    function add(day,text){(records[day]??=[]).push(text)}
    const time=e=>e.timestamp?new Date(e.timestamp).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})+' · ':'';
    for(const x of read('laneCheckIns'))add(x.date,time(x)+({'express-weaving':'Express / Weaving','nascar-15mph':'NASCAR 15–20','third-cruise':'3rd / Cruise','rv-tow-mode':'RV Tow Mode','wisconsin-nice':'Wisconsin Nice'}[x.laneId]||x.laneId)+(x.note?' · '+x.note:''));
    for(const x of read('v2:gratitudeEntries'))add(x.date,time(x)+'Gratitude · '+x.text);
    for(const x of read('v2:feelingCheckIns'))add(x.date,time(x)+'Feelings · '+(x.feelings||[]).map(f=>f.word||f).join(', '));
    for(const x of read('v3:health:sleepEntries'))add(x.date,'Sleep · '+Math.round(x.hours*10)/10+' h · '+(x.subjectiveLabel||x.quality));
    for(const x of read('trailNotes'))add(x.date,time(x)+x.title+' · '+x.text);
    if(journalOnLaptop&&wide.matches())for(const x of read('v2:guidedSkillSessions'))add(x.date,time(x)+'Recovery tool · '+x.skill+' · '+(x.feeling||'')+(x.responses?.length?' · '+x.responses.map(r=>r.response).join(' · '):''));
    const defs=read('v2:goldStarDefinitions'),stars={};
    for(const x of read('v2:goldStarDays'))if(x.completedStarIds?.length){
      stars[x.date]=true;add(x.date,'★ '+x.completedStarIds.map(id=>defs.find(z=>z.id===id)?.label||'Gold Star').join(' · '))}
    let cal='<div class="trailLine"><button class="trailBtn" data-month="-1">Prev</button><h2>'+d.toLocaleDateString('en-US',{month:'long',year:'numeric'})+'</h2><button class="trailBtn" data-month="1">Next</button></div><div class="trailDates">'+[...'SMTWTFS'].map(c=>'<b>'+c+'</b>').join('')+'<div></div>'.repeat(start.getDay());
    for(let i=1;i<=new Date(y,m+1,0).getDate();i++){
      const k=key(new Date(y,m,i));
      cal+='<button data-day="'+k+'" aria-pressed="'+(k===selected)+'">'+i+'<small>'+(records[k]?'● ':'')+(stars[k]?'★':'')+'</small></button>';
    }
    $('#trailCal').innerHTML=cal+'</div><p>● Activity &nbsp; ★ Stars</p><button class="trailBtn" data-day="'+today()+'">Back to today</button>';
    $('#trailDay').innerHTML='<h2>'+d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})+'</h2>'+(records[selected]||['No entries for this day.']).map(x=>'<p class="trailRecord">'+esc(x)+'</p>').join('')+(journalOnLaptop?link('journal','Open journal')+' ':'')+link('night','Sleep log');
  }
  $('#trailCal').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=date(selected);selected=b.dataset.day||key(new Date(d.getFullYear(),d.getMonth()+Number(b.dataset.month),1));renderDays()};
  function editor(id,title,placeholder,extra){
    panel(id,title,'<div class="trailPair">'+extra+'<article class="card"><h2>'+(id==='journal'?'My trail journal':'What am I noticing?')+'</h2><label>Title<input maxlength="100" placeholder="'+placeholder+'"></label><label>Your thoughts<textarea rows="8" maxlength="12000" placeholder="Write a little or a lot…"></textarea></label><button class="trailBtn primaryTrail">Save to My Days</button><p role="status"></p>'+link('days','Open My Days')+'</article></div>');
    const holder=$('#'+id),input=holder.querySelector('input'),area=holder.querySelector('textarea'),msg=holder.querySelector('[role=status]'),k='trailDraft-'+id;
    msg.classList.add('trailEditorStatus');
    const draft=read(k,{});input.value=draft.title||'';area.value=draft.text||'';
    holder.oninput=()=>{if(write(k,{title:input.value,text:area.value}))msg.textContent='Draft saved on this device.'};
    holder.querySelector('.primaryTrail').onclick=()=>{
      if(!area.value.trim()){msg.textContent='Write a thought first.';return}
      const entry={id:crypto.randomUUID(),date:today(),timestamp:new Date().toISOString(),title:input.value.trim()||input.placeholder||placeholder,text:area.value.trim()};
      if(write('trailNotes',[entry,...read('trailNotes')])){
        localStorage.removeItem('grizzlyjohn:'+k);input.value=area.value='';selected=today();msg.textContent='Saved to My Days.';alongside();
      }
    };
  }
  function alongside(){
    const holder=$('#trailAlong');if(!holder)return;
    const wasOpen=holder.querySelector('#journalDayDetails')?.open||false;
    if(!journalOnLaptop||!window.GrizzlyJohnDesktopExtras){holder.innerHTML=art(3)+'<h2>Alongside this entry</h2>'+link('days','See the day');return;}
    if(!holder.querySelector('#journalDayDetails')){
      holder.innerHTML='<div class="journalDayHeader">'+art(3)+'<div><h2>Alongside this entry</h2><p>Look back at today without leaving your journal.</p></div></div><details id="journalDayDetails"><summary>See my day</summary><div id="journalDayEntries"></div></details>';
      holder.querySelector('#journalDayDetails').addEventListener('toggle',()=>{if(holder.querySelector('#journalDayDetails').open)window.GrizzlyJohnDesktopExtras.renderDay(document,localStorage,today(),holder.querySelector('#journalDayEntries'),window.GJReflectionPhotos?.store);});
    }
    if(wasOpen)holder.querySelector('#journalDayDetails').open=true;
    window.GrizzlyJohnDesktopExtras.renderDay(document,localStorage,today(),holder.querySelector('#journalDayEntries'),window.GJReflectionPhotos?.store);
  }
  editor('journal','Journal','A walk with Blue','<article class="card" id="trailAlong"></article>');
  editor('toolbox','My recovery toolbox','RAIN reflection','<article class="card"><h2>RAIN</h2><p>Recognize · Allow · Investigate · Nurture</p><img id="rainSmall" src="RAIN%20Skill.png" alt="RAIN skill"><button class="trailBtn" id="rainExpand">Enlarge artwork</button> <button class="trailBtn" id="trailAllTools">All recovery tools</button> '+link('wisdom','Wisdom & breathing')+'</article>');
  document.body.insertAdjacentHTML('beforeend','<dialog id="rainLarge"><button class="trailBtn">Close artwork</button><img src="RAIN%20Skill.png" alt="RAIN skill"></dialog>');
  $('#trailAllTools').onclick=()=>{
    $('#trailRail [data-nav=wisdom]').click();
    $('#dbtToolbox').hidden=false;
    setTimeout(()=>$('#dbtToolbox').scrollIntoView({block:'start'}),380);
  };
  $('#rainExpand').onclick=()=>$('#rainLarge').showModal();$('#rainLarge button').onclick=()=>$('#rainLarge').close();
  panel('night','How did you sleep?','<div class="trailPair"><div id="trailSleep"></div><div><article class="card" id="nightStory"></article>'+link('health','Open Health')+'</div></div>');
  function night(){
    const item=read('v3:health:sleepEntries').sort((a,b)=>b.date.localeCompare(a.date))[0];
    const fmt=n=>Math.floor(n/60)+' h '+n%60+' min',clock=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
    $('#nightStory').innerHTML=art(5)+'<h2>Last recorded night</h2>'+(item?'<p>'+esc(item.date)+' · '+fmt(Math.round(item.hours*60))+' asleep</p><strong>'+esc(item.subjectiveLabel||item.quality)+'</strong>'+(item.stretches||[]).map((s,i,a)=>(i?'<p>Awake · '+Math.round((Date.parse(s.startedAt)-Date.parse(a[i-1].endedAt))/60000)+' min</p>':'')+'<p class="trailRecord">'+clock(s.startedAt)+' – '+clock(s.endedAt)+(s.note?' · '+esc(s.note):'')+'</p>').join(''):'<p>Finish a night to see your sleep stretches and time awake here.</p>');
  }
  $('#roam').insertAdjacentHTML('afterbegin','<article class="card trailPack"><div><p class="eyebrow">ROAMING WITH BLUE</p><h2><span class="trailMobileOnly">My desert daypack</span><span class="trailDesktopOnly">My daypack</span></h2><div id="packItems"></div><strong id="packTotal"></strong><form id="packAddForm"><label for="packNewItem">Add to packing list</label><div class="trailPackAdd"><input id="packNewItem" type="text" maxlength="100" placeholder="e.g. First-aid kit" required><button class="trailBtn" type="submit">Add item</button></div></form><p id="packStatus" role="status" aria-live="polite"></p></div><div>'+art(2)+'<h2>A day out with Blue</h2><p class="trailMobileOnly">Saguaro National Park · Arizona</p><a class="trailMobileOnly" href="https://www.nps.gov/sagu/planyourvisit/pets.htm" target="_blank" rel="noopener">Check the park’s pet rules</a><div id="desktopNearbyPark" class="trailDesktopOnly"></div></div></article>');
  if(!wide.matches())$('#roam').append($('#roam .trailPack'));
  // Custom definitions and removal flags are independent boolean records in the
  // existing trailPack map. Older clients preserve unfamiliar keys, and the
  // existing OneDrive merge handles each item/flag independently.
  const packingList = (()=>{
    const defaults=['Water bottles','Trail map','Binoculars','Blue’s travel bowl'];
    function list(data){
      const items=defaults.map((label,i)=>({id:String(i),label}));
      for(const [marker,present] of Object.entries(data)){
        const match=marker.match(/^item:(gear-[a-f0-9-]{36}):(.+)$/);
        if(!present||!match)continue;
        try{items.push({id:match[1],label:decodeURIComponent(match[2])})}catch{}
      }
      return items.map(item=>({...item,packed:!!data[item.id],removed:!!data['removed:'+item.id]}));
    }
    function add(data,label,id){
      label=label.trim();
      if(!label||label.length>100)return {error:'Enter an item name (up to 100 characters).'};
      const already=list(data).find(item=>item.label.toLowerCase()===label.toLowerCase());
      if(already)return {error:already.removed?'This item is under Removed items. Restore it there.':'That item is already on your list.'};
      return {data:{...data,['item:'+id+':'+encodeURIComponent(label)]:true}};
    }
    function set(data,id,action,checked){
      if(!list(data).some(item=>item.id===id))return data;
      const next={...data};
      if(action==='remove')next['removed:'+id]=true;
      else if(action==='restore')delete next['removed:'+id];
      else if(action==='check')next[id]=!!checked;
      return next;
    }
    return {list,add,set};
  })();
  function pack(){
    const data=read('trailPack',{}),items=packingList.list(data),active=items.filter(item=>!item.removed),removed=items.filter(item=>item.removed);
    const wasOpen=$('#packRemoved')?.open;
    $('#packItems').innerHTML=active.map(item=>'<div class="trailPackRow"><label><input type="checkbox" data-pack="'+esc(item.id)+'" '+(item.packed?'checked':'')+'><span>'+esc(item.label)+'</span></label><button class="trailBtn packRemove" type="button" data-pack-remove="'+esc(item.id)+'" aria-label="Remove '+esc(item.label)+'">Remove</button></div>').join('')+(active.length?'':'<p>Your packing list is empty. Add an item below.</p>')+(removed.length?'<details id="packRemoved" '+(wasOpen?'open':'')+'><summary>Removed items ('+removed.length+')</summary>'+removed.map(item=>'<div class="trailPackRow"><span>'+esc(item.label)+'</span><button class="trailBtn packRemove" type="button" data-pack-restore="'+esc(item.id)+'">Restore</button></div>').join('')+'</details>':'');
    $('#packTotal').textContent=active.filter(item=>item.packed).length+' of '+active.length+' packed';
  }
  $('#packAddForm').onsubmit=e=>{
    e.preventDefault();const input=$('#packNewItem'),data=read('trailPack',{}),result=packingList.add(data,input.value,'gear-'+crypto.randomUUID());
    if(result.error){$('#packStatus').textContent=result.error;return}
    if(write('trailPack',result.data)){input.value='';$('#packStatus').textContent='Item added.';pack()}
  };
  $('#packItems').onchange=e=>{
    if(!e.target.matches('input[data-pack]'))return;
    if(write('trailPack',packingList.set(read('trailPack',{}),e.target.dataset.pack,'check',e.target.checked)))pack();
  };
  $('#packItems').onclick=e=>{
    const button=e.target.closest('[data-pack-remove],[data-pack-restore]');if(!button)return;
    const remove=button.hasAttribute('data-pack-remove'),id=remove?button.dataset.packRemove:button.dataset.packRestore;
    if(write('trailPack',packingList.set(read('trailPack',{}),id,remove?'remove':'restore'))){pack();$('#packStatus').textContent=remove?'Item removed. You can restore it below the list.':'Item restored.'}
  };
  pack();
  if(journalOnLaptop){
    window.GrizzlyJohnDesktopExtras?.mountPark(document,window,$('#desktopNearbyPark'));
    window.GrizzlyJohnDesktopExtras?.mountToolbox(document,window);
  }
  document.addEventListener('click',event=>{
    const id=event.target.closest('[data-nav]')?.dataset.nav;
    if(!id)return;
    all('#trailRail [data-nav]').forEach(b=>b.classList.toggle('here',b.dataset.nav===id));
    if(id==='days')renderDays();
    if(id==='journal')alongside();
    if(id==='roam')pack();
    const sleep=$('#sleepTrackerCard');
    if(id==='night'){if(sleep)$('#trailSleep').append(sleep);night()}
    else if(sleep&&$('#trailSleep').contains(sleep))$('#sleepAnchor').after(sleep);
    if(id==='today')refresh();
  });
  function syncRailSelection(){
    const active=$('.screen.is-active')?.id;
    all('#trailRail [data-nav]').forEach(b=>{const current=b.dataset.nav===active;b.classList.toggle('here',current);if(current)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  }
  syncRailSelection();
  const railObserver=new MutationObserver(syncRailSelection);
  all('[data-screen]').forEach(screen=>railObserver.observe(screen,{attributes:true,attributeFilter:['class']}));
  document.addEventListener('grizzly-guided-skill-saved',()=>{if(wide.matches()){if($('#days').classList.contains('is-active'))renderDays();if($('#journal').classList.contains('is-active'))alongside();}});
  window.addEventListener('gj-drive-applied',()=>{
    for(const id of ['journal','toolbox']){
      const draft=read('trailDraft-'+id,{});
      $('#'+id+' input').value=draft.title||'';
      $('#'+id+' textarea').value=draft.text||'';
      $('#'+id+' .trailEditorStatus').textContent='';
    }
    refresh();renderDays();alongside();pack();night();
    window.GrizzlyJohnLanes?.redraw?.();
    window.GrizzlyJohnHealthUIV3?.render?.();
    window.GrizzlyJohnMyDays?.refresh?.(today());
  });
  function hookSleep(){
    const el=$('#sleepTrackerCard');if(!el)return;
    el.insertAdjacentHTML('beforebegin','<div id="sleepAnchor" hidden></div>');
    new MutationObserver(()=>{refresh();if($('#night').classList.contains('is-active'))night()}).observe(el,{childList:true});
  }
  window.addEventListener('load',hookSleep);
});
