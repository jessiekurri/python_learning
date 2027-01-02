// A save owns its forecast. Looking ahead never rerolls the next morning.
const seasons=[
  {name:'春',icon:'🌷',sky:['sun','sun','cloud','rain','rain','storm']},
  {name:'夏',icon:'🌻',sky:['sun','sun','sun','cloud','rain','storm']},
  {name:'秋',icon:'🍁',sky:['sun','sun','cloud','cloud','rain','storm']},
  {name:'冬',icon:'⛄',sky:['sun','cloud','cloud','snow','snow','snow']}
];
const skyTypes={
  sun:['☀️','晴天'],cloud:['☁️','多云'],rain:['🌧️','雨天'],storm:['⛈️','雷雨'],snow:['❄️','下雪']
};
function forecast(g,day=g.day){
  const season=seasons[Math.min(3,Math.floor((day-1)/25))];
  g.forecast??={};
  const sky=g.forecast[day]??=(day===1?'sun':pick(season.sky));
  const [icon,label]=skyTypes[sky];
  return {season,sky,icon,label};
}
function weatherView(){
  const newSky=!game.forecast?.[game.day];
  const {season,sky,icon,label}=forecast(game);
  if(newSky) saveGame();
  document.body.dataset.sky=sky;
  document.body.dataset.season=season.name;
  $('#forecast').textContent=season.name+' '+(sky==='sun' && document.body.classList.contains('evening')?'🌙':icon);
  document.querySelector('#night .precipitation')?.remove();
  addWeather($('#night'));
  $('#forecast').ariaLabel=season.name+'季 · '+label+' · 查看天气预报';
}
function showForecast(){
  const days=[];
  for(let day=game.day;day<=Math.min(game.day+2,timing.days);day++){
    const {season,icon,label}=forecast(game,day);
    days.push(`<div><small>${season.name} · 第 ${day} 天</small><b>${icon}</b>${label}</div>`);
  }

  modal('小镇天气',`<div class="forecast-days">${days.join('')}</div>
    <p>天气仅影响景色，照常营业。</p>
    <small>第 1 天入春，26 天入夏，51 天入秋，76 天入冬。</small>`);
  saveGame();
}
// Share one timeline even when a room is cloned for a fade or a hidden skylight opens.
let flightStart;
document.addEventListener('shopexit',()=>{flightStart=undefined;});
document.addEventListener('animationstart',event=>{
  if(event.animationName!=='sky-cross' || !event.target.matches('.sky-bird:first-child')) return;
  // Wait one full flight cycle before the first crossing.
  flightStart ??= document.timeline.currentTime+event.target.getAnimations()[0].effect.getTiming().duration;
  for(const animation of event.target.parentElement.getAnimations({subtree:true})){
    animation.startTime=flightStart;
  }
});

function addWeather(root){
  const {sky}=forecast(game);
  // The skylight persists across days. Keep clouds below scenery and rain.
  for(const pane of root.querySelectorAll('.scenery,.windshield,.outside,.skylight,.town-fair')){
    const layer=pane.querySelector(':scope > .sky-clouds');
    if(!['cloud','rain','storm'].includes(sky)){
      layer?.remove();
    }else if(!layer){
      const clouds=document.createElement('div');
      clouds.className='sky-clouds';
      clouds.ariaHidden='true';
      clouds.innerHTML='<i></i>'.repeat(7);
      pane.prepend(clouds);
    }
  }
  if(sky==='sun'){
    for(const pane of root.querySelectorAll('.scenery,.windshield,.outside,.skylight,.street')){
      if(pane.querySelector('.sky-flight')) continue;
      const flight=document.createElement('div');
      flight.className='sky-flight';
      flight.ariaHidden='true';
      flight.innerHTML='<div class="sky-bird"></div><div class="sky-bird"></div>';
      pane.prepend(flight);
    }
    return;
  }
  const snow=sky==='snow';
  if(!snow && sky!=='rain' && sky!=='storm') return;
  for(const pane of root.querySelectorAll('.scenery,.windshield,.outside,.skylight,.town-fair,.map-weather')){
    if(pane.querySelector('.precipitation')) continue;
    const layer=document.createElement('div');
    layer.className='precipitation';
    layer.ariaHidden='true';
    for(let i=0;i<(sky==='storm'?50:29);i++){
      const drop=document.createElement('i');
      drop.style.cssText=`left:${(i*37+7)%101}%;--start:${(i*73)%100}%;animation-delay:-${i*.31}s;animation-duration:${(snow?3.6:.85)*(1+i%7/9)}s`;
      layer.append(drop);
    }
    pane.append(layer);
  }
}
