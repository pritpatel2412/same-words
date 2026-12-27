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
const shots='offering cta heardA heardB heardC draft gate perform verify pilot portraits.webp'.split(' ');
const ready=Promise.all([...new Set([...shots,...play.flatMap(s=>s.files)])].map(load).concat(
  [document.fonts.load('640 170px Inter'),document.fonts.load('520 50px Inter'),document.fonts.load('540 62px Hindi','प्लेट')]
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

// The same scale is used for the measured pair from the first frame to the overlay.
const maxPeak=Math.max(...play[0].peaks,...play[1].peaks);
const gray='#a4a4a4', steel='#292929', labels=['Neutral','Happy','Sad','Afraid','Angry'];
function hindi(x,y,size,align='center'){
  ctx.font='530 '+size+'px Hindi';ctx.letterSpacing='0px';ctx.textAlign=align;
  ctx.textBaseline='alphabetic';ctx.fillStyle=white;ctx.fillText(capture.line,x,y);
}
function crop(name,sx,sy,sw,sh,x,y,w,h,r=0){
  const im=cache[name], ratio=im.naturalWidth/1920;
  ctx.save();if(r)mask(x,y,w,h,r);
  ctx.drawImage(im,sx*ratio,sy*ratio,sw*ratio,sh*ratio,x,y,w,h);
  ctx.restore();
}
function arrive(t,start,delay,fn,h=44){
  const p=ease(t,start,start+delay);
  group(p,()=>{ctx.translate(0,(1-p)*h);fn()});
}
function lens(x,y,k,fn){
  ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.translate(-x,-y);fn();ctx.restore();
}
function portrait(i,x,y,w,h,zoom=1){
  const side=cache['portraits.webp'].naturalHeight;
  const z=Math.max(h,w)*zoom;
  ctx.save();mask(x,y,w,h);
  ctx.drawImage(cache['portraits.webp'],[2,0,1][i]*side,0,side,side,x+(w-z)*.5,y+(h-z)*.5,z,z);
  ctx.restore();
}
function heads(t){
  const k=ease(t,0,4.8), n=1-ease(t,0,.89);
  const z=1190+46*k, dx=58*n;
  group(1,()=>{
    ctx.translate(565-dx,0);ctx.scale(-1,1);
    ctx.drawImage(cache['portraits.webp'],-2*z-10,-10-k*18,z*3,z);
  });
  group(1,()=>{
    ctx.translate(W+dx,0);ctx.scale(-1,1);
    mask(0,0,565,H);
    ctx.drawImage(cache['portraits.webp'],-611-33*k,-10-k*17,z*3,z);
  });
  const fade=ctx.createLinearGradient(0,0,W,0);
  for(const [x,c] of [[0,'#09090900'],[380,'#09090900'],[500,black],[1420,black],[1550,'#09090900'],[1920,'#09090900']])fade.addColorStop(x/W,c);
  box(0,0,W,H,fade);
}
function wave(i,x,y,w,h,progress,enter=1,hue=white){
  const step=w/100;
  play[i].peaks.forEach((value,j)=>{
    const q=ease(enter,.58*j/100,.42+.58*j/100);
    const front=Math.exp(-(((j/100-progress)*30)**2));
    const ht=Math.max(step*.62,h*value/maxPeak*q);
    const width=step*.61;
    box(x+j*step,y-ht/2,width,ht,j/100<progress||progress<0?hue:'#747474',width*.5);
    if(front>.02)group(front*.42,()=>box(x+j*step,y-ht/2-9,width,ht+18,white,width*.5));
  });
}
function opening(t,poster=false){
  heads(t);
  if(poster){
    txt('Can you',960,395,178,'center',598);
    txt('hear fear?',960,609,178,'center',598);
    wave(1,545,763,830,132,1.5);
    return;
  }
  const p=(t-.6)/2.56;
  lens(960,399,1+.018*ease(t,0,4.8),()=>{
    txt('Same six Hindi words',960,179,40,'center',500,gray,-.023);
    txt('What did the',960,335,131,'center',580);
    txt('transcript miss?',960,463,131,'center',580);
  });
  [633,793].forEach((y,i)=>{
    txt('AB'[i],516,y+17,51,'left',580);
    wave(i,586,y,646,106,Math.max(0,p),.5+.5*ease(t,.04+i*.12,.84+i*.12));
    txt('2.56 s',1405,y+16,42,'right',535);
  });
  const scan=clamp(p)*646+586;
  group(ease(t,.38,.6)*(1-ease(t,3.25,3.8)),()=>{
    ctx.shadowColor='#ffffffcc';ctx.shadowBlur=16;
    box(scan,549,2,324,'#ffffffaa');
    for(const y of [549,872])box(scan-7,y,16,4,white,2);
  });
}
function game(t){
  const C=t>50;
  const bg=C?(t<60.92?'heardB':'heardC'):(t<13.66?'offering':t<16.74?'heardA':'heardB');
  let cam=blend([1044,291,2.25],[960,328,1.54],ease(t,4.61,5.56));
  cam=blend(cam,[749,289,2.31],ease(t,6.46,7.50));
  cam=blend(cam,[771,608,2.27],ease(t,9.55,10.93));
  cam=blend(cam,[772,613,2.34],ease(t,11,17));
  if(C){
    cam=blend([960,527,1.54],[1316,628,2.62],ease(t,56.13,57.9));
    cam=blend(cam,[1331,623,2.87],ease(t,58.1,61.21));
  }
  scene(bg,cam,()=>{
    for(const take of play)if(t>=take.start&&t<take.end){
      const index=Math.min(take.files.length-1,Math.floor((t-take.start)*30+1e-4));
      ctx.drawImage(cache[take.files[index]],clip.x+take.x,clip.y,take.w,clip.height);
    }
    if(!C)group(ease(t,9.51,10.75),()=>{box(1146,414,395,475,black)});
    if(C){
      spot(1335,622,333,.9*ease(t,56.15,57.87));
      cursor(t,[[56.6,[997,535]],[58.04,points.playC]],[58.20],ease(t,56.7,57.3)*(1-ease(t,58.3,58.7)));
    }else{
      group(ease(t,6.9,7.55)*(1-ease(t,9.5,10.3)),()=>spot(683,312,448,.74));
      const x=blend([581,635],[959,635],ease(t,13.57,14.23));
      group(ease(t,10.6,11.2)*(1-ease(t,16.7,17.3)),()=>spot(...x,595,.56));
      cursor(t,[[9.62,[743,400]],[10.94,points.playA],[13.41,points.playA],[14.09,points.playB]],[11.1,14.18],
        ease(t,9.68,10.18)*(1-ease(t,11.3,11.64)+ease(t,13.19,13.53)-ease(t,14.32,14.71)));
    }
  });
  shade(1080,978);shade(0,98);
}
function identical(t){
  const shrink=ease(t,21.74,22.62);
  lens(960,540,1.04-.04*ease(t,17,19.22),()=>{
    hindi(960,220,89);
    txt('The plate was in front of the idol.',960,305,49,'center',465,gray,-.028);
  });
  for(let i=0;i<2;i++){
    const y=491+i*187-52*shrink;
    const p=ease(t,17.05+i*.12,17.85+i*.12);
    group(p,()=>{
      mask(230,y-66,132,132,66);portrait(i,230,y-66,132,132,1.22);
    });
    txt('AB'[i],405,y+20,59,'left',550);
    wave(i,513,y,868,131,1.5,p);
    txt('2.56 s',1658,y+20,56,'right',540);
  }
  const brace=ease(t,18.4,19.4);
  group(brace,()=>{
    const y=826-52*shrink,w=860*brace;
    box(513,y,w,2,'#777');for(const x of [513,513+w])box(x,y-13,3,28,gray,2);
    group(1-shrink,()=>txt('2.56 seconds',944,y+76,41,'center',500,gray,-.022));
  });
  arrive(t,21.95,.51,()=>txt('Where’s the clue?',960,923,84,'center',580));
}

// Lab views use the real stage and detail bounds, at the original aspect ratio.
function stage(name,y,x=174,w=1572){
  const height=name==='gate'?278:264;
  crop(name,438,308,1044,height,x,y,w,height*w/1044);
}
function lab(t){
  const out=ease(t,32.67,33.53);
  lens(960,390,1+.023*ease(t,24.9,30.7),()=>{
    const name=t<30.97?'draft':'gate';
    stage(name,135);
    group(ease(t,28.9,29.24)*(1-ease(t,31.16,31.60)),()=>{
      ctx.translate(174-438*1572/1044,135-308*1572/1044);ctx.scale(1572/1044,1572/1044);
      cursor(t,[[29.33,[645,472]],[30.86,points.gate]],[30.97]);
    });
  });
  arrive(t,25.08,.54,()=>txt('The offering',965,701,45,'center',500,gray,-.03));
  const p=ease(t,26.84,28.02);
  group(1,()=>{
    mask(183,710,1550*p,183);
    hindi(960,849,101);
  });
  if(out>0)group(out,()=>{box(0,0,W,H,black);prism(t)});
}
function prism(t){
  const drift=1-ease(t,32.64,34.02);
  const z=ease(t,37.34,38.24);
  const end=ease(t,41.18,41.97);
  const x=mix(485,960,end),y=mix(619,196,end);
  group(1-end,()=>{
    crop('offering',400,128,1120,280,174,110+drift*70,1572,393,43);
    for(let i=0;i<5;i++){
      const b=638+75*i, q=ease(t,33.1+.115*i,34.1+.115*i), hi=capture.scores[i];
      group(q,()=>{
        txt(labels[i],1020,b,35,'left',500,white,-.03);
        box(1191,b-19,411,12,steel,6);
        box(1191,b-19,Math.max(2,411*q*hi/100),12,white,6);
        txt(hi.toFixed(1)+'%',1731,b,35,'right',540,white,-.025);
        if(i>0){
          const move=ease(t,34.45,35.5);
          const at=1191+411*(1-.7*move);
          group(move,()=>box(at,b-29,3,32,gray,1));
        }
      });
    }
    arrive(t,34,.64,()=>txt('Prism · Top non-neutral score · 30% limit',179,913,35,'left',470,gray,-.023));
    group(1-clamp(z*2),()=>txt('30%',179,837-66*z,186,'left',560));
    group(clamp(z*2-1),()=>txt('1.7%',179,837+70*(1-z),193,'left',560));
  });
  hindi(x,y,61);
}
function branchPath(i,p){
  const x=960+563*(i-1);
  return [960+(x-960)*p*p*(3-2*p),248+231*p+26*Math.sin(2*Math.PI*p)];
}
function assign(t){
  hindi(960,196,61);
  for(let i=0;i<3;i++){
    const start=42.01+i*.5,arrival=start+.99;
    const p=ease(t,start,arrival);
    const x=960+563*(i-1);
    ctx.save();ctx.lineWidth=3;ctx.strokeStyle='#515151';ctx.beginPath();
    for(let j=0;j<=75;j++)ctx.lineTo(...branchPath(i,p*j/75));
    ctx.stroke();ctx.restore();
    const wavelet=(t-start)/1.5%1;
    if(wavelet>=0){
      const [tx,ty]=branchPath(i,wavelet);
      group(Math.sin(Math.PI*wavelet),()=>{ctx.shadowColor='#fff';ctx.shadowBlur=12;box(tx-5,ty-5,10,10,white,5)});
    }
    const q=ease(t,arrival-.18,arrival+.51);
    group(q,()=>{
      const w=496, top=477+60*(1-q),h=294;
      group(1,()=>{
        mask(x-w/2,top,w,h,40);
        portrait(i,x-w/2,top,w,h,1+.06*ease(t,arrival,49.95));
        const g=ctx.createLinearGradient(0,top+70,0,top+h);
        g.addColorStop(0,'#09090900');g.addColorStop(1,'#090909ed');
        box(x-w/2,top,w,h,g);
        txt('ABC'[i],x-200,top+h-46,86,'left',570);
        wave(i,x-105,top+h-78,302,56,1.5,q);
      });
    });
  }
  const change=ease(t,46.44,47.05);
  group(1-clamp(change*2),()=>txt('Python assigns the roles',960,913-46*change,71,'center',575));
  group(clamp(change*2-1),()=>txt('Only one gets fear.',960,913+46*(1-change),71,'center',575));
}
function speak(t){
  const f=ease(t,50.88,51.82);
  stage('perform',119+41*(1-f));
  txt('Sarvam’s latest TTS model',960,677,80,'center',565);
  for(let i=0;i<3;i++){
    const x=200+530*i;
    const p=ease(t,51.3+.36*i,52.92+.36*i);
    txt('ABC'[i],x,855,61,'left',550);
    wave(i,x+77,836,375,130,(t-52.2)*.5,p);
  }
}
function transcribe(t){
  const end=ease(t,65.44,66.34);
  const top=mix(101,62,end);
  stage('verify',top);
  for(let i=0;i<3;i++){
    const y=623+i*128;
    const p=ease(t,62.48+i*.31,63.31+i*.31);
    group((1-clamp(2*end))*ease(t,61.12+.11*i,61.76+.11*i),()=>{
      txt('ABC'[i],218,y,53,'left',560);
      wave(i,304,y-18,424,82,1.5,1);
      box(775,y-18,165*p,2,gray,1);
      group(p,()=>hindi(1010+(1-p)*49,y,60,'left'));
    });
  }
  group(clamp(2*end-1),()=>{
    txt('68 / 72',174,788,188,'left',565);
    txt('exact transcript matches',181,885,50,'left',490,gray,-.03);
    // Count only. The cells are not ordered by case.
    for(let i=0;i<72;i++){
      const col=i%12,row=Math.floor(i/12),p=ease(t,65.65+i*.024,66.27+i*.024);
      const h=48*p;
      box(932+col*67,555+row*61+(48-h)/2,44,h,i<68?white:steel,12);
    }
  });
}
function pitch(t){
  const c=ease(t,73.59,74.09),b=ease(t,75.43,75.96),a=ease(t,75.97,76.39);
  const q=ease(t,76.4,77.06);
  group(1-clamp(q*2),()=>txt('Pitch range',172,226-51*q,118,'left',580));
  group(clamp(q*2-1),()=>txt('Did you hear fear?',172,226+51*(1-q),113,'left',580));
  for(let i=0;i<3;i++){
    const y=395+i*214,x=490;
    const on=[a,b,c][i],v=play[i].range;
    const p=ease(t,70.9+.14*i,72.12+.14*i);
    const focus=i===1?1:.99-.4*q;
    group(focus,()=>{
      const z=i===1?10*b:0;
      group(1,()=>{mask(180-z,y-81-z,162+2*z,162+2*z,100);portrait(i,180-z,y-81-z,162+2*z,162+2*z,1.08)});
      txt('ABC'[i],381,y+25,73,'left',545);
      box(x,y-10,809,20,steel,10);
      box(x,y-10,809*v/25*p,20,white,10);
      txt(v.toFixed(1),1450,y+18,56,'right',535);
      group(on,()=>txt(['Neutral','Afraid','Angry'][i],1731,y+19+(1-on)*29,53,'right',560));
    });
  }
  txt('Semitones',1450,245,37,'right',450,gray,-.018);
}
function pilot(t){
  const move=ease(t,85.8,86.77);
  const sad=ease(t,92.71,93.25)*(1-ease(t,95.32,96.07));
  txt('Blind listening test · English',175,177,35,'left',470,gray,-.02);
  txt('Did the emotion come through?',171,304,110,'left',575,white,-.056);
  group(1-clamp(2*move),()=>{
    const z=ease(t,80.96,82.05);
    crop('pilot',440,398.25,512,284,919+100*(1-z)+183*move,419,827,459,35);
    arrive(t,81,.53,()=>txt('3 listeners',170,586,118,'left',580));
    arrive(t,83.56,.53,()=>txt('30 clips each',173,727,100,'left',525,gray));
  });
  group(move,()=>{
    lens(960,668,1+.02*sad,()=>{
      const entry=ease(t,86.4,87.2);
      group(entry,()=>{
        txt('37',171,680,190,'left',575,white,-.078);
        txt('/ 90',401,680,154,'left',445,gray,-.067);
        txt('emotion labels matched',175,775,45,'left',500,white,-.04);
        txt('3 listeners × 30 clips',175,838,35,'left',460,gray,-.022);
      });
      for(let i=0;i<5;i++){
        const y=503+91*i;
        group(i===2?1:1-.53*sad,()=>{
          txt(labels[i],905,y+12,36,'left',505,white,-.038);
          for(let j=0;j<18;j++){
            const p=ease(t,86.07+.11*i+.044*j,86.62+.11*i+.044*j);
            const h=(38+(i===2&&j<4?17*sad:0))*p;
            box(1084+j*29.7,y-h/2,18,h,j<capture.counts[i]?white:steel,9);
          }
          txt(capture.counts[i]+'/18',1745,y+12,36,'right',520,white,-.028);
        });
      }
    });
  });
}
function invite(t){
  const k=ease(t,96.68,97.94);
  const reveal=ease(t,98.02,98.72);
  const w=1572, y=107+46*(1-k);
  crop('cta',400,128,1120,280,174,y,w,w/4,43);
  group(1-clamp(2*reveal),()=>wave(1,347,730,1226,198,1.5));
  group(clamp(2*reveal-1),()=>{
    txt('Play a case.',960,737+45*(1-reveal),156,'center',570);
    box(597,817,726,102,white,51);
    txt('same-words-ten.vercel.app',960,884,47,'center',550,black,-.032);
  });
}

// Every edit is seekable. Slide the outgoing and incoming planes on the same
// eased curve so no crossfade creates an imaginary in-between app state.
const edits=[
  [0,opening], [5,game,'iris'], [17.2,identical,'up'], [25,lab,'up'], [42,assign],
  [51,speak,'up'], [56.1,game,'iris'], [61.3,transcribe,'up'], [71,pitch,'up'],
  [81,pilot,'up'], [97,invite,'iris']
];
function draw(t){
  box(0,0,W,H,black);
  for(let i=1;i<edits.length;i++){
    const [time,next,kind]=edits[i], prior=edits[i-1][1];
    if(t>=time+.4)continue;
    if(!kind){if(t<time){prior(t);return}continue}
    if(t<=time-.4){prior(t);return}
    const p=ease(t,time-.4,time+.4);
    if(kind==='up'){
      group(1,()=>{ctx.translate(0,-p*H);mask(0,0,W,H);prior(t)});
      group(1,()=>{ctx.translate(0,(1-p)*H);mask(0,0,W,H);next(t)});
    }else{
      lens(960,540,1+.09*p,()=>prior(t));
      group(1,()=>{
        const w=1920*p,h=1080*(.72+.28*p);
        mask((1920-w)/2,(1080-h)/2,w,h,72*(1-p));
        lens(960,540,1.17-.17*p,()=>next(t));
      });
    }
    return;
  }
  invite(t);
}
const buffer=document.createElement('canvas');buffer.width=W;buffer.height=H;
const shutter=buffer.getContext('2d',{alpha:false});
function render(t){
  // A short three-sample shutter only on travel frames, away from playback.
  if(!edits.some(([at,_,kind])=>kind&&Math.abs(t-at)<.39) &&
      ![7.1,10.15,13.93,33.05,41.59,57.1,63.4,66,76.75,86.34].some(at=>Math.abs(t-at)<.38)){
    draw(t);return;
  }
  for(let i=0;i<3;i++){
    draw(t+(i-1)*.006);
    shutter.globalAlpha=1/(i+1);shutter.drawImage(ctx.canvas,0,0);
  }
  ctx.drawImage(buffer,0,0);
}
// Two seconds of warm-up are trimmed on a keyframe, before the 104s mix.
let loaded=false;
const clock={current:0,get time(){return this.current},set time(t){
  this.current=t;if(loaded)render(Math.max(0,t-2));
}};
window.__timelines=window.__timelines||{};
const timeline=gsap.timeline({paused:true});
timeline.to(clock,{time:106,duration:106,ease:'none'},0);
window.__timelines.main=timeline;
ready.then(()=>{loaded=true;render(Math.max(0,clock.current-2));window.framesReady=true});
