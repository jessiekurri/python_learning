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
function placePiece(home,id,room){
  const y=room==='bedroom'?72:room==='window'?12:51;
  const targets=room==='bedroom'?[58,70,46,82,34,22]:[50,62,38,74,26,86];
  const x=targets.find(x=>!Object.values(home.items).some(p=>
    p.room===room && Math.abs(p.x-x)<9 && Math.abs(p.y-y)<12));
  home.items[id]={room,x:x??targets[0],y};
}
function previewRoom(preview,room,home){
  preview.innerHTML='<div class="preview-content '+room+'" inert>'+views[room]()+'</div>';
  if(room==='bedroom') setHands(preview.querySelector('.clock-face'),game.time);
  if(room==='window') paintBell(preview);
  decorateRoom(preview,room,home);
  addWeather(preview);
}
function fitRoom(preview,width,height){
  const w=scene.clientWidth,h=scene.clientHeight;
  const scale=Math.min(width/w,height/h);
  Object.assign(preview.style,{width:w+'px',height:h+'px',transform:'scale('+scale+') translateX(-50%)'});
  return h*scale;
}
function interiorShop(){
  const home=interior();
  let room='bedroom',selected='';
  const goods=list=>Object.keys(list).filter(id=>id!=='original').map(id=>{
    const item=list[id];
    return `<button data-decor-buy="${id}" aria-pressed="false">${sample(id)}<b>${item[0]}</b>
      <small>${home.owned.includes(id)?'已拥有':'$'+item.at(-1)}</small></button>`;
  }).join('');
  modal('内饰展厅',`<div class="decor-shop">
    <div class="showroom-stage">
      <div class="decor-tabs">${rooms.map(r=>`<button data-tour="${r}">${roomNames[r]}</button>`).join('')}</div>
      <div class="showroom-view"><div class="room-preview" inert></div></div>
      <small role="status">选择商品试摆，购买后到柜台服务铃布置。</small>
    </div>
    <div class="showroom-goods">
      <h3>配色套装</h3><div class="goods-grid">${goods(finishes)}</div>
      <h3>猫窝与摆件</h3><div class="goods-grid">${goods(furnishings)}</div>
    </div>
    <div class="decor-bill"><span></span><button disabled>选择商品</button></div>
  </div>`);
  const shop=bag.querySelector('.decor-shop');
  const view=shop.querySelector('.showroom-view'),preview=view.firstElementChild;
  const status=shop.querySelector('[role=status]'),confirm=shop.querySelector('.decor-bill button');
  const fit=()=>fitRoom(preview,view.clientWidth-8,view.clientHeight-8);
  const observer=new ResizeObserver(fit);
  observer.observe(view);
  bag.addEventListener('close',()=>{
    observer.disconnect();
    shop.remove();
  },{once:true});
  function draw(){
    const item=finishes[selected]||furnishings[selected];
    const owned=home.owned.includes(selected);
    const trial=structuredClone(home);
    const nest=['moon','peach'].includes(selected);
    if(finishes[selected]) for(const k of Object.keys(materialNames)) trial.materials[k]=selected;
    else if(nest) trial.nest=selected;
    else if(selected && trial.items[selected]?.room!==room) placePiece(trial,selected,room);
    for(const btn of shop.querySelectorAll('[data-tour],[data-decor-buy]')){
      btn.setAttribute('aria-pressed',btn.dataset.tour?btn.dataset.tour===room:btn.dataset.decorBuy===selected);
    }
    previewRoom(preview,room,trial);
    fit();
    shop.querySelector('.decor-bill span').textContent='余额 $'+game.cash;
    confirm.disabled=!item||owned||game.cash<item.at(-1);
    confirm.textContent=!item?'选择商品':owned?'已拥有':game.cash<item.at(-1)?'余额不足':'确认购买 · $'+item.at(-1);
    if(item) status.textContent=item[0]+' · '+(nest?'仅布置在卧室':finishes[selected]?'整套配色预览':'摆件预览')+' · $'+item.at(-1);
  }
  shop.onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn) return;
    if(btn.dataset.tour) room=btn.dataset.tour;
    else if(btn.dataset.decorBuy){
      selected=btn.dataset.decorBuy;
      if(['moon','peach'].includes(selected)) room='bedroom';
    }else if(btn===confirm){
      const item=finishes[selected]||furnishings[selected];
      if(!item||!bag.open||current!=='visit'||game.stop!=='garage'||game.open||
         home.owned.includes(selected)||game.cash<item.at(-1)) return;
      game.cash-=item.at(-1);
      home.owned.push(selected);
      $('#money').textContent='$'+game.cash;
      shop.querySelector('[data-decor-buy="'+selected+'"] small').textContent='已拥有';
      draw();
      status.textContent=saveGame()?'已购入'+item[0]+'，到柜台服务铃布置。':'进度仅本次有效';
      return;
    }else return;
    draw();
  };
  draw();
}
function decorateRoom(root,room,home=interior()){
  if(!rooms.includes(room)) return;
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
  if(nest) nest.dataset.nest=home.nest||'original';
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
    previewRoom(preview,room,home);
    fit();
  }
  function fit(){
    const preview=editor.querySelector('.room-preview');
    preview.parentElement.style.height=fitRoom(preview,editor.clientWidth,Math.min(220,innerHeight*.3))+'px';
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
        else placePiece(home,id,room);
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
