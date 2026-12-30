// Shared materials follow the van. Bedding and loose items belong to one view.
const finishes={
  original:['原装','#ffedcd','#e8ac78','#ff9c80'],
  mint:['薄荷花园','#dff3df','#9bc4ad','#55af99',32],
  lilac:['丁香暮色','#ede4fa','#b097bd','#9880ce',32],
  berry:['草莓牛奶','#ffdfdf','#dc9883','#e56483',32],
  ocean:['海盐蓝','#deeffc','#89acbf','#518ac6',32]
};
const furnishings={
  moon:['月亮猫窝','🌙',16],peach:['蜜桃猫窝','🍑',16],
  flowers:['小雏菊','🌼',6],bear:['小熊','🧸',9],cactus:['仙人掌','🌵',7],
  lamp:['小夜灯','🏮',8],shelf:['收藏架','🪴',14],seat:['软凳','🪑',12]
};
const materialNames={wall:'墙纸',floor:'木饰面',cloth:'窗帘',bed:'床单',rug:'地毯'};
const interior=()=>game.interior??={owned:[],materials:{},items:{},nest:''};
function sample(id){
  if(furnishings[id]) return furnishings[id][1];
  const [,wall,wood,cloth]=finishes[id];
  return `<i class="fabric" style="background:linear-gradient(125deg,${wall} 35%,${wood} 35% 67%,${cloth} 67%)"></i>`;
}
function interiorShop(){
  const home=interior();
  function goods(list){
    return Object.entries(list).filter(([id])=>id!=='original').map(([id,item])=>{
      const owned=home.owned.includes(id),cost=item.at(-1);
      return `<button data-decor-buy="${id}" ${owned||game.cash<cost?'disabled':''}>${sample(id)}<b>${item[0]}</b>
        <small>${owned?'已拥有':'$'+cost}</small></button>`;
    }).join('');
  }
  modal('房车内饰',`<div class="decor-shop">
    <div>余额 $${game.cash} · 购买后到柜台服务铃「房车布置」使用</div>
    <h3>配色套装 · 含墙纸、木饰面、布艺</h3><div class="goods-grid">${goods(finishes)}</div>
    <h3>猫窝与摆件</h3><div class="goods-grid">${goods(furnishings)}</div>
    <div class="decor-bill" role="status">选择商品查看价格</div></div>`);
  const shop=bag.querySelector('.decor-shop');
  const bill=shop.querySelector('.decor-bill');
  shop.onclick=e=>{
    const id=e.target.closest('[data-decor-buy]')?.dataset.decorBuy;
    if(!id) return;
    const item=finishes[id]||furnishings[id],cost=item.at(-1);
    bill.innerHTML=`${item[0]} · $${cost} <button>确认购买</button>`;
    bill.querySelector('button').onclick=()=>{
      if(!shop.isConnected || !bag.open || current!=='visit' || game.stop!=='garage' ||
         game.open || home.owned.includes(id) || game.cash<cost) return;
      game.cash-=cost;
      home.owned.push(id);
      $('#money').textContent='$'+game.cash;
      const scroll=bag.scrollTop;
      interiorShop();
      bag.scrollTop=scroll;
      bag.querySelector('.decor-bill').textContent=saveGame()?'已购入'+item[0]+' · 余额 $'+game.cash:'进度仅本次有效';
    };
  };
}
function decorateRoom(root,room){
  if(!rooms.includes(room)) return;
  const home=interior();
  for(const [i,key] of Object.keys(materialNames).entries()){
    const id=home.materials[key],palette=finishes[id];
    const value=palette?.[[1,2,3,3,2][i]];
    if(value) root.style.setProperty('--decor-'+key,value);
    else root.style.removeProperty('--decor-'+key);
    root.toggleAttribute('data-custom-'+key,!!value);
  }
  if(root===scene){
    $('#rest-picker').style.setProperty('--decor-wall',root.style.getPropertyValue('--decor-wall'));
  }
  const nest=root.querySelector('.cat-nest');
  if(nest && home.nest){
    const moon=home.nest==='moon';
    nest.innerHTML=`<path fill="${moon?'#9b91cb':'#ffa599'}" d="M140 40Q142 -4 168 11Q228 -9 288 11Q314 -4 316 40V57C316 86 140 86 140 57Z"/>
      <ellipse cx="228" cy="44" rx="70" ry="16" fill="#fff6dc"/>
      <path fill="${moon?'#ffe798':'#82be83'}" d="${moon?'M216 5Q205 31 240 28Q211 51 202 26Q198 12 216 5Z':'M228 17Q200 22 199 2Q217 -1 228 17Q239 -1 257 2Q256 22 228 17Z'}"/>`;
  }
  root.querySelectorAll('.placed-decor').forEach(el=>el.remove());
  const holder=root.querySelector('.map-back')||root;
  for(const [id,pos] of Object.entries(home.items)){
    if(pos.room!==room || !furnishings[id]) continue;
    const el=document.createElement('div');
    el.className='placed-decor decor-'+id;
    el.dataset.piece=id;
    el.style.left=pos.x+'%';el.style.top=pos.y+'%';
    el.textContent=id==='seat'?'':furnishings[id][1];
    holder.append(el);
  }
}
function editInterior(editor){
  const home=interior();
  let room='bedroom',category='set';
  const owned=Object.keys(finishes).filter(id=>id==='original'||home.owned.includes(id));
  const option=(key,id,text,selected)=>`<button data-${key}="${id}" aria-pressed="${selected}">${text}</button>`;
  function draw(){
    const cats={set:'整套',...materialNames,nest:'猫窝',piece:'摆件'};
    if(room!=='bedroom'){delete cats.bed;delete cats.rug;delete cats.nest;}
    const list=category==='piece'||category==='nest'?
      (category==='nest'?['original']:[]).concat(home.owned.filter(id=>furnishings[id] &&
        (['moon','peach'].includes(id)===(category==='nest')))):owned;
    const selected=id=>category==='piece'?home.items[id]?.room===room:
      category==='nest'?(home.nest||'original')===id:category==='set'?
      Object.keys(materialNames).every(k=>(home.materials[k]||'original')===id):(home.materials[category]||'original')===id;
    editor.innerHTML=`<div class="decor-tabs">${rooms.map(r=>option('room',r,roomNames[r],room===r)).join('')}</div>
      <div class="preview-space"><div class="room-preview"></div></div>
      <div class="decor-tabs">${Object.entries(cats).map(([k,v])=>option('category',k,v,k===category)).join('')}</div>
      <div class="decor-tabs">${list.map(id=>option('apply',id,sample(id)+(finishes[id]||furnishings[id])[0],selected(id))).join('')}</div>
      <small role="status">${!home.owned.length||!list.length?'去改装店购买内饰，再回这里布置。':category==='piece'?'点摆件放入或收回，拖动摆件调整位置。':'整套、墙纸、木饰面和窗帘同步三处 · 自动保存'}</small>`;
    const preview=editor.querySelector('.room-preview');
    preview.innerHTML='<div class="preview-content '+room+'" inert>'+views[room]()+'</div>';
    if(room==='bedroom') setHands(preview.querySelector('.clock-face'),game.time);
    if(room==='window') paintBell(preview);
    decorateRoom(preview,room);
    addWeather(preview);
    fit();
  }
  function fit(){
    const preview=editor.querySelector('.room-preview');
    const w=scene.clientWidth,h=scene.clientHeight;
    const scale=Math.min(editor.clientWidth/w,Math.min(220,innerHeight*.3)/h);
    preview.parentElement.style.height=h*scale+'px';
    Object.assign(preview.style,{width:w+'px',height:h+'px',transform:'scale('+scale+') translateX(-50%)'});
  }
  function save(){
    decorateRoom(scene,'window');
    if(!saveGame()) editor.querySelector('[role=status]').textContent='进度仅本次有效';
  }
  editor.onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn) return;
    const {room:r,category:c,apply:id}=btn.dataset;
    if(r){room=r;category='set';}
    else if(c) category=c;
    else if(id){
      if(id!=='original'&&!home.owned.includes(id)) return;
      const value=id==='original'?'':id;
      if(category==='piece'){
        if(home.items[id]?.room===room) delete home.items[id];
        else {
          const y=room==='bedroom'?72:room==='window'?12:51;
          const targets=room==='bedroom'?[58,70,46,82,34,22]:[50,62,38,74,26,86];
          const x=targets.find(x=>!Object.values(home.items).some(p=>
            p.room===room && Math.abs(p.x-x)<9 && Math.abs(p.y-y)<12));
          home.items[id]={room,x:x??targets[0],y};
        }
      }else if(category==='nest') home.nest=value;
      else if(category==='set') for(const k of Object.keys(materialNames)) home.materials[k]=value;
      else home.materials[category]=value;
    }
    draw();
    if(id) save();
  };
  let drag;
  editor.onpointerdown=e=>{
    const el=e.target.closest('.placed-decor');
    if(!el || !e.isPrimary) return;
    el.setPointerCapture(e.pointerId);
    drag={el,box:el.parentElement.getBoundingClientRect(),pos:home.items[el.dataset.piece]};
  };
  editor.onpointermove=e=>{
    if(!drag || !e.isPrimary) return;
    const {el,box,pos}=drag;
    pos.x=Math.min(93,Math.max(7,(e.clientX-box.left)*100/box.width));
    pos.y=Math.min(90,Math.max(10,(e.clientY-box.top)*100/box.height));
    el.style.left=pos.x+'%';el.style.top=pos.y+'%';
  };
  editor.onlostpointercapture=()=>{if(drag){drag=null;save();}};
  draw();
  const resize=new ResizeObserver(()=>{if(editor.isConnected) fit();else resize.disconnect();});
  resize.observe(editor);
}

function roomStorage(action){
  if(action==='closet'){
    modal('衣柜',game.ribbon?'<button id="toggle-ribbon">🎀 '+(game.wearing?'收起':'戴上')+'蝴蝶结</button>':'去服装店看看有没有喜欢的配饰吧。');
    if(game.ribbon) $('#toggle-ribbon').onclick=()=>{
      game.wearing=!game.wearing;
      if(saveGame()) roomStorage(action);
      else modal('衣柜','进度仅本次有效');
    };
    return;
  }
  const home=interior(),bedside=action==='bedside';
  const lines=home.owned.filter(id=>['moon','peach'].includes(id)===bedside).map(id=>{
    const location=roomNames[home.items[id]?.room] ||
      (id===home.nest||Object.values(home.materials).includes(id)?'使用中':'已收纳');
    return '<p>'+(finishes[id]||furnishings[id])[0]+' · '+location+'</p>';
  });
  modal(bedside?'床头柜 · 猫窝':'抽屉柜 · 内饰',(lines.join('')||'<p>还没有收藏，去改装店看看吧。</p>')+
    '<small>点营业柜台的服务铃，选择「房车布置」进行更换。</small>');
}
