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
let elevation = .28;
let selectedPart = 2;

function workshop(key) {
  const custom = key==='garage';
  const fuel = key==='fuel';
  const trim = game.trim;
  const choices = (action,names,chosen) => names.map((name,i)=>
    `<button data-act="${action}" data-key="${i}" aria-pressed="${i===chosen}">${name}</button>`).join('');
  return `<div class="workshop ${custom?'custom':fuel?'station':'service'}">
    ${custom?'<button class="showroom-sign" data-act="interior-shop">内饰展厅 ›</button>':''}
    <div class="studio">
      <div class="shopplate">${parked()[1]}<small>MIMI　/　${custom?'CUSTOMS':fuel?'FUEL':'SERVICE'}</small></div>
      <canvas tabindex="0" aria-label="甜品房车，拖动或用方向键旋转及调节视角"></canvas>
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
  if (canvas.width!==Math.round(w*ratio)) canvas.width=Math.round(w*ratio);
  if (canvas.height!==Math.round(h*ratio)) canvas.height=Math.round(h*ratio);
  const ctx=canvas.getContext('2d');
  const scale=Math.min(w/7.1,h/5.85);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,w,h);
  ctx.translate(w/2,h*.47);
  ctx.scale(scale,scale);
  const c=Math.cos(angle), s=Math.sin(angle), u=Math.sin(elevation), v=Math.cos(elevation);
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
  function shape(points,fill,stroke=ink) {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.closePath();
    if (fill) {ctx.fillStyle=fill;ctx.fill();}
    if (stroke) {ctx.strokeStyle=stroke;ctx.stroke();}
  }
  function wheel(x,side) {
    const z=side*.925, radius=.49;
    // A continuous cylinder, including the tread seen at end-on angles.
    const rim=[];
    for(let i=0;i<48;i++) {
      const t=i*Math.PI/24;
      const dx=radius*Math.cos(t), dy=radius*Math.sin(t);
      const edge=[(x+dx)*c,(1.02+dy)*v-(x+dx)*s*u];
      rim.push(edge);
    }
    const offset=(point,d)=>[point[0]+d*s,point[1]+d*c*u];
    // Use the convex silhouette of both end caps to avoid seams at steep angles.
    const points=rim.flatMap(p=>[offset(p,z-.125),offset(p,z+.125)]);
    points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    function hull(list) {
      const out=[];
      for (const p of list) {
        while(out.length>=2) {
          const a=out.at(-2),b=out.at(-1);
          if ((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0])) break;
          out.pop();
        }
        out.push(p);
      }
      out.pop();
      return out;
    }
    shape(hull(points).concat(hull(points.reverse())),'#554d5e','#372f3e');
  }
  function hub(x) {
    plane(x,1.02,near*1.05,X,Y,()=>{
      disc(0,0,.49,'#342d3d');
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
    pin.style.top = (canvas.offsetTop+h*.47+y*scale)+'px';
    positionHose(pin);
  }
  const floorY=1.51*v;
  for (const [offset,color] of [[.07,'#a68a82'],[0,'#f5e6d5']]) {
    ctx.beginPath();
    ctx.ellipse(0,floorY+offset,3.05,3.05*u,0,0,2*Math.PI);
    ctx.fillStyle=color;
    ctx.fill();
  }
  plane(0,1.51,0,X,Z,()=>box(-2.62,-1.16,5.24,2.32,'#30274138',.55,null));
  // All panels share these corners, including the slanted cab windscreen.
  const profile=[[-2.55, .04],[-2.28,-1.06],[-2.28,-1.26],
    [2.55,-1.26],[2.55,1],[-2.55,1]];
  for (const x of [-1.68,1.68]) {
    wheel(x,-near);
    wheel(x,near);
  }
  plane(0,1,0,X,Z,()=>box(-2.54,-1.05,5.08,2.1,ink,0));
  plane(0,0,near*1.05,X,Y,()=>{
    shape(profile,body);
    box(-2.55,.04,5.1,.96,base,0);
    box(-2.28,-1.26,4.83,.20,roof,0);
    box(-2.55,.04,5.1,.96,'#4921360a',0,null);
    if (pin) box(2.11,.18,.32,.28,'#ffdf77',.07);
    box(-2.49,.82,4.98,.14,'#56323c26',.045,null);
    shape([[-2.39,-.09],[-2.18,-.90],[-1.33,-.90],[-1.33,-.09]],glass);
    shape([[-2.19,-.62],[-2.14,-.83],[-1.40,-.83],[-1.40,-.62]],'#ffffff60',null);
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
  for (const x of [-1.68,1.68]) hub(x);
  // The front slopes back towards the roof. Its local Y axis follows that slope.
  const cab=[-.27*c,1.1*v+.27*s*u];
  if (front || cab[1]*s-cab[0]*c*u>0) {
    plane(-2.28,-1.06,0,Z,cab,()=>{
      box(-1.05,0,2.1,1,body,0);
      glazing(-.92,.10,1.84,.79);
      box(-.56,.80,.52,.04,ink,0,null);
      box(.15,.80,.52,.04,ink,0,null);
      box(-1.05,0,2.1,1,'#48213618',0,null);
    });
  }
  plane(front?-2.55:2.55,0,0,Z,Y,()=>{
    if(!front) box(-1.05,-1.06,2.1,1.1,body,0);
    box(-1.05,.04,2.1,.96,base,0);
    if(front) {
      box(-.46,.33,.92,.34,ink,.09);
      box(-.36,.45,.72,.055,'#eedecf',.02,null);
    } else {
      for(const x of [-.92,.08])glazing(x,-.87,.84,.7);
      box(-.02,-1,.04,1.76,ink,0,null);
    }
    for(const x of [-.76,.76]){
      disc(x,.49,.17,ink);disc(x,.49,.13,front?'#fff3a1':'#e45452');
    }
    box(-1.05,.80,2.1,.20,'#ece3d8',.02);
    box(-1.05,front ? .04 : -1.06,2.1,front ? .96 : 2.06,'#4821361c',0,null);
  });
  plane(front?-2.28:2.55,0,0,Z,Y,()=>box(-1.05,-1.26,2.1,.20,roof,0));
  plane(0,-1.26,0,X,Z,()=>{
    box(-2.28,-1.05,4.83,2.10,roof,0);
    box(-.8,-.66,1.6,1.32,body,.14);
    glazing(-.67,-.54,1.34,1.08);
    for(let i=0;i<4;i++)box(1.35+i*.14,-.36,.07,.72,'#42284962',.03,null);
  });

}

const studioResize = new ResizeObserver(entries=>{
  for (const {target} of entries) if(target.isConnected) drawCamper(target);
});
// Use the shared game frame as the reference, even in a small preview.
function modelControls(canvas,surface,angle,elevation,draw) {
  canvas.stopRotation?.();
  // Follow a drag around a fixed pivot, without changing the model scale.
  let yawTarget=angle, pitchTarget=elevation;
  let frame=0, previousTime=0;
  function follow(now) {
    frame=0;
    if (!canvas.isConnected) return;
    const dt=previousTime ? now-previousTime : 16;
    previousTime=now;
    const blend=1-Math.exp(-dt/42);
    angle+=(yawTarget-angle)*blend;
    elevation+=(pitchTarget-elevation)*blend;
    if (Math.abs(yawTarget-angle)+Math.abs(pitchTarget-elevation)>.0005) {
      frame=requestAnimationFrame(follow);
    } else {
      angle=yawTarget;
      elevation=pitchTarget;
      previousTime=0;
    }
    draw(angle,elevation);
  }
  function rotate(dx,dy) {
    yawTarget+=dx*2*Math.PI/Math.min(scene.clientWidth,800);
    pitchTarget=Math.max(.055,Math.min(.575,pitchTarget-dy*.9/(scene.clientHeight*.75)));
    if (!frame) frame=requestAnimationFrame(follow);
  }
  surface.onwheel = event => {
    if (event.ctrlKey) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : 1;
    rotate(-event.deltaX*unit,-event.deltaY*unit);
  };
  canvas.onkeydown = event => {
    const step={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-20],ArrowDown:[0,20]}[event.key];
    if (!step) return;
    event.preventDefault();
    rotate(...step);
  };
  canvas.stopRotation=()=>cancelAnimationFrame(frame);
  return rotate;
}

function mountCamper(canvas) {
  studioResize.observe(canvas);
  const studio = canvas.parentElement;
  const touches = new Map();
  let rotating = false;
  const rotate=modelControls(canvas,studio,angle,elevation,(yaw,pitch)=>{
    angle=yaw;
    elevation=pitch;
    drawCamper(canvas);
  });
  studio.onpointerdown = event => {
    if (event.pointerType !== 'touch') return;
    touches.set(event.pointerId,{x:event.clientX,y:event.clientY,travel:0});
    rotating = touches.size > 1;
    event.target.setPointerCapture(event.pointerId);
  };
  studio.onpointermove = event => {
    if (!touches.has(event.pointerId)) return;
    const last = touches.get(event.pointerId);
    const dx = event.clientX-last.x, dy = event.clientY-last.y;
    last.x = event.clientX;
    last.y = event.clientY;
    last.travel += Math.hypot(dx,dy);
    if (last.travel > 5) rotating = true;
    if (rotating) rotate(dx/touches.size,dy/touches.size);
  };
  studio.onpointerup = studio.onpointercancel = studio.onlostpointercapture =
    event => touches.delete(event.pointerId);
  studio.addEventListener('click',event=>{
    if (rotating && event.detail && event.pointerType !== 'mouse') event.stopPropagation();
  }, true);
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
  if(action!=='part') $('footer').textContent=saveGame()?'改装已保存 · 拖动查看':'改装仅本次有效';
}
