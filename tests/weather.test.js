'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const KEY = 'grizzlyjohn:weatherLocation';
const original = {latitude:43,longitude:-89};
const places = [
 {name:'Springfield',admin1:'Illinois',country:'United States',latitude:39.7817,longitude:-89.6501},
 {name:'Springfield',admin1:'Missouri',country:'United States',latitude:37.2153,longitude:-93.2982}
];
function setup({denied=false, failed=false, storageFails=false, partial=false, saved=null, noGeo=false, searchFails=false, matches=places}={}) {
 const nodes={},events=[],requests=[],writes=[];let geoOptions,geoCalls=0,forecastFails=failed;
 const store=new Map(saved?[[KEY,JSON.stringify(saved)],['grizzlyjohn:stars','unchanged']]:[]);
 function node(){return {hidden:true,textContent:'',innerHTML:'',value:'',children:[],classList:{toggle(){}},addEventListener(event,fn){this[event]=fn},insertAdjacentHTML(){},setAttribute(){},focus(){},appendChild(child){this.children.push(child)}}}
 const document={getElementById(id){return nodes[id] ||= node()},createElement:node};
 const fixture={current:{time:'2026-10-01T12:15',temperature_2m:68,apparent_temperature:67,weather_code:2,wind_speed_10m:8},daily:{time:['2026-10-01','2026-10-02','2026-10-03','2026-10-04','2026-10-05','2026-10-06'],temperature_2m_max:[72,73,74,75,76,77],temperature_2m_min:[50,51,52,53,54,55],precipitation_probability_max:[10,20,30,40,50,60],weather_code:[2,3,61,0,1,2]},hourly:{time:['2026-10-01T11:00','2026-10-01T13:00','2026-10-01T23:00','2026-10-02T00:00'],temperature_2m:[68,69,60,50],weather_code:[2,3,61,0],precipitation_probability:[0,15,30,0]}};
 const context={document,URLSearchParams,AbortController,setTimeout,clearTimeout,CustomEvent:class {constructor(type,init){this.type=type;this.detail=init.detail}},window:{dispatchEvent(e){events.push(e)}},localStorage:{getItem(key){if(storageFails)throw Error();return store.get(key)||null},setItem(key,value){if(storageFails)throw Error();writes.push(key);store.set(key,value)}},navigator:noGeo?{}:{geolocation:{getCurrentPosition(ok,error,options){geoCalls++;geoOptions=options;if(denied)error({code:1});else ok({coords:{latitude:43,longitude:-89}})}}},fetch:async value=>{requests.push(value);if(value.includes('geocoding-api'))return {ok:!searchFails,json:async()=>({results:matches})};return {ok:!forecastFails,json:async()=>partial?{current:fixture.current}:fixture}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../weather.js'),'utf8'),context);
 const tick=()=>new Promise(resolve=>setImmediate(resolve));
 return {nodes,events,requests,writes,store,tick,getUrl:()=>requests.at(-1),geoOptions:()=>geoOptions,geoCalls:()=>geoCalls,failForecast(){forecastFails=true},async load(){nodes.loadWeather.click();await tick()},async search(name){nodes.weatherLocationQuery.value=name;await nodes.weatherLocationForm.submit({preventDefault(){}})},async save(index){nodes.weatherLocationChoice.value=String(index);nodes.weatherLocationSave.click();await tick()}};
}
test('existing weather request provides current conditions, local remaining hours and five future days',async()=>{
 const app=setup();await app.load();const params=new URL(app.getUrl()).searchParams;
 assert.equal(params.get('forecast_days'),'6');assert.equal(params.get('timezone'),'auto');assert.match(params.get('hourly'),/precipitation_probability/);
 assert.equal(app.nodes.weatherTemp.textContent,'68°');assert.equal(app.nodes.weatherForecast.hidden,false);
 assert.equal((app.nodes.weatherDaily.innerHTML.match(/class="weather-day"/g)||[]).length,5);
 assert.equal((app.nodes.weatherHourly.innerHTML.match(/class="weather-hour"/g)||[]).length,2);
 assert.match(app.nodes.weatherHourly.innerHTML,/1 PM/);assert.doesNotMatch(app.nodes.weatherHourly.innerHTML,/11 AM/);
 assert.equal(app.events[0].type,'grizzly-weather-updated');assert.equal(app.events[0].detail.temp,68);
 assert.equal(app.geoOptions().maximumAge,0);
});
test('weather handles API failure, denied location, absent forecasts and blocked preferences',async()=>{
 const failed=setup({failed:true});await failed.load();assert.match(failed.nodes.weatherStatus.textContent,/unavailable/);assert.equal(failed.nodes.loadWeather.disabled,false);
 const denied=setup({denied:true});await denied.load();assert.equal(denied.nodes.weatherLocationEditor.hidden,false);assert.match(denied.nodes.weatherLocationMessage.textContent,/ZIP code/);
 const partial=setup({partial:true});await partial.load();assert.match(partial.nodes.weatherDaily.innerHTML,/unavailable/);assert.equal(partial.nodes.weatherTemp.textContent,'68°');
 const blocked=setup({storageFails:true});await blocked.load();assert.equal(blocked.nodes.weatherTemp.textContent,'68°');assert.match(blocked.nodes.weatherStatus.textContent,/cannot be remembered/);
});
test('desktop Change location opens manual search even with denied GPS; selects a matching city and saves only weather preferences',async()=>{
 const app=setup({saved:original,denied:true});await app.tick();
 assert.equal(app.geoCalls(),0);assert.equal(app.nodes.changeWeatherLocation.hidden,false);
 app.nodes.changeWeatherLocation.click();
 assert.equal(app.nodes.weatherLocationEditor.hidden,false);assert.equal(app.geoCalls(),0);
 await app.search('Springfield');
 assert.equal(new URL(app.getUrl()).searchParams.get('name'),'Springfield');
 assert.equal(app.nodes.weatherLocationResults.hidden,false);
 assert.match(app.nodes.weatherLocationChoice.children[1].textContent,/Missouri/);
 await app.save(1);
 assert.deepEqual(JSON.parse(app.store.get(KEY)),{latitude:37.22,longitude:-93.3,label:'Springfield, Missouri, United States'});
 assert.equal(app.nodes.weatherLocation.textContent,'Weather near Springfield, Missouri, United States');
 assert.equal(app.nodes.weatherLocationEditor.hidden,true);
 assert.equal(app.store.get('grizzlyjohn:stars'),'unchanged');
 assert.deepEqual(app.writes,[KEY,'grizzlyjohn:weatherEnabled']);
 assert.equal(app.geoCalls(),0);
 await app.load();assert.equal(new URL(app.getUrl()).searchParams.get('latitude'),'37.2200');assert.equal(app.geoCalls(),0);
});
test('ZIP search and location choice work on a device with no geolocation',async()=>{
 const app=setup({noGeo:true});app.nodes.changeWeatherLocation.click();
 assert.equal(app.nodes.weatherUseCurrent.disabled,true);
 await app.search('62701');assert.equal(new URL(app.getUrl()).searchParams.get('name'),'62701');
 await app.save(0);
 assert.equal(JSON.parse(app.store.get(KEY)).label,'Springfield, Illinois, United States');
});
test('cancel, denied GPS, no matches, or failed search preserve previous saved coordinates',async()=>{
 for(const options of [{denied:true},{matches:[]},{searchFails:true}]){
  const app=setup({saved:original,...options});await app.tick();
  app.nodes.changeWeatherLocation.click();
  if(options.denied){app.nodes.weatherUseCurrent.click();assert.match(app.nodes.weatherLocationMessage.textContent,/ZIP code/);}
  else {await app.search('Missing');assert.equal(app.nodes.weatherLocationResults.hidden,true);assert.match(app.nodes.weatherLocationMessage.textContent,/No places found|unavailable/);}
  app.nodes.weatherLocationCancel.click();assert.equal(app.nodes.weatherLocationEditor.hidden,true);
  assert.deepEqual(JSON.parse(app.store.get(KEY)),original);assert.deepEqual(app.writes,[]);
 }
});
test('failed forecast for a selected city does not replace saved location or current forecast',async()=>{
 const app=setup({saved:original});await app.tick();app.nodes.changeWeatherLocation.click();
 await app.search('Springfield');app.failForecast();await app.save(1);
 assert.deepEqual(JSON.parse(app.store.get(KEY)),original);assert.deepEqual(app.writes,[]);
 assert.equal(app.nodes.weatherLocationEditor.hidden,false);assert.equal(app.nodes.weatherTemp.textContent,'68°');
 assert.match(app.nodes.weatherLocationMessage.textContent,/unchanged/);
});
test('reopening with manual location refreshes saved forecast without prompting for GPS',async()=>{
 const app=setup({saved:{latitude:39.78,longitude:-89.65,label:'Springfield, Illinois'},denied:true});await app.tick();
 assert.equal(app.nodes.weatherLocation.textContent,'Weather near Springfield, Illinois');
 assert.equal(app.geoCalls(),0);
 assert.equal(new URL(app.getUrl()).searchParams.get('latitude'),'39.7800');
});
