// Orthographic turntable. Each ring is [height, radius X, radius Z, centre X, centre Z].
function portraitMesh(cat,wear) {
  const faces=[], tau=2*Math.PI;
  const fur=0xffa345, stripe=0xd76932, milk=0xfff1d5, ink=0x392536, pink=0xff9092;
  function lathe(rows,color,n=24) {
    let prev;
    for (const [y,w,h=w,x=0,z=0] of rows) {
      const row=Array.from({length:n},(_,i)=>[x+w*Math.sin(i*tau/n),y,z+h*Math.cos(i*tau/n)]);
      if (prev) for(let i=0;i<n;i++){
        const j=(i+1)%n;
        faces.push([prev[i],prev[j],row[j],color],[prev[i],row[j],row[i],color]);
      }
      prev=row;
    }
  }
  function oval(x,y,z,w,h,d,color,n=18){
    lathe(Array.from({length:13},(_,i)=>{
      const t=(i-6)*tau/24;
      return [y+h*Math.sin(t),w*Math.cos(t),d*Math.cos(t),x,z];
    }),color,n);
  }
  function bow(x,y,z,k,color){
    for(const s of [-1,1]) oval(x+s*k*.7,y,z,k*.68,k*.62,k*.32,color);
    oval(x,y,z+.21*k,.43*k,.43*k,.33*k,0xffbc60);
  }
  if(cat){
    // Seated tabby with a curled, banded tail.
    for(let i=0;i<=24;i++){
      const t=i/24;
      oval(.18+1.14*Math.sin(t*1.78),-.99+.97*t**3,-.48+.64*t,.153,.155,.155,
        i>21?milk:i%8<3?stripe:fur,12);
    }
    oval(0,-.57,0,.72,.78,.61,fur);
    oval(0,-.61,.43,.49,.62,.22,milk);
    for(const s of [-1,1]){
      oval(.53*s,-.86,-.06,.33,.39,.42,fur);
      oval(.64*s,-1.13,.17,.23,.14,.29,milk);
      oval(.31*s,-.79,.49,.184,.46,.21,fur);
      oval(.31*s,-1.14,.56,.21,.16,.27,milk);
      lathe([[.66,.44,.31,s*.56],[1.3,.13,.12,s*.80],[1.4,.063,.063,s*.82],[1.42,0,0,s*.82]],fur);
      lathe([[.86,.26,.06,s*.64,.24],[1.29,.032,.02,s*.81,.125],[1.31,0,0,s*.81,.12]],pink);
    }
    // Paint markings directly on the head using model-space coordinates.
    const headStart=faces.length;
    oval(0,.43,0,1,.76,.78,fur,32);
    for(let i=headStart;i<faces.length;i++) faces[i].push(true);
    for(const s of [-1,1]){
      oval(.565*s,.32,.605,.095,.134,.086,ink);
      oval(.55*s-.018,.367,.682,.029,.035,.02,0xffffff);
      oval(.615*s,.155,.53,.111,.045,.038,pink);
      oval(.143*s,.171,.702,.211,.152,.096,milk);
    }
    for(const y of [-.39,-.64,-.89]) oval(0,y,-.51,.51,.067,.113,stripe);
    oval(0,.263,.793,.083,.054,.047,0x733d42);
    if(wear==='bow') bow(.692,.98,.415,.267,0xf55376);
    if(wear==='hat'){
      lathe([[1,0],[1,.86,.73],[1.07,.88,.75],[1.09,.56],[1.63,.62],[1.67,.58],[1.67,0]],0x302c3d);
      lathe([[1.09,.57],[1.24,.59]],0x635d73);
      bow(-.16,1.19,.58,.16,0x49445b);
    }
    if(wear==='apple'){
      oval(0,.46,-.23,1.05,.88,.71,0xd73339);
      for(let i=0;i<32;i++){
        const t=i*tau/32;
        oval(.95*Math.sin(t),.46+.77*Math.cos(t),.18+.38*Math.max(0,-Math.cos(t))**3,.145,.148,.24,i%2?0xe63b41:0xef4545,12);
      }
      lathe([[1.27,.065],[1.55,.05,.05,-.05],[1.55,0,0,-.05]],0x705031);
      lathe([[1.35,0,0,.02],[1.41,.17,.07,.2],[1.51,.15,.07,.28],[1.57,0,0,.43]],0x71b54b);
    }
    if(wear==='scarf'){
      // A continuous ribbed collar, clear of the cheeks and shoulders.
      const red=0xc91c36, gold=0xffd36b;
      const band=[[-.46,.59,.55],[-.46,.77,.68],[-.43,.81,.715]];
      for(let i=0;i<4;i++){
        const y=-.43+i*.08;
        band.push([y+.04,.825,.73],[y+.08,.81,.715]);
      }
      band.push([-.09,.78,.69],[-.09,.59,.54],band[0]);
      lathe(band,red,40);

      // Thread the loose end through a hollow cuff on the same diagonal axis.
      const start=faces.length;
      lathe([[-.67,0,0,0,.85],[-.65,.145,.046,0,.85],[-.61,.18,.066,0,.85],
        [-.28,.18,.066,0,.83],[.14,.18,.066,0,.81],[.32,.15,.06,0,.65],[.33,0,0,0,.63]],0xb81430);
      for(let i=-2;i<=2;i++){
        const x=i*.061,z=.066*Math.sqrt(1-(x/.18)**2);
        lathe([[-.64,0,0,x,.84+z],[-.6,.013,.012,x,.85+z],
          [-.28,.013,.012,x,.83+z],[-.14,0,0,x,.82+z]],0xdb2942,10);
      }
      lathe([[-.205,.202,.088,0,.82],[-.222,.222,.114,0,.82],
        [-.19,.26,.156,0,.82],[.15,.26,.156,0,.82],[.19,.22,.12,0,.82],
        [.16,.202,.088,0,.82],[-.205,.202,.088,0,.82]],red,32);
      const moved=new Set();
      for(let i=start;i<faces.length;i++)for(const point of faces[i].slice(0,3)){
        if(moved.has(point))continue;
        moved.add(point);
        const [x,y]=point;
        point[0]=.8*x+.6*y+.025;
        point[1]=-.6*x+.8*y-.37;
      }
      // Gold embroidery on the outward face of the cuff.
      oval(.025,-.37,.954,.145,.198,.06,gold);
      oval(.025,-.37,.978,.125,.178,.047,0xd12232);
      function stitch(x,y,u,v){
        // Short segments follow the curved patch without sinking into it.
        if(Math.hypot(u-x,v-y)>.023){
          const midX=(x+u)/2,midY=(y+v)/2;
          stitch(x,y,midX,midY);
          stitch(midX,midY,u,v);
          return;
        }
        const angle=Math.atan2(v-y,u-x),dx=.008*Math.sin(angle),dy=.008*Math.cos(angle);
        const pt=(a,b)=>[.025+a,-.37+b,.981+.047*Math.sqrt(Math.max(0,1-(a/.125)**2-(b/.178)**2))];
        const a=pt(x+dx,y-dy),b=pt(u+dx,v-dy),c=pt(u-dx,v+dy),d=pt(x-dx,y+dy);
        faces.push([a,b,c,gold],[a,c,d,gold]);
      }
      for(const line of [
        [-6,14,-6,2],[-9,11,-3,11],[-9,6,-3,8],[-2,13,7,13],[7,13,6,9],[2,13,-1,8],
        [0,7,0,2],[0,7,7,7],[7,7,7,2],[0,2,7,2],
        [-7,-10,-7,-3],[-7,-3,-1,-3],[-1,-3,-1,-10],[-4,-5,-4,-10],[-4,-10,-7,-13],[-4,-10,-1,-13],
        [1,-5,9,-5],[6,-2,6,-13],[6,-13,4,-13],[5,-6,1,-11]
      ])stitch(...line.map(v=>v*.009));
    }
    if(wear==='santa'){
      lathe([[1.05,.68],[1.36,.48,.43,-.16],[1.58,.28,.28,-.41],[1.69,0,0,-.52]],0xd72a40);
      lathe([[.85,.075,.075,-1.05],[1.36,.19,.18,-.83],[1.61,.23,.21,-.58],[1.69,0,0,-.52]],0xc92136);
      oval(-1.05,.77,0,.18,.18,.18,milk);
      lathe([[.96,0],[.96,.71,.66],[1,.78,.71],[1.13,.78,.71],[1.19,.71,.65],[1.19,0]],milk);
    }
  } else {
    lathe([[-.72,0],[-.72,1.22],[-.65,1.3],[-.52,1.3],[-.46,1.22],[-.46,0]],0x303747,40);
    lathe([[-.48,1.08],[-.37,1.16],[-.29,1.12],[-.26,1.03],[-.02,.99],[.26,.86],[.47,.64],[.61,.32],[.64,0]],0xd2deec,40);
    lathe([[.61,.135],[.82,.135],[.82,.32],[.92,.32],[1,.23],[1,0]],0x394153);
    for(const s of [-1,1]){
      oval(.348*s,-.025,.944,.078,.135,.056,0x1b202b);
      oval(.348*s-.017,.028,.995,.021,.027,.017,0xffffff);
    }
    if(wear==='bow') bow(.68,.4,.545,.29,0xff577c);
    if(wear==='leaf') {
      lathe([[.94,.03],[1.18,.04]],0x418657);
      for(const s of [-1,1]) oval(.18*s,1.17,0,.216,.096,.12,0x80ce76);
    }
    if(wear==='crown'){
      // A folded gold rim with a low back so only three points show from the front.
      lathe([[.77,.135],[.77,.425],[.86,.425],[.875,.405],[.89,.425],[1.04,.435],[1.04,0]],0xffc327,40);
      function rim(i,inside){
        const t=i*tau/40;
        const peak=i<=5||i>=35 ? .44 : i>=15&&i<=25 ? .04 : .31;
        const h=Math.abs(i%10-5)/5*peak;
        const r=.435+h*.42-(inside ? .034 : 0);
        return [r*Math.sin(t),1.04+h,r*Math.cos(t)];
      }
      function strip(a,b,c,d,color){
        faces.push([a,b,c,color],[a,c,d,color]);
      }
      for(let i=0;i<40;i++){
        const a=rim(i,false),b=rim(i+1,false),c=rim(i+1,true),d=rim(i,true);
        const base=j=>[.425*Math.sin(j*tau/40),.89,.425*Math.cos(j*tau/40)];
        strip(base(i),base(i+1),b,a,0xffd32c);
        strip(base(i+1),base(i),d,c,0xe99b1c);
        strip(a,b,c,d,0xffe577);
      }
      for(const side of [-1,0,1]){
        const angle=side*.69;
        oval(.433*Math.sin(angle),.987,.433*Math.cos(angle),.051,.064,.051,0xe02939,12);
      }
    }
  }
  return faces;
}

// Z-buffer keeps the face, tail and accessories hidden behind the model at any angle.
function turntable(canvas,cat,wear){
  const faces=portraitMesh(cat,wear), ctx=canvas.getContext('2d');
  const size=canvas.width, image=ctx.createImageData(size,size), depth=new Float32Array(size*size);
  let yaw=-.19, pitch=.12, pointer;
  function draw(){
    const a=Math.sin(yaw), b=Math.cos(yaw), c=Math.sin(pitch), d=Math.cos(pitch), k=size*(cat && wear && wear!=='bow' ? .27 : .308);
    function project([x,y,z]){
      const r=z*b-x*a;
      return [size/2+k*(x*b+z*a),size*(cat ? .515 : .56)-k*(y*d-r*c),r*d+y*c];
    }
    depth.fill(-10);
    const pixels=image.data;
    pixels.fill(0);
    for(const [p,q,r,color,head] of faces){
      const [x,y,z]=project(p),[u,v,w]=project(q),[l,m,n]=project(r);
      const dx=u-x,dy=v-y,ex=l-x,ey=m-y,area=dx*ey-dy*ex;
      if(area>=-.0001) continue;
      const zx=((w-z)*ey-(n-z)*dy)/area,zy=((n-z)*dx-(w-z)*ex)/area;
      const light=(.5+.4*k*zx+.77*k*zy)/Math.hypot(1,k*zx,k*zy);
      const f=.82+.23*Math.max(0,light)+.08*Math.min(0,light);
      const shine=(!cat && color===0xd2deec)?60*Math.max(0,light)**14:0;
      const red=(color>>16)*f+shine,green=((color>>8)&255)*f+shine,blue=(color&255)*f+shine;
      const left=Math.max(0,Math.ceil(Math.min(x,u,l))),right=Math.min(size-1,Math.max(x,u,l));
      const bottom=Math.min(size-1,Math.max(y,v,m));
      for(let j=Math.max(0,Math.ceil(Math.min(y,v,m)));j<=bottom;j++){
        for(let i=left;i<=right;i++){
          const t=(i-x)*ey-(j-y)*ex,s=dx*(j-y)-dy*(i-x);
          if(t>0 || s>0 || t+s<area) continue;
          const h=z+zx*(i-x)+zy*(j-y), idx=j*size+i;
          if(depth[idx]>=h) continue;
          depth[idx]=h;
          const offset=4*idx;
          let marked=false;
          if(head){
            const vertical=(size*.515-j)/k;
            const X=Math.abs((i-size/2)*b/k-a*(d*h-c*vertical)),Y=d*vertical+c*h;
            marked=(X>.78 && (Math.abs(Y-.28)<.058 || Math.abs(Y-.51)<.058)) ||
              (Y>.82 && X<.31 && ((X-Math.round(X/.22)*.22)/.066)**2+((Y-1.02)/.196)**2<1);
          }
          pixels[offset]=marked?215*f:red;
          pixels[offset+1]=marked?105*f:green;
          pixels[offset+2]=marked?50*f:blue;
          pixels[offset+3]=255;
        }
      }
    }
    const edge=Math.round(size*.005);
    for(let i=size*edge;i<depth.length-size*edge;i++){
      const z=depth[i];
      if(z>-10 && z-Math.min(depth[i-edge],depth[i+edge],depth[i-size*edge],depth[i+size*edge])>.32)
        pixels.set(cat?[92,51,41,255]:[35,39,49,255],4*i);
    }
    ctx.putImageData(image,0,0);
  }
  const rotate=modelControls(canvas,canvas,yaw,pitch,(angle,elevation)=>{
    yaw=angle;
    pitch=elevation;
    draw();
  });
  canvas.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    pointer=e;
  };
  canvas.onpointermove=e=>{
    if(pointer?.pointerId!==e.pointerId) return;
    rotate(e.clientX-pointer.clientX,e.clientY-pointer.clientY);
    pointer=e;
  };
  canvas.onlostpointercapture=()=>pointer=null;
  draw();
}

const mirrorView=document.querySelector('#mirror-view');
async function switchMirror(opening){
  if(mirrorView.dataset.busy) return;
  mirrorView.dataset.busy='true';
  const shade=mirrorView.querySelector('.mirror-shade');
  const motion=!document.body.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    if(opening) mirrorView.showModal();
    if(motion) await shade.animate([{opacity:0},{opacity:1}],{duration:250,easing:'ease-in'}).finished;
    shade.style.opacity=1;
    mirrorView.classList.toggle('revealed',opening);
    if(opening) turntable(mirrorView.querySelector('canvas'),true,equippedStyle());
    if(motion) await shade.animate([{opacity:1},{opacity:0}],{duration:340,easing:'ease-out'}).finished;
    if(!opening) mirrorView.close();
  } finally {
    shade.style.opacity=0;
    delete mirrorView.dataset.busy;
  }
}
mirrorView.oncancel=e=>{e.preventDefault();switchMirror(false);};
mirrorView.querySelector('button').onclick=()=>switchMirror(false);

const mimiStyles={
  bow:{icon:'🎀',name:'蝴蝶结'},hat:{icon:'🎩',name:'黑色礼帽'},
  apple:{icon:'🍎',name:'苹果头套'},scarf:{icon:'🧣',name:'招财围巾'},
  santa:{icon:'🎅',name:'圣诞帽'}
};
const equippedStyle=()=>game.wearing===true?'bow':game.wearing;
const ownsStyle=id=>id==='bow'?game.ribbon:game.accessories?.includes(id);

function dressMimi(title){
  const shop=title!=='衣柜';
  const styles=Object.keys(mimiStyles).filter(id=>shop||ownsStyle(id));
  if(!styles.length)return modal(title,'去服装店看看有没有喜欢的配饰吧。');
  modal(title,`<div class="mimi-fit">
    <canvas width="400" height="400" tabindex="0" aria-label="拖动旋转咪咪"></canvas>
    <div>${styles.map(id=>`<button data-style="${id}">${mimiStyles[id].icon} ${mimiStyles[id].name}</button>`).join('')}</div>
    <button class="apply-fit"></button></div>${title==='服装店'?bellGuide.wardrobe(true):''}`);
  const panel=$('.mimi-fit'), apply=panel.querySelector('.apply-fit');
  let selected=equippedStyle()||styles[0];
  function preview(id){
    selected=id;
    for(const item of panel.querySelectorAll('[data-style]')){
      item.setAttribute('aria-pressed',item.dataset.style===id);
      item.onclick=()=>preview(item.dataset.style);
    }
    turntable(panel.querySelector('canvas'),true,id);
    apply.disabled=!ownsStyle(id)&&(game.cash<5||game.open);
    apply.textContent=ownsStyle(id)?(equippedStyle()===id?'摘下':'戴上'):game.cash<5?'余额不足 · $5':'购买并戴上 · $5 · '+timing.costs.fashion+' 分钟';
  }
  preview(selected);
  apply.onclick=()=>{
    if(!ownsStyle(selected)){
      if(!shop||game.open||game.cash<5||current!=='visit'||parked()[0]!=='fashion')return;
      game.cash-=5;
      if(selected==='bow') game.ribbon=true;
      else (game.accessories??=[]).push(selected);
      advanceTime(timing.costs.fashion);
    }
    game.wearing=equippedStyle()===selected?false:selected==='bow'?true:selected;
    bag.close();
    render(saveGame()?(game.wearing?'戴上了':'摘下了')+mimiStyles[selected].name:'存档不可用');
  };
}
