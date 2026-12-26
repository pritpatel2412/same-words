// A deterministic, seekable 30 fps canvas. All game pixels come from capture.cjs.
const W=1920,H=1080, ctx=document.querySelector('#screen').getContext('2d',{alpha:false});
const black='#090909', white='#fff', {points,play,clip}=capture;
const cache={};
const load=key=>{
  const pic=new Image();
  cache[key]=pic;
  pic.src='assets/'+(key.includes('.')?key:key+'.png');
  return pic.decode();
};
const shots='arrival control listened tagA tagB tagC ready verdict score copied friend park base0 base1 base2 scenes.webp portraits.webp mark.svg'.split(' ');
const ready=Promise.all([...shots,...play.flatMap(s=>s.files)].map(load).concat(
  [document.fonts.load('640 170px Inter'),document.fonts.load('520 50px Inter')]
));
const clamp=x=>Math.min(1,Math.max(0,x));
const u=(t,a,b)=>clamp((t-a)/(b-a));
const ease=(t,a,b)=>{const x=u(t,a,b);return x*x*x*(10+x*(6*x-15))};
const mix=(a,b,p)=>a+(b-a)*p;
const blend=(a,b,p)=>a.map((v,i)=>mix(v,b[i],p));
function group(alpha,draw){
  if(alpha<=0)return;
  ctx.save();ctx.globalAlpha*=clamp(alpha);draw();ctx.restore();
}
function box(x,y,w,h,color,r=0){
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
}
function txt(text,x,y,size,align='left',weight=640,color=white,track=-.053){
  ctx.font=weight+' '+size+'px Inter';
  ctx.letterSpacing=(size*track)+'px';
  ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';
  ctx.fillText(text,x,y);
}
function mask(x,y,w,h,r=0){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.clip();
}
function shade(y,b,from=black,to='#09090900'){
  const g=ctx.createLinearGradient(0,y,0,b);
  g.addColorStop(0,from);g.addColorStop(1,to);
  box(0,Math.min(y,b),W,Math.abs(y-b),g);
}
function scene(name,[cx,cy,k],extra){
  ctx.save();
  ctx.translate(960,540);ctx.scale(k,k);ctx.translate(-cx,-cy);
  ctx.drawImage(cache[name],0,0,W,H);
  if(extra)extra();
  ctx.restore();
}
function art(park,x,y,w,h){
  ctx.drawImage(cache['scenes.webp'],park?1:628,1,625,311,x,y,w,h);
}
function spot(x,y,r,opacity){
  const g=ctx.createRadialGradient(x,y,r*.32,x,y,r);
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,'+opacity+')');
  box(-1920,-1080,5760,3240,g);
}
function cursor(t,keys,hits,alpha=1){
  if(alpha<=0)return;
  let [x,y]=keys[0][1];
  for(let i=1;i<keys.length;i++){
    const a=keys[i-1],b=keys[i],p=ease(t,a[0],b[0]);
    if(t>=a[0]){
      [x,y]=blend(a[1],b[1],p);
      y-=Math.min(35,Math.abs(a[1][0]-b[1][0])*.09)*Math.sin(p*Math.PI);
    }
  }
  group(alpha,()=>{
    ctx.translate(x,y);
    const dt=t-hits.reduce((a,b)=>Math.abs(t-a)<Math.abs(t-b)?a:b);
    if(dt>0 && dt<.48)group((1-dt/.48)**2,()=>{
      ctx.beginPath();ctx.arc(0,0,9+dt*85,0,Math.PI*2);
      ctx.strokeStyle=white;ctx.lineWidth=1.7;ctx.stroke();
    });
    const s=1-.25*Math.exp(-Math.pow(dt/.085,2));
    ctx.scale(s,s);ctx.shadowColor='#000b';ctx.shadowBlur=4;ctx.shadowOffsetY=3;
    const p=new Path2D('M0 0 L2 25 L8 19 L13 29 L18 26 L13 17 L22 17 Z');
    ctx.fillStyle=white;ctx.strokeStyle='#141414';ctx.lineWidth=1.35;ctx.lineJoin='round';
    ctx.fill(p);ctx.stroke(p);
  });
}
function intro(t){
  const p=u(t,0,5),push=ease(t,4.35,5.24);
  // Keep the bag on a shared optical axis as the art enters the playable header.
  const w=1460+90*p-235*push,h=w/2;
  const x=1300-.573*w,y=628-.686*h;
  group(1,()=>{
    mask(x,y,1860-x,h,40);
    art(false,x,y,w,h);
  });
  const g=ctx.createLinearGradient(636,0,1210,0);
  g.addColorStop(0,black);g.addColorStop(.57,'#090909b3');g.addColorStop(1,'#09090900');
  box(0,0,1220,H,g);
  shade(0,y+95);shade(1080,y+h-95);
  group(1-ease(t,4.42,4.95),()=>{
    const f=1-.029*p+.042*push;
    ctx.translate(130-48*push,535);ctx.scale(f,f);
    txt('Who took',0,-22,171);
    txt('the bag?',0,146,171);
  });
}
const lineup=[960,622,1.52];
function establish(t){
  let cam=blend([1085,292,2.08],[960,348,1.505],ease(t,4.95,6.24));
  cam=blend(cam,[720,284,2.49],ease(t,7.24,8.25));
  cam=blend(cam,lineup,ease(t,10.95,12.04));
  scene('arrival',cam,()=>{
    const focus=ease(t,7.6,8.35)*(1-ease(t,10.85,11.44));
    group(focus,()=>spot(659,320,444,.53));
  });
}
function speakers(t){
  const active=play.findIndex(p=>t>=p.start && t<p.end);
  const playing=t>=12.6 && t<play[2].end;
  const pan=ease(t,28.48,29.54);
  const cam=blend(lineup,[637,667,2.28],pan);
  scene(t<12.6?'arrival':playing?'control':'listened',cam,()=>{
    if(playing){
      const x=clip.x,y=clip.y,h=clip.height;
      if(active!==-1){
        const p=play[active],j=Math.min(p.files.length-1,Math.floor((t-p.start)*30+.001));
        ctx.drawImage(cache['base'+active],x,y,clip.width,h);
        ctx.drawImage(cache[p.files[j]],x+p.x,y,p.w,h);
        const dim=ease(t,p.start,p.start+.17)*(1-ease(t,p.end-.21,p.end));
        group(dim*.53,()=>{
          box(x,y,p.x,h,black);box(x+p.x+p.w,y,clip.width-p.x-p.w,h,black);
        });
      }else{
        // Put the true inactive state between performances. Only cover the
        // completed speakers, preserving the next speaker's untouched state.
        const count=t<play[1].start?1:2;
        [0,1,2].forEach(i=>{
          const {x:left,w}=play[i],body=cache[i<count?'listened':'arrival'];
          ctx.drawImage(body,(x+left)*2,y*2,w*2,h*2,x+left,y,w,h);
        });
      }
    }
    cursor(t,[[11.4,[1344,548]],[12.53,points.listen],[12.67,points.listen],[13.22,[1505,432]]],
      [12.58],ease(t,11.61,11.95)*(1-ease(t,12.78,13.18)));
  });
  const a=ease(t,11.5,12.13)*(1-ease(t,28.35,28.73));
  group(a,()=>{
    box(0,0,W,221,black);shade(221,239);
    box(0,827,W,253,black);shade(827,812);
    const b=ease(t,21.48,21.95);
    group(1-b,()=>txt('The bag was behind the seat.',107,162-28*b,82));
  });
  group(ease(t,28.1,28.44),()=>{
    const upper=540+(476-cam[1])*cam[2],lower=540+(871-cam[1])*cam[2];
    box(0,0,W,upper,black);shade(upper,upper+23);
    box(0,lower,W,H,black);shade(lower,lower-12);
  });
  if(t>=21.57 && t<28.6)question(t);
}
// Transform the actual lineup to a poster, keeping portrait assignments in case order.
function question(t){
  const a=ease(t,21.58,22.44)*(1-ease(t,27.83,28.55));
  group(a,()=>box(0,0,W,H,black));
  const photo=cache['portraits.webp'],side=photo.height;
  for(let i=0;i<3;i++){
    const p=ease(t,21.59+i*.083,22.54+i*.083)*(1-ease(t,27.70+i*.065,28.42+i*.065));
    const w=mix(549,552,p),h=mix(235,559,p);
    const x=mix(108+i*575,103+i*581,p),y=mix(340,371,p);
    const z=1.225-.22*p+.052*u(t,22,28);
    group(clamp(6*p),()=>{
      mask(x,y,w,h,30);
      ctx.drawImage(photo,[1,2,0][i]*side,0,side,side,
        x+(w-w*z)/2,y+(h-w*z)/2,w*z,w*z);
      const g=ctx.createLinearGradient(x,y+h,x+.45*w,y+h*.6);
      g.addColorStop(0,'#090909d6');g.addColorStop(1,'#09090900');
      box(x,y,w,h,g);
      if(!window.thumbnail)group(ease(p,.4,.84),()=>txt('ABC'[i],x+39,y+h-42,107));
    });
  }
  const q=ease(t,21.96,22.71)*(1-ease(t,27.66,28.18));
  group(q,()=>txt('Who sounds angry?',960,264+48*(1-q),154,'center'));
}
function decision(t){
  const keys=[
    [29.1,[508,853]],[29.91,points.tagA],[30.4,points.tagA],
    [31.42,points.tagB],[31.83,points.tagB],[32.92,points.tagC],
    [33.53,points.tagC],[34.93,points.select],[35.44,points.select],
    [37.68,points.accuse],[37.9,points.accuse]
  ];
  const cam=blend([637,667,2.28],[951,648,2.4],ease(t,30.3,31.46));
  let pos=blend(cam,[1230,666,2.28],ease(t,31.83,32.94));
  pos=blend(pos,[960,632,1.51],ease(t,33.51,34.96));
  pos=blend(pos,[1160,685,1.94],ease(t,36.18,37.5));
  const id=t<30?'listened':t<31.5?'tagA':t<33?'tagB':t<35?'tagC':'ready';
  scene(id,pos,()=>{
    const p=ease(t,29.54,29.93)*(1-ease(t,33.35,34.69));
    group(p,()=>spot(pos[0],679,346,.55));
    cursor(t,keys,[30,31.5,33,35,37.8],ease(t,29.54,29.8));
  });
  const upper=540+(476-pos[1])*pos[2];
  const lower=540+(871-pos[1])*pos[2];
  group(1,()=>{
    box(0,0,W,upper,black);shade(upper,upper+23);
    box(0,lower,W,H,black);shade(lower,lower-12);
  });
}
function result(t){
  let pos=blend([960,222,2.56],[960,227,2.85],ease(t,38,40.85));
  const travel=ease(t,40.8,41.95);
  pos=blend(pos,[960,453,3.29],travel);
  pos=blend(pos,[950,463,3.61],ease(t,44.0,45.1));
  const bottom=(594-pos[1])*pos[2]+540;
  scene('verdict',pos);
  group(1-travel,()=>{shade(980,860);box(0,980,W,100,black)});
  group(travel,()=>{const top=(323-pos[1])*pos[2]+540;box(0,0,W,top,black);shade(top,top+35)});
  if(bottom<H+25){shade(bottom+2,bottom-40);box(0,bottom,W,H,black)}
  const p=ease(t,43.75,45)*(1-ease(t,46.36,46.93));
  group(p,()=>{box(0,0,W,727,'#09090998');shade(727,794,'#09090998')});
  group(ease(t,46.24,46.68),()=>{
    box(0,0,W,H,black);
    mask(0,319,W,442);
    scene('verdict',[960,888,3.35],()=>{
      cursor(t,[[47.04,[1047,914]],[47.95,points.score]],[47.97],ease(t,47.32,47.6));
    });
    box(0,310,W,86,black);shade(396,443);shade(680,632);box(0,680,W,89,black);
  });
}
function share(t){
  const change=ease(t,49.93,50.64);
  group(1,()=>{
    ctx.translate(0,-H*change);
    mask(0,0,W,H);
    scene('score',[960,402,2.94+.21*ease(t,48,50.34)]);
    shade(1048,995);box(0,1048,W,32,black);
  });
  group(1,()=>{
    ctx.translate(0,H*(1-change));
    mask(0,0,W,H);
    box(0,0,W,H,black);
    mask(0,210,W,787);
    const copied=t>=51.5;
    const z=3.25+.34*ease(t,51.52,53.61);
    scene(copied?'copied':'score',[960,728+(copied?11:0),z],()=>{
      cursor(t,[[50.22,[1003,776]],[51.41,points.copy],[51.54,points.copy],[52.3,[847,752]]],
        [51.5],ease(t,50.3,50.9)*(1-ease(t,51.7,52.18)));
    });
    box(0,0,W,210,black);shade(210,263);shade(997,874);box(0,997,W,83,black);
  });
}
function invitation(t){
  let cam=blend([712,234,2.02],[960,402,1.51],ease(t,54.04,55.12));
  cam=blend(cam,[960,452,1.31],ease(t,55.76,58.72));
  const p=ease(t,58.74,59.26);
  scene('friend',cam);
  group(1,()=>{
    mask(W*(1-p),0,W*p,H);
    let home=blend([960,401,1.31],[960,318,1.56],ease(t,59.12,61.21));
    home=blend(home,[1169,260,2.15],ease(t,61.72,63.68));
    scene('park',home);
  });
}
function finish(t){
  // The seven apertures use the mark.svg path's original rhythm and lengths.
  const p=ease(t,62.49,63.79),q=ease(t,63.77,64.52);
  const z=1.04-.04*u(t,63,70);
  ctx.save();ctx.translate(960,540);ctx.scale(z,z);ctx.translate(-960,-540);
  ctx.globalAlpha*=1-ease(t,63.74,64.18);
  const heights=[8,24,42,22,34,18,8];
  heights.forEach((h,i)=>{
    const pulse=1+.03*Math.sin(t*2.1+i*1.6);
    const x=mix(i*275-1,670+i*89,p),y=mix(-38,527-h*8.5*pulse,p);
    const w=mix(278,66,p),height=mix(1156,h*17*pulse,p);
    group(1,()=>{
      mask(x,y,w,height,33*p);
      if(t<63.8)scene('park',[1169,260,2.15]);
      group(ease(t,62.8,63.94),()=>art(true,202-14*(t-63),73,1824,912));
    });
  });
  ctx.restore();
  group(q,()=>{
    ctx.translate(0,(1-q)*41);
    ctx.drawImage(cache['mark.svg'],600,238,158,158);
    txt('Same Words',783,358,102);
    box(617,493,686,124,white,62);
    txt('Play your first case',960,574,54,'center',620,black,-.042);
    txt('same-words-ten.vercel.app',960,760,63,'center',520,white,-.035);
  });
}
function draw(t){
  box(0,0,W,H,black);
  if(t<5.28)intro(t);
  if(t>=4.8 && t<11.57)group(ease(t,4.8,5.28),()=>establish(t));
  if(t>=11.57 && t<12.04)establish(t);
  if(t>=11.57 && t<29.54)group(ease(t,11.57,12.04),()=>speakers(t));
  if(t>=29.54 && t<38)decision(t);
  if(t>=38 && t<48)result(t);
  if(t>=48 && t<54.43)share(t);
  if(t>=54 && t<62.49)group(1,()=>{
    const p=ease(t,54,54.43);
    mask(0,0,W*p,H);invitation(t);
  });
  if(t>=62.49)finish(t);
}
let loaded=false;
// A short, three-sample shutter during rapid camera moves. Hold the actual
// click frames and the recorded voices at the exact source frame boundary.
const buffer=document.createElement('canvas');buffer.width=W;buffer.height=H;
const shutter=buffer.getContext('2d',{alpha:false});
const travelTimes=[[4.62,6.1],[7.3,8.22],[10.93,12.06],[21.66,22.58],[27.8,29.54],
 [30.4,31.42],[31.84,32.92],[33.58,34.93],[36.2,37.39],[40.85,41.93],[49.98,50.59],[54.46,55.13],[62.52,63.79]];
function render(t){
  if(!travelTimes.some(([a,b])=>t>a && t<b)){draw(t);return}
  for(let i=0;i<3;i++){
    draw(t+(i-1)*.0075);
    shutter.globalAlpha=1/(i+1);shutter.drawImage(ctx.canvas,0,0);
  }
  ctx.drawImage(buffer,0,0);
}
const clock={current:0,get time(){return this.current},set time(t){
  this.current=t;if(loaded)render(t);
}};
window.__timelines=window.__timelines||{};
const timeline=gsap.timeline({paused:true});
timeline.to(clock,{time:70,duration:70,ease:'none'},0);
window.__timelines.main=timeline;
ready.then(()=>{loaded=true;draw(clock.current);window.framesReady=true});
