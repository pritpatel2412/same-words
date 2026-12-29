// SAME WORDS • finale. Shots are real product pixels. Film graphics use the
// approved source art, measured PCM peaks and the time-stamped public counts.
const W=1920,H=1080,ctx=document.querySelector('#screen').getContext('2d',{alpha:false});
const {play,points:P,proof:lab,evidence}=capture;
const black='#090909', white='#fff', gray='#a6a6a6';
const cache={}, peak=Math.max(...play.flatMap(v=>v.peaks));
function load(key){
  const img=new Image();
  cache[key]=img;
  img.decoding='sync';
  const fetched=new Promise((ok,fail)=>{
    img.onload=ok;
    img.onerror=()=>fail(new Error('Missing shot '+key));
  });
  img.src='assets/'+key+(key.includes('.')?'':'.jpg');
  return fetched;
}
// Load the title first. Decode the large product shots at first paint.
const titleReady=Promise.all([
  load('portraits.webp'),
  document.fonts.load('610 122px Inter'),document.fonts.load('500 40px Inter'),
  document.fonts.load('540 62px Hindi','बोतल')
]);
const ready=Promise.all([titleReady,...[...new Set([...capture.shots,'mark.svg','playing',
  ...play.flatMap(s=>s.files)])].map(load)]);
const clamp=p=>Math.max(0,Math.min(1,p)), norm=(t,a,b)=>clamp((t-a)/(b-a));
const ease=(t,a,b)=>{let x=norm(t,a,b);return x*x*x*(10+x*(6*x-15))};
const expo=(t,a,b)=>1-(1-norm(t,a,b))**4;
const lerp=(a,b,p)=>a+(b-a)*p;
const blend=(a,b,p)=>a.map((v,i)=>lerp(v,b[i],p));
const hold=(t,a,b,d=.33)=>ease(t,a,a+d)*(1-ease(t,b-d,b));
function path(t,keys,arc=0) {
  let at=keys[0][1];
  for(let i=1;i<keys.length;i++){
    const [s,A]=keys[i-1],[e,B]=keys[i];
    if(t<s)break;
    const u=ease(t,s,e);
    at=blend(A,B,u);
    if(arc) at[1]-=Math.min(arc,Math.abs(A[0]-B[0])*.12)*Math.sin(u*Math.PI);
  }
  return at;
}
function group(a,fn){
  if(a<=0)return;
  ctx.save();ctx.globalAlpha*=clamp(a);fn();ctx.restore();
}
function rect(x,y,w,h,r=0){
  ctx.beginPath();ctx.roundRect(x,y,w,h,Math.max(0,r));
}
function box(x,y,w,h,col,r=0){
  ctx.fillStyle=col;rect(x,y,w,h,r);ctx.fill();
}
function mask(x,y,w,h,r=0){rect(x,y,w,h,r);ctx.clip()}
function txt(str,x,y,px,align='left',weight=600,col=white,tracking=-.05,font='Inter'){
  ctx.font=weight+' '+px+'px '+font;ctx.letterSpacing=px*tracking+'px';
  ctx.textBaseline='alphabetic';ctx.textAlign=align;ctx.fillStyle=col;
  ctx.fillText(str,x,y);
}
function grad(y1,y2,a=black,b='#09090900'){
  const fill=ctx.createLinearGradient(0,y1,0,y2);
  fill.addColorStop(0,a);fill.addColorStop(1,b);
  box(-1,Math.min(y1,y2),W+2,Math.abs(y1-y2),fill);
}
function isolate(x,y,r,a){
  if(a<=0)return;
  const g=ctx.createRadialGradient(x,y,r*.47,x,y,r);
  g.addColorStop(0,'#09090900');g.addColorStop(1,'rgba(9,9,9,'+a+')');
  box(-W,-H,3*W,3*H,g);
}
function lens(x,y,k,fn){
  group(1,()=>{ctx.translate(x,y);ctx.scale(k,k);ctx.translate(-x,-y);fn()});
}
function crop(key,sx,sy,sw,sh,x,y,w,h,r=0){
  const img=cache[key], scale=img.naturalWidth/W;
  group(1,()=>{if(r)mask(x,y,w,h,r);
    ctx.drawImage(img,sx*scale,sy*scale,sw*scale,sh*scale,x,y,w,h);
  });
}
function scene(key,[x,y,z],fn){
  group(1,()=>{
    ctx.translate(960,540);ctx.scale(z,z);ctx.translate(-x,-y);
    ctx.drawImage(cache[key],0,0,W,H);
    if(fn)fn(z);
  });
}
function pointer(t,keys,hits,a=1,size=1){
  group(a,()=>{
    const [x,y]=path(t,keys,35);
    ctx.translate(x,y);
    const d=t-hits.reduce((a,b)=>Math.abs(t-a)<Math.abs(t-b)?a:b);
    if(d>=0&&d<.48)group((1-d/.48)**2,()=>{
      ctx.beginPath();ctx.arc(0,0,9+95*d,0,Math.PI*2);
      ctx.strokeStyle=white;ctx.lineWidth=1.8;ctx.stroke();
    });
    const s=size*(1-.23*Math.exp(-((d/.08)**2)));
    ctx.scale(s,s);ctx.shadowColor='#000b';ctx.shadowBlur=4;ctx.shadowOffsetY=3;
    const shape=new Path2D('M0 0 L2 26 L8 20 L13 30 L18 27 L13 17 L23 17 Z');
    ctx.lineJoin='round';ctx.strokeStyle='#101010';ctx.lineWidth=1.6;
    ctx.fillStyle=white;ctx.fill(shape);ctx.stroke(shape);
  });
}
function face(i,x,y,w,h,r,zoom=1) {
  const source=cache['portraits.webp'],side=source.naturalHeight;
  const size=Math.max(w,h)*zoom;
  group(1,()=>{
    mask(x,y,w,h,r);
    ctx.drawImage(source,i*side,0,side,side,x+(w-size)*.5,y+(h-size)*.35,size,size);
  });
}
function wave(i,x,y,w,h,p=2,enter=1,n=64){
  const a=play[i].peaks,step=w/n;
  for(let j=0;j<n;j++){
    let v=n===128?a[j]:Math.max(a[j*2],a[j*2+1]);
    const q=ease(enter,j/n*.57,.42+j/n*.57);
    const height=Math.max(Math.min(6,step*.74),v*h*q/peak);
    const fw=Math.min(step*.61,7),lead=Math.exp(-(((j/n-p)*30)**2));
    box(x+step*(j+.5)-fw*.5,y-height*.5-lead*5,fw,height+10*lead,
        j/n>p?'#686868':white,fw*.5);
  }
}
function opening(t,poster=false) {
  const step=522, shrink=ease(t,3.38,4.32);
  group(1-ease(t,3.32,3.84),()=>{
    txt('Which voice sounds sad?',960,(poster?251:227)-68*shrink,poster?141:128,'center',612);
    if(!poster)txt('Three suspects. Exactly the same words.',960,959+80*shrink,40,'center',500,'#ccc',-.036);
  });
  for(let i=0;i<3;i++){
    const q=poster?1:expo(t,-.16+i*.1,.91+i*.12), z=poster?1:ease(t,.3,3.4);
    const [x,y,w,h]=blend([190+i*step,(poster?322:312)+(1-q)*37,496,poster?612:568],
      [160+i*540.94,613,518,218],shrink);
    group(1,()=>{
      mask(x,y,w,h,40-11*shrink);
      box(x,y,w,h,'#141414');
      const width=lerp(w,.745*w,shrink);
      face(i,x+w-width,y,width,lerp(h-30,h*1.46,shrink),0,1.06-.045*q+.037*z);
      grad(y+h,y+h*.47,'#141414','#14141400');
      txt('ABC'[i],x+33,y+92,68,'left',590);
      group(1-shrink,()=>wave(i,x+39,y+h-92,w-78,112,2,poster?1:.38+.62*expo(t,i*.32,1.2+i*.32)));
    });
  }
}


function game(t){
  const base=t<20.3?'scene':t<24.9?'heardAll':t<26.4?'tagA':t<27.9?'tagB':t<29.15?'tagC':'ready';
  const cam=path(t,[
    [3.6,[960,439,1.43]],[4.6,[960,439,1.43]],[6.42,[1036,315,1.64]],
    [7.59,[732,289,2.26]],[8.65,[728,294,2.28]],[9.75,[960,481,1.45]],
    [10,[960,481,1.45]],[10.74,[648,631,2.05]],[12.56,[637,632,2.11]],
    [13.45,[960,631,2.07]],[16.04,[960,635,2.14]],
    [16.85,[1272,633,2.05]],[20.02,[1284,633,2.12]],
    [21.04,[960,647,1.43]],[23.66,[960,647,1.43]],
    [24.82,[667,678,2.09]],[25.53,[667,678,2.09]],
    [26.38,[959,672,2.16]],[26.95,[959,672,2.16]],
    [27.84,[1270,663,2.07]],[28.66,[1270,663,2.07]],
    [29.24,[1251,671,1.99]],[30.4,[1240,718,1.97]],[30.8,[1240,718,2.03]]
  ]);
  scene(base,cam,()=>{
    // Active native tile, plus the actual previously heard states.
    if(t>=10.3 && t<20.30){
      for(const v of play){
        if(t<v.start)continue;
        if(t>=v.start+v.duration){
          const start=Math.max(489,v.y);
          crop('heardAll',v.x,start,v.w,v.h+v.y-start,v.x,start,v.w,v.h+v.y-start);
        }else{
          const n=Math.min(v.files.length-1,Math.floor((t-v.start)*30+.00001));
          ctx.drawImage(cache[v.files[n]],v.x,v.y,v.w,v.h);
        }
      }
      if(t<16.7)ctx.drawImage(cache.playing,1379,418,154,70);
    }
    const light=path(t,[[9,P.cardA],[12.56,P.cardA],[13.43,P.cardB],[16.03,P.cardB],
      [16.82,P.cardC],[21,P.cardC],[23,P.cardA],[25.52,P.cardA],[26.4,P.cardB],[26.96,P.cardB],[27.84,P.cardC]]);
    isolate(...P.evidence,528,.73*hold(t,6.5,9.45,.64));
    isolate(...light,354,.83*(hold(t,10,20.96,.7)+hold(t,23.74,29.86,.68)));
    pointer(t,[[8.67,[1130,542]],[9.83,P.playAll]],[9.90],hold(t,8.67,10.31,.31),1.18);
    pointer(t,[[23.6,[902,851]],[24.81,P.tagA],[25.48,P.tagA],[26.29,P.tagB],
      [26.98,P.tagB],[27.79,P.tagC],[28.49,P.tagC],[29.05,P.select],
      [29.56,P.select],[30.42,P.accuse]],[24.9,26.4,27.9,29.15,30.5],hold(t,23.6,30.92,.22));
  });
  group(hold(t,3.9,10.5,.5),()=>grad(1080,895));
  group(hold(t,10.05,20.8,.35),()=>grad(0,184));
  group(hold(t,9.96,20.8,.26),()=>{
    grad(912,835);box(0,910,W,170,black);
    txt('The bottle was on the stone.',960,970,49,'center',500,white,-.027);
  });
  const pick=hold(t,20.48,24.13,.49);
  group(pick,()=>{
    box(0,0,1920,232,black);grad(232,303);
    txt('Who would you pick?',960,185+28*(1-pick),95,'center');
  });
}
function verdict(t){
  const cam=path(t,[[30.55,[960,339,1.48]],[31.43,[960,248,2.51]],
    [32.58,[960,248,2.56]],[33.75,[960,433,2.45]],[34.81,[960,449,2.48]],
    [35.85,[973,504,2.75]],[36.5,[973,504,2.75]]]);
  scene(t<35.9?'verdict':'replayVerdict',cam,()=>{
    pointer(t,[[34.32,[897,608]],[35.81,P.replayVerdict]],[35.9],hold(t,34.39,36.18,.27),.81);
  });
  grad(1080,991);grad(0,60);
}
function listenAgain(t){
  const p=clamp((t-36.15)/3.6),move=ease(t,35.7,39.84);
  const w=1310,xx=302;
  group(1,()=>{
    face(2,209,142,236,236,118,1+.044*move);
    txt('C',489,255,110,'left',610);
    txt('Sad',494,326,50,'left',490,gray,-.027);
    txt(capture.line,1700,263,68,'right',530,white,0,'Hindi');
    txt('The bottle was on the stone.',1700,341,42,'right',470,gray,-.026);
  });
  const a=xx+w*1.1/3.6,b=xx+w*1.5/3.6;
  const flash=ease(t,37,37.25)*(1-ease(t,39.45,39.9));
  group(flash,()=>{
    box(a,444,b-a,330,'#ffffff11',9);
    box(a,446,2,328,'#aaa');box(b,446,2,328,'#aaa');
    box(a,801,b-a,2,gray);
    txt('Pause',(a+b)/2,865,42,'center',510,white,-.025);
  });
  wave(2,xx,606,w,305,p,1,128);
  group(hold(t,36.04,39.87,.22),()=>{
    const cursor=xx+w*p;
    ctx.shadowColor='#fff8';ctx.shadowBlur=15;
    box(cursor,438,3,344,white,2);
    for(const y of [434,780])box(cursor-6,y,15,6,white,3);
  });
}
function share(t){
  const frame=t<40.65?'closed':t<44?'score':'copied';
  const cam=path(t,[[39.74,[726,277,2.22]],[40.65,[711,270,2.28]],
    [40.651,[960,504,1.35]],[41.42,[960,488,2.09]],[42.56,[960,488,2.2]],
    [43.68,[960,756,2.44]],[45.65,[960,780,2.53]]]);
  scene(frame,cam,()=>{
    if(t<40.65){
      pointer(t,[[39.85,[770,284]],[40.59,P.score]],[40.65],ease(t,39.84,40.09));
    }else {
      pointer(t,[[42.48,[1112,644]],[43.9,P.copy],[44.13,P.copy],[44.67,[1163,832]]],
        [44],hold(t,42.5,44.86,.3),.86);
    }
  });
  grad(0,64);grad(1080,1006);
}
function friend(t){
  const cam=path(t,[[45.7,[950,337,1.53]],[46.45,[960,348,1.52]],[47.36,[960,448,1.49]],
    [47.88,[960,448,1.49]],[49.19,[850,410,2.12]]]);
  scene('friend',cam,()=>{
    pointer(t,[[47.66,[1176,610]],[49.2,P.lab]],[49.35],ease(t,47.66,48.06));
  });
  grad(1080,957);
}


function labShot(t){
  const toPipe=ease(t,50.34,51.7);
  const z=lerp(1.62,1.58,toPipe), cx=960,cy=lerp(282,830,toPipe);
  const shift=t<51.08?0:lab.pipeline.scrollY;
  const source=t<51.08?'lab':t<52.13?'pipeline':'perform';
  scene(source,[cx,cy-shift,z],()=>{
    pointer(t,[[51.14,[938,375]],[52.05,lab.pipeline.points.perform]],[52.13],hold(t,51.14,52.62,.32),1.05);
  });
  // Keep adjacent studies completely outside the highlighted stage.
  grad(0,153);grad(1080,860);
  group(ease(t,51.45,52.07),()=>{
    grad(118,244);box(0,0,W,118,black);
    grad(827,773);box(0,827,W,253,black);
    txt('Sarvam’s latest TTS model',960,928,57,'center',560,white,-.04);
  });
}
function mapVoices(t){
  const y=220;
  txt(capture.line,960,y,79,'center',533,white,0,'Hindi');
  for(let i=0;i<3;i++){
    const x=450+510*i;
    const lead=t-54.2-i*.08;
    const q=ease(lead,0,.7);
    const a=lerp(960,x,q);
    group(q,()=>{
      const k=ease(lead,.33,.87);
      ctx.beginPath();ctx.strokeStyle='#666';ctx.lineWidth=2.5;
      ctx.moveTo(960,294);ctx.bezierCurveTo(960,386,a,319,a,412);ctx.stroke();
      const p=norm(lead,.23,1.23);
      group(Math.sin(p*Math.PI),()=>{
        const xx=lerp(960,a,p*p*(3-2*p)),yy=294+118*p+29*Math.sin(p*2*Math.PI);
        box(xx-6,yy-6,12,12,white,6);
      });
      const r=132-12*(1-k);
      face(i,x-r,598-r,2*r,2*r,r,1+.035*ease(t,55,58));
      txt('ABC'[i],x-192,879,56,'left',575);
      wave(i,x-124,858,321,102,2,ease(lead,.5,1.28));
    });
  }
}
function reader(t){
  const m=lab.reader.boxes.card;
  const cam=path(t,[[57.55,[1224,533,2.08]],[58.48,[1224,533,2.2]],
    [59.9,[1224,467,2.38]],[62.2,[1224,455,2.5]],
    [63.87,[1224,489,2.54]],[64.75,[1224,489,2.54]],
    [66.35,[1224,544,2.24]]]);
  scene('reader',cam,()=>{
    // Show just the Reader. The adjacent benchmark is a different experiment.
    box(0,0,m.x-4,H,black);box(m.x+m.width+4,0,W,H,black);
    box(0,0,W,m.y-3,black);box(0,m.y+m.height+3,W,H,black);
    const row=lerp(445,495,ease(t,61.6,62.5));
    group(hold(t,58.88,65.63,.55),()=>{
      const k=ease(t,58.88,59.42);
      rect(984,row-23,480*k,46,10);
      ctx.strokeStyle='#fffc';ctx.lineWidth=1.3;ctx.stroke();
    });
    pointer(t,[[65.16,[1370,566]],[66.62,lab.reader.points.link]],
      [66.75],hold(t,65.12,66.98,.28));
  });
}
function report(t){
  const y=path(t,[[66.7,[960,345,1.56]],[68.1,[960,387,1.65]],
    [69.48,[960,804,1.65]],[70.09,[960,806,1.66]],
    [71.6,[960,799,1.755]]]);
  if(t>=70.14)y[1]-=lab.sad.scrollY;
  scene(t<70.14?'report':'sad',y,()=>{
    const pos=t<70.14?846:541;
    group(hold(t,69.4,71.95,.26),()=>{
      box(440,pos-132,1040,105,'#090909a3',10);
      box(440,pos+26,1040,110,'#090909a3',10);
    });
    const off=t<70.14?305:0;
    pointer(t,[[69.01,[1060,off+591]],[70.05,[686,off+541]],[70.28,[686,off+541]],[70.88,[625,off+602]]],
      [70.14],hold(t,69,70.97,.37));
  });
  grad(1080,936);grad(0,76);
  group(ease(t,68.8,69.5),()=>{grad(129,175);box(0,0,W,129,black)});
}
function glyph(x,y,r,q){
  const z=Math.round(28+227*q),ink='rgb('+z+','+z+','+z+')';
  const k=Math.round(183-174*q),dark='rgb('+k+','+k+','+k+')';
  box(x-r,y-r,r*2,r*2,ink,r);
  for(const dx of [-32,32]) box(x+dx-7.5,y-26,15,15,dark,7.5);
  ctx.strokeStyle=dark;ctx.lineCap='round';ctx.lineWidth=9;
  ctx.beginPath();ctx.moveTo(x-30,y+36-8*q);
  ctx.quadraticCurveTo(x,y-1+29*q,x+30,y+36-8*q);ctx.stroke();
}
function finding(t){
  const N=evidence.sad.n,flat=evidence.sad.counts.neutral;
  txt('Hindi cases · Early results · 29 Dec 2026',196,163,34,'left',485,gray,-.024);
  txt('We asked for sadness.',191,280,100,'left',610);
  const pop=ease(t,75.75,76.51);
  group(1-pop,()=>{
    txt('7',190,540-95*pop,219,'left',600);
    txt('labels for sad voices',363,539-95*pop,82,'left',520,gray,-.051);
  });
  group(pop,()=>{
    txt(String(flat),190,541+74*(1-pop),224,'left',600);
    txt('of '+N,338,541+74*(1-pop),159,'left',460,gray,-.074);
    txt('labels were neutral.',625,541+74*(1-pop),79,'left',520);
  });
  for(let i=0;i<N;i++){
    const d=71.84+.147*i,progress=expo(t,d,d+.68);
    const q=i<flat?ease(t,73.84+i*.5,74.22+i*.5):0;
    group(progress,()=>{
      const lift=13*Math.sin(q*Math.PI);
      glyph(289+223.6*i,741+84*(1-progress)-lift,92,q);
    });
  }
  group(pop,()=>{
    for(const [x,w,l,col] of [[196,1065,'Neutral · '+flat,white],[1297,426,'Sad · '+(N-flat),gray]]){
      box(x,871,w*pop,2,'#373737');
      txt(l,x,927,37,'left',500,col,-.034);
    }
  });
}
function question(t){
  const q=ease(t,79.68,82.32);
  face(2,185,124,685,832,45,1+.045*q);
  txt('When does',955,423,104,'left',605);
  txt('sadness sound',955,535,104,'left',605);
  txt('neutral?',955,647,104,'left',605);
  wave(2,959,789,602,125,2,.43+q*.57);
}
function nextCase(t){
  scene('park',[960,373,1.435+.052*ease(t,82.4,85)],()=>{});
  grad(1080,890);grad(0,98);
}
function end(t){
  const p=ease(t,84.94,85.82);
  const c=expo(t,85.26,86.05);
  group(1,()=>{
    const dx=(1-p)*200;
    ctx.drawImage(cache['mark.svg'],699+dx,185,124,124);
    group(p,()=>{mask(842,185,p*410,120);txt('Same Words',842,274,66,'left',610)});
  });
  group(c,()=>{
    txt('Play a case.',960,590+(1-c)*70,169,'center',590);
    box(564,709+40*(1-c),792,113,white,58);
    txt('same-words-ten.vercel.app',960,783+40*(1-c),51,'center',550,black,-.036);
  });
}


// The clock samples the same camera curve from either direction. UI actions
// are hard cuts at the click. Only the larger editorial cuts use a shutter.
const edits=[
  [0,opening],[4,game,'settle',.37],[30.8,verdict,'open',.25],
  [36.04,listenAgain,'open',.14],[39.99,share,'rise',.22],
  [46.03,friend,'travel',.38],[49.36,labShot,'cut',0],
  [54.29,mapVoices,'rise',.32],[57.94,reader,'rise',.39],
  [66.78,report,'cut',0],[71.83,finding,'rise',.39],
  [79.89,question,'open',.39],[82.68,nextCase,'travel',.36],[85,end,'rise',.4]
];
function draw(t){
  box(0,0,W,H,black);
  let prior=opening;
  for(let i=1;i<edits.length;i++){
    const [time,next,kind,span]=edits[i];
    if(t>=time+span){prior=next;continue;}
    if(t<=time-span){prior(t);return;}
    const p=ease(t,time-span,time+span);
    if(kind==='settle'){
      prior(t);
      group(1,()=>{mask(0,0,W,H*p);next(t)});
    }else if(kind==='open'){
      lens(960,540,1+p*.06,()=>prior(t));
      group(1,()=>{
        const w=W*p,h=H*(.62+.38*p);
        mask((W-w)*.5,(H-h)*.5,w,h,46*(1-p));
        box(0,0,W,H,black);lens(960,540,1+.078*(1-p),()=>next(t));
      });
    }else{
      const dx=kind==='travel'?W+4:0,dy=kind==='rise'?H+4:0;
      group(1,()=>{ctx.translate(-p*dx,-p*dy);mask(0,0,W,H);prior(t)});
      group(1,()=>{ctx.translate((1-p)*dx,(1-p)*dy);mask(0,0,W,H);next(t)});
    }
    return;
  }
  prior(t);
}
const buffer=document.createElement('canvas');buffer.width=W;buffer.height=H;
const shutter=buffer.getContext('2d',{alpha:false});
const moves=[7,9.2,10.31,13,16.44,20.61,24.26,25.95,27.47,33.12,35.38,43.08,48.54,50.99,68.87];
function render(t){
  if(!edits.some(([at,_,kind,span])=>span&&Math.abs(t-at)<span) &&
     !moves.some(v=>Math.abs(t-v)<.36)){draw(t);return}
  for(let i=0;i<3;i++){
    draw(t+(i-1)*.0028);
    shutter.globalAlpha=1/(i+1);shutter.drawImage(ctx.canvas,0,0);
  }
  ctx.drawImage(buffer,0,0);
}
let loaded=false;
const clock={current:0,get time(){return this.current},set time(t){
  this.current=t;if(loaded)render(Math.max(0,t-2));
}};
window.__timelines=window.__timelines||{};
const timeline=gsap.timeline({paused:true});
timeline.to(clock,{time:92,duration:92,ease:'none'},0);
window.__timelines.main=timeline;
titleReady.then(()=>{loaded=true;render(Math.max(0,clock.current-2))});
ready.then(()=>{render(Math.max(0,clock.current-2));window.framesReady=true});
