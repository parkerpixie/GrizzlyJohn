// Run with the app served on loopback; no live account or personal data is used.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:1366,height:768},serviceWorkers:'block',timezoneId:'America/Chicago',userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0'});
  await context.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:8765')?route.continue():route.abort());
  const page=await context.newPage();page.on('pageerror',e=>console.log('page error:',e.message));
  await page.goto('http://127.0.0.1:8765',{waitUntil:'domcontentloaded'});
  await page.locator('#trailRail').waitFor();await page.locator('#breneReflectionCard').waitFor();
  await page.evaluate(()=>{const api=window.GrizzlyJohnStorageV2;for(let i=0;i<34;i++)api.goldStars.add(['Notice the first thought without reacting','Take Blue outside and enjoy the fresh air','Make time for a meeting today','Keep both thoughts to myself'][i%4]+' '+(i+1));localStorage.trailLarge='yes';});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#goldStarChecklist input').first().waitFor();assert.equal(await page.locator('#goldStarChecklist input').count(),34);
  await page.locator('#goldStarChecklist input').first().check();
  const original=await page.evaluate(()=>localStorage.getItem('grizzlyjohn:v2:goldStarDefinitions'));
  await page.locator('#trailExpandStars').click();assert.equal(await page.locator('#trailExpandStars').getAttribute('aria-expanded'),'true');
  await page.locator('#trailExpandStars').click();
  for(const width of [1440,1366,1100,1024,820,640]){
   await page.setViewportSize({width,height:768});
   await page.waitForTimeout(200);
   const result=await page.evaluate(()=>{
    const q=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
    const overflow=el=>el.scrollWidth>el.clientWidth+2;
    const buttons=all('#trailRight .reflection-pair .button');
    const textFits=el=>{const r=el.getBoundingClientRect();return r.width>=75 && r.height<150 && !overflow(el)};
    return {desktop:document.documentElement.classList.contains('trailDesktop'),pageOverflow:document.documentElement.scrollWidth>innerWidth+2,
      laneOverflow:overflow(q('.lane-home-strip')),laneLabels:all('.lane-mini-choice>span').map(el=>({text:el.innerText,fit:!overflow(el),width:el.clientWidth})),
      reflectionButtons:buttons.map(el=>({text:el.innerText,fit:textFits(el),width:el.clientWidth,height:el.clientHeight})),
      stars:all('#goldStarChecklist input').length,meetingAboveStars:q('.daily-meetings').getBoundingClientRect().top<q('.gold-stars-card').getBoundingClientRect().top,
      checklistScrollable:q('#goldStarChecklist').scrollHeight>q('#goldStarChecklist').clientHeight};
   });
   console.log(width,JSON.stringify(result));assert.ok(result.desktop&&result.meetingAboveStars&&result.checklistScrollable&&result.stars===34);assert.ok(!result.pageOverflow&&!result.laneOverflow);assert.ok(result.laneLabels.length===5&&result.laneLabels.every(x=>x.fit));assert.ok(result.reflectionButtons.length===2&&result.reflectionButtons.every(x=>x.fit));
   if(width===1024||width===1366){await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'/tmp/gj-desktop-'+width+'.png'});await page.locator('.keep-close-section').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/gj-readings-'+width+'.png'});}
  }
  await page.setViewportSize({width:1280,height:800});
  await page.locator('#trailRail [data-nav=quest]').click();await page.locator('#newPersonalQuest').click();
  await page.locator('#personalQuestTitle').fill('Test quest for isolated QA');await page.locator('#personalQuestDescription').fill('A sample, not John’s data');await page.locator('#personalQuestForm button[type=submit]').click();
  await page.locator('#personalQuestList').getByText('Test quest for isolated QA').waitFor();
  console.log('Quest controls:',await page.locator('#personalQuestList').innerText());await page.screenshot({path:'/tmp/gj-quest.png'});
  for(const id of ['roam','listen','wisdom','health','days','night','toolbox','journal','sync']){
   await page.locator('#trailRail [data-nav='+id+']').click();await page.waitForTimeout(150);
   const metrics=await page.evaluate(id=>({active:document.getElementById(id).classList.contains('is-active'),overflow:document.documentElement.scrollWidth>innerWidth+2}),id);
   console.log(id,metrics);assert.ok(metrics.active&&!metrics.overflow);
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem('grizzlyjohn:v2:goldStarDefinitions')),original);
  await page.setViewportSize({width:390,height:844});await page.locator('.bottom-nav [data-nav=today]').click();assert.equal(await page.locator('#trailRail').isVisible(),false);assert.equal(await page.locator('#trailStarControls').isVisible(),false);assert.equal(await page.locator('#goldStarChecklist input').count(),34);
  console.log('PASS: responsive dashboard, 34 retained stars, reading and lane widths, meetings, custom quest, desktop page navigation, mobile fallback');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
