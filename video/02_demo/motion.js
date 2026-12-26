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
const shots='hindi menu gujarati heardA heardB heardC tagA tagB tagC replayBStart replayB replayC replayBEnd replayCEnd ready verdict replayVerdict verdictEnd menuEnd hindiEnd portraits.webp'.split(' ');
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
// The opening windows keep the portrait art at its native aspect ratio.
// They expand into the three real cards before the camera moves to the clue.
function windows(t,out=0){
  const img=cache['portraits.webp'], side=img.naturalHeight;
  for(let i=0;i<3;i++){
    const p=ease(t,i*.095,.86+i*.095);
    const drift=ease(t,.4,5.3);
    const h=[646,910,508][i]-[136,190,122][i]*(1-p)+[66,-38,84][i]*drift;
    const x0=1039+i*262,y0=540-h/2;
    const [x,y,w,ht,rad]=blend([x0,y0,245,h,123],[96+584*i,264,560,552,42],out);
    group(1,()=>{
      mask(x,y,w,ht,rad);
      const sz=[690,933,564][i]*(1.025-.025*p+.042*drift);
      ctx.drawImage(img,[2,0,1][i]*side,0,side,side,
        mix(x0+[-65,-601,-87][i]-drift*[4,26,5][i],x-18,out),
        mix(y0-6-(1-p)*69,y-33,out),mix(sz,596,out),mix(sz,596,out));
      if(out>0)group(ease(out,.07,.72),()=>{
        scene('hindi',[960,540,1.54]);
      });
    });
  }
}
function opening(t){
  const out=ease(t,4.32,5.18);
  group(1-ease(t,4.28,4.78),()=>{
    ctx.translate(118-out*365,540);
    const z=1+.014*ease(t,0,4.5);ctx.scale(z,z);
    ['Does fear','need','subtitles?'].forEach((s,i)=>txt(s,0,-132+173*i,179,'left',595,white,-.055));
  });
  windows(t,out);
}
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d));
function park(t){
  let cam=blend([960,540,1.54],[960,358,1.29],ease(t,5.13,6.26));
  cam=blend(cam,[960,356,1.34],ease(t,6.26,8.3));
  cam=blend(cam,[736,222,2.52],ease(t,8.3,9.4));
  cam=blend(cam,[724,227,2.56],ease(t,9.4,12.12));
  cam=blend(cam,[709,354,2.42],ease(t,12.12,13.18));
  scene('hindi',cam,()=>{
    group(pulse(t,8.62,9.66,12,12.84),()=>spot(658,264,463,.68));
    group(ease(t,12.6,13.3),()=>spot(601,385,252,.78));
    cursor(t,[[12.21,[750,316]],[13.44,points.language]],[13.6],ease(t,12.16,12.6));
  });
  box(0,1054,W,26,black);shade(1054,1029);
  group(ease(t,12.35,12.94),()=>shade(0,120));
}
// This is a camera crop of the native dialog, down to the bottom of its
// first row. Keep its words, actual selected state and cursor in one plane.
function picker(t,back){
  const dt=back?t-82.6:t-13.6;
  const enter=ease(dt,.02,.72);
  const x=878+150*(1-enter)-18*ease(dt,.72,4.2);
  const y=299,k=1.87+.035*ease(dt,.72,4.2);
  let a=back?['Same case.','Back to Hindi.']:['Same clue.','New voices.'];
  group(enter,()=>{
    a.forEach((s,i)=>txt(s,110,525+i*123+24*(1-enter),back?105:119,'left',595));
  });
  group(1,()=>{
    ctx.translate(x,y);ctx.scale(k,k);ctx.translate(-710,-238);
    mask(710,238,500,247,20);
    ctx.drawImage(cache[back?'menuEnd':'menu'],0,0,W,H);
    if(back)cursor(dt,[[.72,[1131,382]],[1.64,[1057,438]],[2.68,[1057,438]],[3.96,points.hindi]],[4.05],ease(dt,.8,1.26));
    else cursor(dt,[[.96,[789,391]],[2.1,[870,438]],[2.88,[870,438]],[4.82,points.gujarati]],[5],ease(dt,.89,1.36));
  });
}
function line(t){
  let cam=blend([797,302,2.17],[813,304,2.06],ease(t,18.6,20.62));
  scene('gujarati',cam,()=>spot(728,355,529,.55));
  shade(0,65);shade(1080,971);
}
function tile(i,sec,repeat){
  const p=play[i],j=Math.min(p.files.length-1,Math.max(0,Math.floor(sec*30+.0001)));
  group(1,()=>{
    if(repeat)mask(clip.x+p.x,444,p.w,193);
    ctx.drawImage(cache[p.files[j]],clip.x+p.x,clip.y,p.w,clip.height);
  });
}
const keys=[
  [24.32,[781,525]],[26.06,points.playA],
  [32.08,[566,602]],[33.54,[540,660]],[34.66,points.tagA],
  [35.27,points.tagA],[36.2,points.playB],
  [41.88,[910,610]],[43.32,[923,691]],[44.28,points.tagB],
  [44.52,points.tagB],[45.04,points.playC],
  [48.42,[1214,606]],[49.41,[1300,649]],[50.39,points.tagC],
  [51.14,points.tagC],[52.91,points.replayB],[55.42,points.replayB],
  [56.13,points.replayC],[59.91,[1118,641]],[62.42,points.select],
  [65.12,[1221,698]],[66.51,points.accuse]
];
const hits=[26.2,34.8,36.3,44.4,45.1,50.5,53,56.18,62.6,66.75];
function cards(t){
  let bg='gujarati';
  for(const [at,state] of [[29.32,'heardA'],[34.8,'tagA'],[39.26,'heardB'],[44.4,'tagB'],
      [47.82,'heardC'],[50.5,'tagC'],[53,'replayB'],[55.96,'replayBEnd'],
      [56.18,'replayC'],[58.9,'replayCEnd'],[62.6,'ready']]){
    if(t>=at)bg=state;
  }
  const intro=1-ease(t,25,25.72);
  const camA=[587,603,2.66], camB=[960,603,2.66], camC=[1333,603,2.66];
  let cam=blend([960,540,1.52],camA,ease(t,25.2,26.17));
  cam=blend(cam,[586,617,2.91],ease(t,26.24,32.3));
  cam=blend(cam,[618,631,2.49],ease(t,32.3,34.28));
  cam=blend(cam,camB,ease(t,35.19,36.25));
  cam=blend(cam,[960,620,2.91],ease(t,36.33,41.88));
  cam=blend(cam,[960,613,2.48],ease(t,41.9,43.68));
  cam=blend(cam,camC,ease(t,44.54,45.25));
  cam=blend(cam,[1333,617,2.89],ease(t,45.27,49.14));
  cam=blend(cam,[960,604,1.535],ease(t,50.91,51.87));
  cam=blend(cam,[1149,604,2.295],ease(t,51.98,52.94));
  cam=blend(cam,[1149,603,2.35],ease(t,53,58.9));
  cam=blend(cam,[960,554,1.52],ease(t,58.06,58.96));
  cam=blend(cam,[960,599,2.42],ease(t,61.47,62.5));
  cam=blend(cam,[960,620,1.52],ease(t,63.8,65.14));
  cam=blend(cam,[1218,698,2.05],ease(t,65.23,66.46));
  const [cx,cy,k]=cam;
  const active=play.findIndex(p=>t>=p.start && t<p.end);
  const dual=pulse(t,51.91,52.74,58.24,58.9);
  const solo=pulse(t,25.16,26.1,50.85,51.87)+pulse(t,61.53,62.58,63.9,64.91);
  const focus=blend([582],[960],ease(t,35.22,36.23))[0]+378*ease(t,44.55,45.23)-378*ease(t,51,52);
  const base=mix(444,362,intro);
  const bottom=766+55*(pulse(t,32.7,33.8,35.22,35.99)+pulse(t,42.25,43.43,44.58,45.1)+
    pulse(t,51.25,51.83,52.05,52.81)+pulse(t,58.53,58.97,61.43,62.05)+ease(t,63.88,64.8));
  group(1,()=>{
    ctx.translate(960,540);ctx.scale(k,k);ctx.translate(-cx,-cy);
    mask(0,base,W,bottom-base);
    ctx.drawImage(cache[bg],0,0,W,H);
    // The selected chip enters blue at the end of the app's CSS transition.
    // Take its settled pixels from the next capture of the same unaltered tag.
    const chip={tagA:['heardB',418],tagB:['heardC',798],tagC:['replayBStart',1176]}[bg];
    if(chip)group(ease(t,{tagA:34.8,tagB:44.4,tagC:50.5}[bg],{tagA:34.98,tagB:44.55,tagC:50.68}[bg]),()=>{
      mask(chip[1]-10,638,348,110);
      ctx.drawImage(cache[chip[0]],0,0,W,H);
    });
    if(active>=0)tile(active,t-play[active].start,false);
    if(t>=53 && t<55.96)tile(1,t-53,true);
    if(t>=56.18 && t<58.9)tile(2,t-56.18,true);
    // Falloff across peripheral cards. Never imply a correct answer with color.
    if(solo>0){
      const g=ctx.createLinearGradient(focus-282,0,focus+282,0);
      for(const [at,c] of [[0,'#090909'],[.15,'#090909ce'],[.18,'#09090900'],
        [.82,'#09090900'],[.85,'#090909ce'],[1,'#090909']])g.addColorStop(at,c);
      group(solo,()=>box(0,0,W,H,g));
    }
    if(dual>0)group(dual,()=>{
      box(0,430,773,400,black);
      const handoff=ease(t,55.91,56.28);
      group((1-handoff)*.64,()=>box(1151,442,380,320,black));
      group(handoff*.64,()=>box(770,442,380,320,black));
    });
    const alpha=Math.max(...[[24.39,24.93,26.23,26.59],[32.16,32.66,36.34,36.65],
      [42,42.38,45.17,45.45],[48.53,48.96,53.02,53.32],
      [55.42,55.65,56.19,56.54],[59.97,60.55,62.67,63.07],[65,65.39,66.78,67.08]].map(a=>pulse(t,...a)));
    cursor(t,keys,hits,alpha);
  });
  const choose=pulse(t,58.61,58.98,61.53,61.94);
  group(choose,()=>txt('Make your pick.',960,222-20*(1-choose),105,'center',595));
  group(intro,()=>txt('Listen for the tremble.',114,201+30*(1-intro),108,'left',595));
}
function verdict(t){
  const start=ease(t,66.75,67.32),zoom=ease(t,71.59,73.07);
  const tighten=ease(t,73.12,75.07),leave=ease(t,79.85,80.57);
  const k=mix(1.61,1.77,start)+zoom*(1.22+.26*tighten);
  const x=mix(1344,960,zoom);
  const cy=mix(319+50*(1-start),457+2*tighten,zoom);
  const state=t<75.25?'verdict':t<78.21?'replayVerdict':'verdictEnd';
  group(1-leave,()=>{
    ctx.translate(x,540-190*leave);ctx.scale(k,k);ctx.translate(-960,-cy);
    mask(740,54+272*zoom,440,534-272*zoom,26);
    ctx.drawImage(cache[state],0,0,W,H);
    cursor(t,[[73.32,[989,540]],[74.13,[1045,505]],[75.11,points.replayVerdict]],
      [75.25],pulse(t,73.28,73.67,75.35,75.62));
  });
  group(start*(1-zoom),()=>{
    ctx.translate(110-150*zoom,0);
    txt('Right suspect.',0,516,108,'left',595);
    txt('One match.',0,634,108,'left',595);
  });
}
function another(t){
  const enter=ease(t,80,80.94);
  group(enter,()=>{
    ctx.translate(960,555+130*(1-enter));ctx.scale(3.09,3.09);ctx.translate(-960,-936);
    mask(740,854,440,122,18);
    ctx.drawImage(cache.verdictEnd,0,0,W,H);
    cursor(t,[[81.08,[1118,907]],[82.51,points.switchBack]],[82.6],ease(t,81.03,81.37));
  });
}
function fresh(t){
  const cam=blend([815,367,2.17],[960,409,1.275],ease(t,86.85,87.96));
  scene('hindiEnd',cam);
  shade(1080,1047);
}
function invite(t){
  const enter=ease(t,89.65,90.5);
  group(1,()=>{
    ctx.translate(414+480*(1-enter),122);
    ctx.scale(.79,.79);
    windows(t-89.8);
  });
  group(1,()=>{
    const x=113;
    for(const [i,s] of ['Try a language','you don’t speak.'].entries()){
      const a=ease(t,89.7+i*.1,90.28+i*.1);
      group(a,()=>txt(s,x,432+i*146+52*(1-a),143,'left',595));
    }
    const a=ease(t,90.21,90.72);
    group(a,()=>{
      ctx.translate(x,677+38*(1-a));
      box(0,0,828,100,white,50);
      txt('same-words-ten.vercel.app/?ui=en',414,65,45,'center',580,black,-.035);
    });
  });
}
function draw(t){
  box(0,0,W,H,black);
  if(t<5.18)opening(t);
  if(t>=4.78 && t<14.17)group(ease(t,4.78,5.18)*(1-ease(t,13.6,14.17)),()=>park(t));
  if(t>=13.6 && t<18.96)group(pulse(t,13.6,14.16,18.6,18.96),()=>picker(t,false));
  if(t>=18.6 && t<21.44)group(pulse(t,18.6,18.98,20.71,21.44),()=>line(t));
  if(t>=20.71 && t<67.18)group(pulse(t,20.71,21.44,66.75,67.18),()=>cards(t));
  if(t>=66.75 && t<80.58)group(ease(t,66.75,67.18),()=>verdict(t));
  if(t>=80 && t<83.04)group(1-ease(t,82.6,83.04),()=>another(t));
  if(t>=82.6 && t<87.05)group(pulse(t,82.6,83.08,86.65,87.05),()=>picker(t,true));
  if(t>=86.65 && t<90.23)group(pulse(t,86.65,87.05,89.65,90.23),()=>fresh(t));
  if(t>=89.65)group(ease(t,89.65,90.23),()=>invite(t));
}
let loaded=false;
// A short, three-sample shutter during rapid camera moves. Hold the actual
// click frames and the recorded voices at the exact source frame boundary.
const buffer=document.createElement('canvas');buffer.width=W;buffer.height=H;
const shutter=buffer.getContext('2d',{alpha:false});
const travelTimes=[[4.4,5.64],[8.32,9.38],[12.2,13.18],[13.66,14.44],
 [18.65,19.4],[20.6,21.55],[25.24,26.1],[35.25,36.1],[44.66,45.06],[51.08,52.1],
 [58.17,58.86],[61.82,62.56],[64.04,65.3],[66.82,67.28],[71.8,72.94],
 [80.26,81.25],[82.72,83.38],[86.72,87.58],[89.65,90.42]];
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
timeline.to(clock,{time:96,duration:96,ease:'none'},0);
window.__timelines.main=timeline;
ready.then(()=>{loaded=true;draw(clock.current);window.framesReady=true});
