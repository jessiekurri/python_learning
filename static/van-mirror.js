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
    if(wear) bow(.692,.98,.415,.267,0xf55376);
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
    const a=Math.sin(yaw), b=Math.cos(yaw), c=Math.sin(pitch), d=Math.cos(pitch), k=size*.308;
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
    if(opening) turntable(mirrorView.querySelector('canvas'),true,game.wearing);
    if(motion) await shade.animate([{opacity:1},{opacity:0}],{duration:340,easing:'ease-out'}).finished;
    if(!opening) mirrorView.close();
  } finally {
    shade.style.opacity=0;
    delete mirrorView.dataset.busy;
  }
}
mirrorView.oncancel=e=>{e.preventDefault();switchMirror(false);};
mirrorView.querySelector('button').onclick=()=>switchMirror(false);
