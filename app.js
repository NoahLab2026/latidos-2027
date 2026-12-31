(function(){
"use strict";
const $=id=>document.getElementById(id);
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas=$("fireworks"), ctx=canvas.getContext("2d"), heart=$("heart-art"), hc=heart.getContext("2d"), music=$("music");
const palette=["#ffd876","#ff9dd1","#9ce8ff","#b7ffdf","#ffc374","#d8b4ff","#fff4b8"];
let w=1,h=1,cw=1,ch=1,dpr=1,part=[],rockets=[],dust=[],luminous=[],stage="intro",enabled=false,activated=false,audio=null,master=null,beatAt=performance.now(),beatTimer=null,autoTimer=null,transitionTimer=null,toastTimer=null;
const random=(a,b)=>a+Math.random()*(b-a);
function size(){
 dpr=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 const r=$("heart").getBoundingClientRect();cw=Math.max(1,r.width);ch=Math.max(1,r.height);
 heart.width=Math.round(cw*dpr);heart.height=Math.round(ch*dpr);hc.setTransform(dpr,0,0,dpr,0,0);
 dust=Array.from({length:reduced?16:80},()=>({x:Math.random()*w,y:Math.random()*h,r:random(.5,1.8),v:random(.12,.5),o:random(.15,.66),phase:random(0,6.3)}));
 luminous=Array.from({length:reduced?220:650},(_,i)=>({t:Math.random()*Math.PI*2,fill:i<430?random(.90,1.06):Math.sqrt(Math.random())*.98,r:random(.45,2),phase:random(0,6.3),offset:random(-.8,.8)}));
}
size();addEventListener("resize",size,{passive:true});
function vibration(p){try{navigator.vibrate?.(p)}catch(_){}}
function initAudio(){
 if(!enabled)return;
 try{if(!audio){audio=new(window.AudioContext||window.webkitAudioContext)();master=audio.createGain();master.gain.value=.48;master.connect(audio.destination)}if(audio.state==="suspended")audio.resume().catch(()=>{});if(master)master.gain.value=.48;}catch(_){}
}
function thump(freq,dur,amp,at=audio?.currentTime||0){
 if(!audio||!master||audio.state!=="running")return;
 const o=audio.createOscillator(),g=audio.createGain(),f=audio.createBiquadFilter();
 o.type="sine";o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(32,at+dur);
 f.type="lowpass";f.frequency.value=140;g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(amp,at+.016);g.gain.exponentialRampToValueAtTime(.001,at+dur);
 o.connect(f);f.connect(g);g.connect(master);o.start(at);o.stop(at+dur+.02);
}
function beat(){
 beatAt=performance.now();
 if(enabled&&audio&&master){const t=audio.currentTime;thump(88,.24,.68,t);thump(68,.19,.53,t+.19);}
 if(activated&&(stage==="intro"||stage==="charging"))vibration([65,125,45]);
}
function beatLoop(){clearInterval(beatTimer);if(stage==="intro"){beat();beatTimer=setInterval(beat,1160);}}
function playMusic(){if(!enabled)return;music.volume=.60;music.play().catch(()=>{});}
function noise(dur=.8,amp=.22){
 if(!enabled||!audio||!master||audio.state!=="running")return;
 const n=audio.createBufferSource(),b=audio.createBuffer(1,Math.floor(audio.sampleRate*dur),audio.sampleRate),a=b.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,2.6);
 n.buffer=b;const f=audio.createBiquadFilter(),g=audio.createGain();f.type="lowpass";f.frequency.value=2400;g.gain.value=amp;n.connect(f);f.connect(g);g.connect(master);n.start();
}
function activate(){activated=true;enabled=true;initAudio();updateSound();if(stage==="intro")beatLoop();else if(stage==="letter"||stage==="exploding")playMusic();}
function updateSound(){$("sound-label").textContent=enabled?"Silenciar":"Activar sonido";$("sound").setAttribute("aria-label",enabled?"Silenciar sonido":"Activar sonido");$("sound-icon").textContent=enabled?"♫":"♪";}
$("sound").onclick=()=>{if(!enabled)activate();else{activated=true;enabled=false;clearInterval(beatTimer);music.pause();if(master)master.gain.value=0;updateSound();}};
function point(t){return{x:16*Math.pow(Math.sin(t),3),y:13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)};}
function heartFrame(t){
 if(stage!=="intro"&&stage!=="charging")return;
 if(!hc||cw<2)return;
 hc.clearRect(0,0,cw,ch);
 const progress=(t-beatAt)%1160, pulse=reduced?1:1+.085*Math.exp(-Math.pow((progress-70)/85,2))+.045*Math.exp(-Math.pow((progress-265)/66,2));
 const cx=cw/2,cy=ch*.48,scale=Math.min(cw/41,ch/36)*pulse;
 const centerGrad=hc.createRadialGradient(cx,cy,0,cx,cy,cw*.48);centerGrad.addColorStop(0,"rgba(255,194,98,.24)");centerGrad.addColorStop(.55,"rgba(255,169,63,.06)");centerGrad.addColorStop(1,"rgba(255,169,63,0)");hc.fillStyle=centerGrad;hc.fillRect(0,0,cw,ch);
 hc.save();hc.translate(cx,cy);hc.scale(scale,-scale);
 const g=hc.createLinearGradient(-16,-15,16,14);g.addColorStop(0,"#ff9d27");g.addColorStop(.5,"#ffe0a1");g.addColorStop(1,"#fff5cd");
 hc.beginPath();for(let i=0;i<=140;i++){const p=point(i/140*2*Math.PI);i?hc.lineTo(p.x,p.y):hc.moveTo(p.x,p.y);}hc.closePath();hc.strokeStyle=g;hc.lineWidth=.17;hc.shadowColor="#ffb632";hc.shadowBlur=16;hc.stroke();hc.restore();
 for(const s of luminous){
   let p=point(s.t), j=reduced?0:Math.sin(t*.002+s.phase)*.28;
   let x=cx+(p.x*s.fill+j)*scale,y=cy-(p.y*s.fill+s.offset+j)*scale;
   hc.globalAlpha=.3+.65*(.5+.5*Math.sin(t*.003+s.phase));
   hc.fillStyle=s.fill>.88?"#fff1b3":"#ffb34d";hc.shadowColor="#ffac39";hc.shadowBlur=5+s.r*2;
   hc.beginPath();hc.arc(x,y,s.r*(s.fill>.88?1:.7),0,7);hc.fill();
 }
 hc.globalAlpha=1;hc.shadowBlur=0;
}
function spark(x,y,color,amount=70,speed=7,life=85){
 if(reduced)amount=Math.min(amount,14);
 for(let i=0;i<amount;i++){const ang=Math.random()*Math.PI*2,v=random(.8,speed);part.push({x,y,px:x,py:y,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v,r:random(.7,2.5),life:random(life*.6,life),max:life,col:color,grav:random(.012,.045),decay:random(.985,.997),kind:0});}
 if(part.length>2300)part.splice(0,part.length-2300);
}
function confetti(x,y){
 if(reduced)return;
 for(let i=0;i<125;i++){const a=Math.random()*Math.PI*2,v=random(1,7);part.push({x,y,px:x,py:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-random(0,3),r:random(1.5,3.5),life:random(120,190),max:190,col:palette[i%palette.length],grav:.025,decay:.997,kind:1,rot:random(0,7)});}
}
function launch(x,y,audible=false){
 if(reduced){spark(x,y,palette[Math.floor(Math.random()*palette.length)],15,3,60);return}
 let col=palette[Math.floor(Math.random()*palette.length)];
 rockets.push({x:random(w*.12,w*.88),y:h+20,tx:x,ty:y,age:0,col,trail:[]});
 if(audible){noise(.5,.18);thump(112,.35,.20);vibration(16);}
}
function animate(t){
 ctx.clearRect(0,0,w,h);if(stage==="closed")return;heartFrame(t);
 for(const d of dust){d.y-=d.v;if(d.y<-5){d.y=h+5;d.x=Math.random()*w;}ctx.globalAlpha=d.o*(.5+.5*Math.sin(t*.0017+d.phase));ctx.fillStyle="#ffdd99";ctx.shadowColor="#ffb63c";ctx.shadowBlur=d.r*5;ctx.beginPath();ctx.arc(d.x+Math.sin(t*.0007+d.phase)*10,d.y,d.r,0,7);ctx.fill();}
 ctx.globalAlpha=1;
 const next=[];for(const r of rockets){r.age++;r.trail.push([r.x,r.y]);if(r.trail.length>19)r.trail.shift();r.x+=(r.tx-r.x)*.1;r.y+=(r.ty-r.y)*.1;ctx.strokeStyle=r.col;ctx.shadowBlur=13;ctx.shadowColor=r.col;ctx.lineWidth=1.5;ctx.beginPath();r.trail.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.lineTo(r.x,r.y);ctx.stroke();if(r.age>36||Math.hypot(r.x-r.tx,r.y-r.ty)<9){spark(r.tx,r.ty,r.col,100,8.5,95);spark(r.tx,r.ty,"#fff3c2",25,5,65);if(enabled)noise(.38,.12)}else next.push(r);}
 rockets=next;
 part=part.filter(p=>p.life>0);
 for(const p of part){p.life--;p.px=p.x;p.py=p.y;p.x+=p.vx;p.y+=p.vy;p.vy+=p.grav;p.vx*=p.decay;p.vy*=p.decay;ctx.globalAlpha=Math.min(1,p.life/38);ctx.fillStyle=p.col;ctx.strokeStyle=p.col;ctx.shadowColor=p.col;ctx.shadowBlur=p.kind?0:8;
 if(p.kind){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot+p.life*.07);ctx.fillRect(-p.r,-p.r*.5,p.r*2,p.r);ctx.restore();}
 else{ctx.lineWidth=Math.max(.6,p.r*.65);ctx.beginPath();ctx.moveTo(p.px,p.py);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();}
 }
 ctx.globalAlpha=1;ctx.shadowBlur=0;requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
function showLetter(){
 stage="letter";$("intro").hidden=true;$("closing").hidden=false;document.body.classList.add("celebrating");playMusic();autoTimer=setInterval(()=>{if(stage==="letter"&&!document.hidden){launch(random(w*.07,w*.93),random(h*.06,h*.47));}},reduced?2300:1050);
}
function explode(){
 if(stage!=="charging")return;stage="exploding";clearInterval(beatTimer);const r=$("heart").getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
 $("heart").classList.add("bursting");$("hint").textContent="¡Que comience la celebración!";
 for(let i=0;i<palette.length;i++)spark(x,y,palette[i],reduced?12:85,random(5,12),115);
 confetti(x,y);noise(.9,.4);thump(110,.5,.4);vibration([70,50,55,50,35]);playMusic();
 for(let i=0;i<7;i++)setTimeout(()=>{if(stage==="exploding"||stage==="letter")launch(random(w*.07,w*.93),random(h*.08,h*.6));},i*210);
 transitionTimer=setTimeout(showLetter,reduced?2200:3600);
}
$("heart").onclick=()=>{if(stage!=="intro")return;stage="charging";clearInterval(beatTimer);
 if(!activated){activate();beat();$("hint").textContent="¡Un último latido!";transitionTimer=setTimeout(explode,850);}
 else{initAudio();beat();transitionTimer=setTimeout(explode,enabled?380:80);}
};
$("again").onclick=()=>{clearTimeout(transitionTimer);clearInterval(autoTimer);clearInterval(beatTimer);part=[];rockets=[];stage="intro";music.pause();music.currentTime=0;$("closing").hidden=true;$("intro").hidden=false;$("heart").classList.remove("bursting");$("hint").textContent="Toca el corazón";document.body.classList.remove("celebrating");size();if(enabled){initAudio();beatLoop();}};
$("close").onclick=()=>{
 stage="closed";clearTimeout(transitionTimer);clearInterval(autoTimer);clearInterval(beatTimer);clearTimeout(toastTimer);
 part=[];rockets=[];enabled=false;music.pause();music.currentTime=0;if(master)master.gain.value=0;
 vibration(0);$("toast").classList.remove("show");$("closing").hidden=true;$("intro").hidden=true;$("sound").hidden=true;
 $("finished").hidden=false;document.body.classList.remove("celebrating");ctx.clearRect(0,0,w,h);
 // A tab opened by the user generally cannot be closed by a web page.
 try{window.close();}catch(_){}
};
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),1800);}
$("share").onclick=async()=>{const data={title:"LATIDOS 2027",text:"Un regalo de Año Nuevo, de corazón a corazón. ¡Feliz 2027!",url:"https://noahlab2026.github.io/latidos-2027/?v=3"};try{if(navigator.share)await navigator.share(data);else if(navigator.clipboard){await navigator.clipboard.writeText(data.url);toast("¡Enlace copiado!");}else toast("Comparte la dirección del navegador.");}catch(e){if(e.name!=="AbortError")toast("Copia la dirección del navegador para compartir.");}};
document.addEventListener("click",e=>{if(stage==="letter"&&!e.target.closest("button"))launch(e.clientX,e.clientY,true);});
document.addEventListener("visibilitychange",()=>{if(document.hidden){music.pause();clearInterval(beatTimer);}else if(enabled){initAudio();if(stage==="intro")beatLoop();else if(stage==="letter")playMusic();}});
})();
