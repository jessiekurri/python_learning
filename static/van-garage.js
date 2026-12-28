// Orthographic model. Each panel has its own drawing plane, with flat lighting.
const paints = [
  ['奶油白','#fff9ed'],['樱花粉','#ff99b3'],['薄荷绿','#81dbbc'],
  ['晴空蓝','#8dbfff'],['芒果黄','#ffce63']
];
const trimParts = ['车顶','上车身','下车身'];
const tireNames = ['经典','白边','花瓣'];
const defaultTrim = () => ({panels:[1,0,1],tire:0});
const paintColor = index => paints[index][1];
let angle = .57;
let selectedPart = 2;

function workshop(key) {
  const custom = key==='garage';
  const fuel = key==='fuel';
  const trim = game.trim;
  const choices = (action,names,chosen) => names.map((name,i)=>
    `<button data-act="${action}" data-key="${i}" aria-pressed="${i===chosen}">${name}</button>`).join('');
  return `<div class="workshop ${custom?'custom':fuel?'station':'service'}">
    <div class="studio">
      <div class="shopplate">${parked()[1]}<small>MIMI　/　${custom?'CUSTOMS':fuel?'FUEL':'SERVICE'}</small></div>
      <canvas tabindex="0" aria-label="甜品房车，双指横滑或用左右方向键旋转"></canvas>
      ${fuel ? '<button class="tank-pin" data-act="tank">⛽ 油箱</button>' : ''}
    </div>
    ${fuel ? pumpDesk() : custom ? `<div class="bench">
      <div class="part-row">${choices('part',trimParts,selectedPart)}</div>
      <div class="cans">${paints.map(([name,color],i)=>
        `<button style="--paint:${color}" data-act="paint" data-key="${i}" aria-pressed="${trim.panels[selectedPart]===i}"><i></i>${name}</button>`).join('')}</div>
      <div class="tire-row">轮胎 ${choices('tire',tireNames,trim.tire)}</div>
    </div>` : `<div class="service-desk">${button('visit','检查车况')}</div>`}
  </div>`;
}

function drawCamper(canvas) {
  const {width:w,height:h}=canvas.getBoundingClientRect();
  if (!w || !h) return;
  const ratio=Math.min(devicePixelRatio,3);
  canvas.width=Math.round(w*ratio);
  canvas.height=Math.round(h*ratio);
  const ctx=canvas.getContext('2d');
  const scale=Math.min(w/7.4,h/4.85);
  ctx.scale(ratio,ratio);
  ctx.translate(w/2,h*.52);
  ctx.scale(scale,scale);
  const c=Math.cos(angle), s=Math.sin(angle), u=.31, v=Math.sqrt(1-u*u);
  const [roof,body,base]=game.trim.panels.map(paintColor);
  const ink='#493643',glass='#91d6e1';
  ctx.lineWidth=.04;
  ctx.lineJoin='round';
  ctx.lineCap='round';
  function box(x,y,width,height,fill,r=.04,line=ink) {
    ctx.beginPath();ctx.roundRect(x,y,width,height,r);
    ctx.fillStyle=fill;ctx.fill();
    if (line) {ctx.strokeStyle=line;ctx.stroke();}
  }
  function disc(x,y,r,fill) {
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
  }
  // Basis vectors for length, vertical (down), and depth.
  const X=[c,-s*u], Y=[0,v], Z=[s,c*u];
  function plane(x,y,z,a,b,draw) {
    ctx.save();
    ctx.transform(...a,...b,x*c+z*s,y*v+u*(z*c-x*s));
    draw();
    ctx.restore();
  }
  function wheel(x,side) {
    // A tread face remains visible head-on, when the side discs are edge-on.
    plane(x,1.02,side*1.04,Z,Y,()=>box(-.15,-.49,.30,.98,'#403747',.06,null));
    for(let i=0;i<=12;i++) {
      const z=side*1.04+Math.sign(c)*(.025*i-.15);
      plane(x,1.02,z,X,Y,()=>disc(0,0,.49,i===12?'#342d3d':'#524959'));
    }
    plane(x,1.02,side*1.04+Math.sign(c)*.15,X,Y,()=>{
      const type=game.trim.tire;
      disc(0,0,type===1 ? .39 : .31,type===2?'#f682a6':'#fff5dc');
      disc(0,0,.255,type===1?'#7a8798':'#5e566b');
      for(let i=0;i<6;i++) {
        ctx.rotate(Math.PI/3);
        disc(0,.17,type===2 ? .089 : .045,type===2?'#ffc3da':'#e5edf2');
      }
      disc(0,0,.1,type===2?'#ffcf59':'#fff3db');
    });
  }
  function glazing(x,y,width,height) {
    box(x,y,width,height,glass,.095);
    box(x+.055,y+.055,width-.11,height*.24,'#ffffff60',.04,null);
    box(x+.06,y+height-.15,width-.12,.08,'#407b983b',.02,null);
  }
  const near=c>=0?1:-1, front=s>=0;
  const pin = canvas.parentElement.querySelector('.tank-pin');
  if (pin) {
    const x = 2.27*c + near*1.05*s;
    const y = .32*v + u*(near*1.05*c-2.27*s);
    pin.style.left = (w/2 + x*scale)+'px';
    pin.style.top = (canvas.offsetTop+h*.52+y*scale)+'px';
    positionHose(pin);
  }
  plane(0,1.51,0,X,Z,()=>box(-2.8,-1.32,5.6,2.64,'#30274138',.55,null));
  for (const x of [-1.68,1.68]) wheel(x,-near);
  plane(0,0,near*1.05,X,Y,()=>{
    box(-2.55,-1.16,5.1,2.16,body,.13);
    box(-2.55,.04,5.1,.96,base,.08);
    box(-2.67,-1.37,5.34,.29,roof,.09);
    if (pin) box(2.11,.18,.32,.28,'#ffdf77',.07);
    box(-2.49,.82,4.98,.14,'#56323c26',.045,null);
    glazing(-2.38,-.92,1.08,.87);
    box(-1.18,-1.05,.035,1.89,ink,0,null);
    box(-1.53,.18,.23,.07,ink,.03,null);
    if(near===1) {
      glazing(-.92,-.83,2.98,.98);
      for(let i=0;i<9;i++)box(-1+i*.35,-.95,.35,.33,i%2?body:roof,.045);
      box(-1.02,.08,3.19,.125,'#ffc584');
      ctx.font='bold 0.29px Georgia';ctx.fillStyle=ink;
      ctx.fillText('Mimi’s Shop',-.73,.58);
    } else {
      glazing(-.89,-.9,1.34,.73);
      glazing(.7,-.9,1.47,.73);
      for(let i=0;i<4;i++)box(-.8,.21+i*.115,.85,.05,ink,.02,null);
    }
  });
  for (const x of [-1.68,1.68]) wheel(x,near);
  plane(front?-2.55:2.55,0,0,Z,Y,()=>{
    box(-1.05,-1.16,2.1,2.16,body,.12);
    box(-1.05,.04,2.1,.96,base,.06);
    box(-1.1,-1.37,2.2,.29,roof,.07);
    if(front) {
      glazing(-.92,-.96,1.84,.92);
      box(-.46,.33,.92,.34,ink,.09);
      box(-.36,.45,.72,.055,'#eedecf',.02,null);
    } else {
      for(const x of [-.92,.08])glazing(x,-.87,.84,.7);
      box(-.02,-1,.04,1.76,ink,0,null);
    }
    for(const x of [-.76,.76]){
      disc(x,.49,.195,ink);disc(x,.49,.15,front?'#fff3a1':'#e45452');
    }
    box(-1.08,.8,2.16,.21,'#ece3d8');
    box(-1.05,-1.1,2.1,2.09,'#4821361c',.08,null);
  });
  plane(0,-1.37,0,X,Z,()=>{
    box(-2.67,-1.1,5.34,2.2,roof,.12);
    box(-.8,-.66,1.6,1.32,body,.14);
    glazing(-.67,-.54,1.34,1.08);
    for(let i=0;i<4;i++)box(1.35+i*.14,-.36,.07,.72,'#42284962',.03,null);
  });

}

const studioResize = new ResizeObserver(entries=>{
  for (const {target} of entries) if(target.isConnected) drawCamper(target);
});
function mountCamper(canvas) {
  studioResize.observe(canvas);
  const studio = canvas.parentElement;
  const touches = new Map();
  let rotating = false;
  function rotate(dx) {
    angle += dx * Math.PI * 2 / canvas.clientWidth;
    drawCamper(canvas);
  }
  studio.onpointerdown = event => {
    if (event.pointerType !== 'touch') return;
    touches.set(event.pointerId,event.clientX);
    rotating = touches.size > 1;
    event.target.setPointerCapture(event.pointerId);
  };
  studio.onpointermove = event => {
    if (!touches.has(event.pointerId)) return;
    const dx = event.clientX - touches.get(event.pointerId);
    touches.set(event.pointerId,event.clientX);
    if (touches.size === 2) rotate(dx / 2);
  };
  studio.onpointerup = studio.onpointercancel = studio.onlostpointercapture =
    event => touches.delete(event.pointerId);
  studio.addEventListener('click',event=>{
    if (rotating && event.pointerType === 'touch') event.stopPropagation();
  }, true);
  studio.addEventListener('wheel',event => {
    if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    rotate(-event.deltaX * (event.deltaMode === 1 ? 16 : 1));
  },{passive:false});
  canvas.onkeydown = event => {
    if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    angle+=event.key==='ArrowLeft'?-.18:.18;
    drawCamper(canvas);
  };
  drawCamper(canvas);
}
function customize(action,index) {
  if (action==='part') selectedPart=index;
  if (action==='paint') game.trim.panels[selectedPart]=index;
  if (action==='tire') game.trim.tire=index;
  const bench=scene.querySelector('.bench');
  for(const btn of bench.querySelectorAll('button')) {
    const value={part:selectedPart,paint:game.trim.panels[selectedPart],tire:game.trim.tire}[btn.dataset.act];
    btn.setAttribute('aria-pressed',Number(btn.dataset.key)===value);
  }
  drawCamper(scene.querySelector('canvas'));
  if(action!=='part') $('footer').textContent=saveGame()?'改装已保存 · 双指横滑旋转查看':'改装仅本次有效';
}
