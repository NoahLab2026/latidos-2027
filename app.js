(() => {
"use strict";
const $=id=>document.getElementById(id);
const app=$("experience"), screen=$("screen"), scene=$("scene"), music=$("music"), effects=$("effects"), ambient=$("ambient");
const ctx=effects.getContext("2d"), bg=ambient.getContext("2d");
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const palette=["#ffd47b","#ff89b5","#84e5ff","#9bffcb","#d4adff","#fff4b9"];
const levels=[
 {name:"Gratitud",icon:"✦",sub:"Reúne las mejores luces",wish:"Gracias por ser parte de este año.",msg:"Por las risas, las conversaciones y los pequeños momentos que hicieron más bonito el camino."},
 {name:"Aprendizaje",icon:"❋",sub:"Suelta lo que pesa",wish:"Que lo vivido te haga más fuerte.",msg:"Que cada tropiezo se convierta en aprendizaje y jamás te falte el valor de volver a comenzar."},
 {name:"Sueños",icon:"♫",sub:"Enciende el ritmo",wish:"Que tus sueños suenen más alto.",msg:"Que tengas grandes aventuras, oportunidades bonitas y el coraje de ir por todo aquello que te hace feliz."},
 {name:"Amistad",icon:"♡",sub:"Une las estrellas",wish:"Qué bonito haber coincidido.",msg:"Que nunca te falten personas sinceras, abrazos de verdad y amigos con quienes celebrar tus mejores días."},
 {name:"2027",icon:"✺",sub:"Ilumina el nuevo año",wish:"¡Que nunca te falten motivos para celebrar!",msg:""}
];
let completed=0, view="intro", current=-1, muted=false, audioCtx=null, master=null, musicStarted=false, timer=null, animationHandle=0, toastTimeout, finalTimer=null;
let particles=[], fireworks=[], dust=[], W=1,H=1,DPR=1, finalTick=0;
let cleanup=[];
function later(fn,ms){const id=setTimeout(fn,ms);cleanup.push(()=>clearTimeout(id));return id;}
function clearScene(){cleanup.forEach(fn=>fn());cleanup=[];clearTimeout(timer);clearInterval(finalTimer);finalTimer=null;screen.innerHTML="";screen.className="screen";scene.className="scene";$("toast").classList.remove("show");}
function stage(name,index=-1){clearScene();view=name;current=index;app.dataset.view=name;
 $("home").hidden=name==="intro"||name==="map"||name==="final";$("progress").hidden=name==="intro"||name==="final";
 drawProgress(index);screen.classList.add("enter");
}
function drawProgress(index){$("progress").innerHTML=levels.map((_,i)=>`${i?'<span class="line '+(i<=completed?'done':'')+'"></span>':''}<span class="step ${i<completed?'done':i===index||i===completed?'active':''}"></span>`).join("");$("progress").setAttribute("aria-label",completed+" de 5 misiones completadas");}
const pulse='<svg class="pulse-line" viewBox="0 0 180 40" aria-hidden="true"><path d="M0 21H56l9-4 7 7 9-16 10 29 11-32 8 16h70"/></svg>';
const head=(k,t,d)=>`<div class="kicker">${k}</div><h2>${t}</h2><p class="description">${d}</p>`;
const action=(id,text,cls="primary")=>`<button id="${id}" class="${cls}" type="button">${text}</button>`;
function bind(id,fn){$(id).addEventListener("click",fn);}
function toast(text){const el=$("toast");el.textContent=text;el.classList.add("show");clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>el.classList.remove("show"),1700);}
function vibrate(pattern=18){try{if(navigator.vibrate)navigator.vibrate(pattern)}catch(_){}}
function audioInit(){
 if(muted)return;
 try{if(!audioCtx){audioCtx=new(window.AudioContext||window.webkitAudioContext)();master=audioCtx.createGain();master.gain.value=.22;master.connect(audioCtx.destination);}if(audioCtx.state==="suspended")audioCtx.resume().catch(()=>{});}catch(_){}
 if(!musicStarted||music.paused){music.volume=.58;const p=music.play();if(p)p.then(()=>{musicStarted=true}).catch(()=>{}); }
}
function sfx(type="tap"){
 if(muted||!audioCtx||!master||audioCtx.state!=="running")return;
 const t=audioCtx.currentTime;
 function thump(freq,dur,amp,shape="sine",end=freq*0.55,at=t){const osc=audioCtx.createOscillator(),g=audioCtx.createGain();osc.type=shape;osc.frequency.setValueAtTime(freq,at);osc.frequency.exponentialRampToValueAtTime(Math.max(18,end),at+dur);g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(amp,at+.008);g.gain.exponentialRampToValueAtTime(.001,at+dur);osc.connect(g);g.connect(master);osc.start(at);osc.stop(at+dur+.02)}
 function crack(dur,amp,filterFreq){const len=Math.floor(audioCtx.sampleRate*dur);let buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate),arr=buf.getChannelData(0);for(let i=0;i<len;i++)arr[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.5);const n=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();n.buffer=buf;f.type="lowpass";f.frequency.value=filterFreq;g.gain.value=amp;n.connect(f);f.connect(g);g.connect(master);n.start(t)}
 if(type==="heart"){thump(82,.2,.6,"sine",37);thump(68,.16,.4,"sine",29,t+.17);}
 else if(type==="fire"){crack(.65,.36,1400);thump(140,.4,.44,"sine",36);}
 else if(type==="pop"){crack(.12,.28,5000);thump(450,.13,.17,"sine",90);}
 else if(type==="success"){crack(.25,.19,7000);thump(128,.2,.3,"sine",46);thump(200,.19,.2,"triangle",110,t+.09);}
 else{thump(1000,.13,.16,"sine",320);crack(.055,.09,8500);}
}
$("sound").addEventListener("click",()=>{muted=!muted;music.muted=muted;$("sound").classList.toggle("muted",muted);$("soundGlyph").textContent=muted?"×":"♪";$("sound").setAttribute("aria-label",muted?"Activar audio":"Silenciar audio");if(!muted)audioInit();else if(master)master.gain.value=0;if(!muted&&master)master.gain.value=.22;toast(muted?"Audio desactivado":"Audio activado")});
document.addEventListener("visibilitychange",()=>{if(document.hidden)music.pause();else if(musicStarted&&!muted)music.play().catch(()=>{})});
$("home").addEventListener("click",()=>{sfx();openMap()});
function resize(){const r=app.getBoundingClientRect();W=r.width;H=r.height;DPR=Math.min(devicePixelRatio||1,2);[effects,ambient].forEach(c=>{c.width=Math.round(W*DPR);c.height=Math.round(H*DPR);c.style.width=W+"px";c.style.height=H+"px"});[ctx,bg].forEach(c=>c.setTransform(DPR,0,0,DPR,0,0));dust=Array.from({length:reduced?18:55},()=>({x:Math.random()*W,y:Math.random()*H,r:.5+Math.random()*1.7,v:.12+Math.random()*.45,o:.2+Math.random()*.7,phase:Math.random()*6.2}));}
new ResizeObserver(resize).observe(app);resize();
function pos(element){const r=element.getBoundingClientRect(),a=app.getBoundingClientRect();return{x:r.left+r.width/2-a.left,y:r.top+r.height/2-a.top}}
function burst(x,y,color="#ffd47b",amount=30,power=4){if(reduced)amount=Math.min(amount,8);for(let i=0;i<amount;i++){let a=Math.random()*Math.PI*2,v=power*(.3+Math.random()*.8);particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:.7+Math.random()*2.2,life:45+Math.random()*40,max:85,color,gravity:.025+Math.random()*.025,shape:Math.random()<.12?"star":"dot"});}if(particles.length>1150)particles.splice(0,particles.length-1150)}
function confetti(){const cols=palette;for(let i=0;i<(reduced?15:150);i++)particles.push({x:Math.random()*W,y:-10-Math.random()*H*.3,vx:(Math.random()-.5)*3,vy:1.8+Math.random()*3,r:2+Math.random()*3,life:180+Math.random()*80,max:260,color:cols[i%cols.length],gravity:.015,shape:"confetti",rot:Math.random()*6.28});}
function launch(x,y,sound=true){const col=palette[Math.floor(Math.random()*palette.length)];if(sound){sfx("fire");vibrate([28,35,18])}if(reduced){burst(x,y,col,15,2.5);return}fireworks.push({x:W*(.25+Math.random()*.5),y:H+20,tx:x,ty:y,age:0,color:col,trail:[]});}
function animate(t){bg.clearRect(0,0,W,H);for(let d of dust){d.y-=d.v;if(d.y<-5){d.y=H+5;d.x=Math.random()*W}const op=d.o*(.55+.45*Math.sin(t*.0015+d.phase));bg.fillStyle=`rgba(255,211,125,${op})`;bg.shadowBlur=d.r*5;bg.shadowColor="#ffad43";bg.beginPath();bg.arc(d.x+Math.sin(t*.0005+d.phase)*9,d.y,d.r,0,Math.PI*2);bg.fill()}bg.shadowBlur=0;
 ctx.clearRect(0,0,W,H);
 const remaining=[];for(const f of fireworks){f.age++;f.trail.push([f.x,f.y]);if(f.trail.length>15)f.trail.shift();f.x+=(f.tx-f.x)*.105;f.y+=(f.ty-f.y)*.105;ctx.strokeStyle=f.color;ctx.lineWidth=1.5;ctx.shadowBlur=12;ctx.shadowColor=f.color;ctx.beginPath();f.trail.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.lineTo(f.x,f.y);ctx.stroke();if(f.age>37||Math.hypot(f.x-f.tx,f.y-f.ty)<8){burst(f.tx,f.ty,f.color,65,8.5);burst(f.tx,f.ty,"#fff2b9",18,4.5)}else remaining.push(f);}fireworks=remaining;
 particles=particles.filter(p=>p.life>0);for(const p of particles){p.life--;p.x+=p.vx;p.y+=p.vy;p.vy+=p.gravity;p.vx*=.988;ctx.globalAlpha=Math.min(1,p.life/28);ctx.fillStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=p.shape==="confetti"?0:8;if(p.shape==="confetti"){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot+p.life*.035);ctx.fillRect(-p.r,-p.r/2,p.r*2,p.r);ctx.restore()}else{ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}}
 ctx.globalAlpha=1;ctx.shadowBlur=0;animationHandle=requestAnimationFrame(animate)}
requestAnimationFrame(animate);
function intro(){stage("intro");completed=0;screen.innerHTML=`<div class="brand-block"><h1 class="brand">LATIDOS</h1>${pulse}<div class="brand-year">2027</div></div><p class="intro-copy">Un pequeño viaje para despedir el año y recibir el 2027 con el corazón lleno de buenas vibras.</p><div class="intro-actions">${action("begin","Comenzar la aventura")}<p class="note">Enciende el sonido y disfruta cada sorpresa.</p></div>`;bind("begin",()=>{audioInit();sfx("success");vibrate(25);heartIntro()});}
function heartIntro(){stage("heart");screen.innerHTML=head("Antes de empezar","Todo comienza<br>con un latido","Dale vida al corazón. Mantén tu dedo sobre él.")+`<button id="heart" class="heart-btn" aria-label="Mantén presionado el corazón" type="button"><svg viewBox="0 0 260 218" aria-hidden="true"><defs><radialGradient id="hg"><stop stop-color="#ffde90" stop-opacity=".7"/><stop offset="1" stop-color="#ffb13c" stop-opacity="0"/></radialGradient></defs><ellipse cx="130" cy="111" rx="125" ry="103" fill="url(#hg)" opacity=".22"/><path class="heart-fill" d="M130 193C110 175 26 119 26 69 26 23 89 10 130 57 171 10 234 23 234 69 234 119 150 175 130 193Z"/><path d="M36 102H86l12-9 12 19 17-47 19 67 13-30h65" fill="none" stroke="#fff1af" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="hold-meter"><span id="holdFill"></span></div><p class="note" id="heartHint">Mantén presionado durante tres segundos.</p>${action("heartSkip","Continuar con un toque","secondary")}`;
 const h=$("heart"),fill=$("holdFill");let time=0,active=false,lastBeat=0,finished=false,interval;
 function finish(){if(finished)return;finished=true;clearInterval(interval);active=false;fill.style.width="100%";h.classList.add("holding");let p=pos(h);burst(p.x,p.y,"#ffd27d",85,8);confetti();sfx("success");vibrate([40,35,40]);$("heartHint").textContent="¡El corazón está lleno de luz!";later(openMap,850)}
 function start(){if(finished||active)return;audioInit();active=true;h.classList.add("holding");lastBeat=Date.now();sfx("heart");vibrate([50,85,30]);interval=setInterval(()=>{time+=50;fill.style.width=Math.min(100,time/30)+"%";if(Date.now()-lastBeat>620){sfx("heart");vibrate([44,75,26]);lastBeat=Date.now()}if(time>=3000)finish()},50)}
 function stop(){if(!active)return;active=false;h.classList.remove("holding");clearInterval(interval)}
 h.addEventListener("pointerdown",e=>{e.preventDefault();h.setPointerCapture?.(e.pointerId);start()});h.addEventListener("pointerup",stop);h.addEventListener("pointercancel",stop);h.addEventListener("lostpointercapture",stop);h.addEventListener("keydown",e=>{if(e.code==="Space"||e.code==="Enter"){e.preventDefault();start()}});h.addEventListener("keyup",stop);bind("heartSkip",finish);cleanup.push(()=>{clearInterval(interval);stop()});
}
function openMap(){stage("map",completed);screen.innerHTML=head("El sendero de las buenas vibras","Cinco pequeñas aventuras","Ilumina cada momento del viaje.")+`<div class="map-list">${levels.map((l,i)=>`<button type="button" class="map-row ${i<completed?"finished":i===completed?"current":"locked"}" data-level="${i}" ${i>completed?"disabled":""}><span class="map-icon" aria-hidden="true">${l.icon}</span><span>${l.name}<small>${l.sub}</small></span><span class="state" aria-hidden="true">${i<completed?"✓":i===completed?"✦":"🔒"}</span></button>`).join("")}</div><p class="note">${completed<5?"Toca la estación iluminada para continuar.":"¡Llegaste al nuevo año!"}</p>`;
 screen.querySelectorAll("[data-level]").forEach(b=>b.onclick=()=>{audioInit();sfx("tap");vibrate(12);openLevel(Number(b.dataset.level))});if(completed===5)screen.insertAdjacentHTML("beforeend",action("finalAgain","Ver la celebración")),bind("finalAgain",finale);
}
function openLevel(i){if(i>completed)return;switch(i){case 0:gratitude();break;case 1:learning();break;case 2:rhythm();break;case 3:friendship();break;case 4:celebrate();break;}}
const counter=(id,total)=>`<div class="count"><span class="coin">✦</span> <span id="${id}">0 / ${total}</span></div>`;
function finishLevel(i){if(current!==i)return;completed=Math.max(completed,i+1);drawProgress(i);sfx("success");vibrate([22,38,45]);confetti();later(()=>i===4?finale():reward(i),800);}
function gratitude(){stage("mission",0);screen.innerHTML=head("Gratitud","Atrapa las luces","Toca cinco luces para guardar los mejores momentos del año.")+`<div class="playfield" id="field" aria-label="Luces por atrapar"></div>${counter("count",5)}<p class="note">Cada luz es un momento que vale la pena recordar.</p>`;
 const spots=[[24,25],[71,19],[48,43],[78,65],[22,75]], wishes=["Las risas","Los buenos momentos","Las personas bonitas","Las oportunidades","Los recuerdos"];
 let n=0;spots.forEach(([x,y],i)=>{let b=document.createElement("button");b.className="orb";b.style.cssText=`--x:${x}%;--y:${y}%;--orb-color:${palette[i]};--delay:${-i*.35}s`;b.setAttribute("aria-label","Atrapar luz: "+wishes[i]);b.textContent="✦";b.onclick=()=>{if(b.classList.contains("collected"))return;b.classList.add("collected");b.disabled=true;let p=pos(b);burst(p.x,p.y,palette[i],36,5.5);sfx("tap");vibrate(22);n++;$("count").textContent=n+" / 5";toast(wishes[i]);if(n===5)finishLevel(0)};$("field").append(b)})
}
function learning(){stage("mission",1);screen.innerHTML=head("Aprendizaje","Deja ir, deja brillar","Toca las burbujas que no necesitas llevar al nuevo año.")+`<div class="playfield" id="field"></div>${counter("count",5)}<p class="note">Lo que pesa se transforma en pequeñas chispas.</p>`;
 let n=0;const words=["Dudas","Miedo","Estrés","Preocupación","Desánimo"],spots=[[23,18],[76,25],[49,49],[20,76],[78,78]],good=["Confianza","Valentía","Calma","Esperanza","Alegría"];
 words.forEach((w,i)=>{const b=document.createElement("button");b.className="bubble";b.style.cssText=`--x:${spots[i][0]}%;--y:${spots[i][1]}%;--delay:${-.5*i}s`;b.textContent=w;b.setAttribute("aria-label","Suelta "+w);b.onclick=()=>{if(b.disabled)return;b.disabled=true;b.classList.add("collected");const p=pos(b);burst(p.x,p.y,palette[i],44,5);sfx("pop");vibrate(16);n++;$("count").textContent=n+" / 5";toast("Un poco más de "+good[i].toLowerCase());if(n===5)finishLevel(1)};$("field").append(b)});
}
function rhythm(){stage("mission",2);screen.innerHTML=head("Sueños","Que suene la alegría","Sigue las luces: toca el cuadro que brilla y enciende el ritmo.")+`<div class="rhythm-board" id="pads" role="group" aria-label="Tablero de ritmo"></div>${counter("count",9)}<p class="note">No hay tiempo límite ni respuestas malas.</p>`;
 const seq=[4,0,5,7,2,3,8,1,4];let n=0,locked=false;let pads=[];
 for(let i=0;i<9;i++){const b=document.createElement("button");b.className="pad";b.style.setProperty("--pad-color",palette[i%palette.length]);b.textContent=["✦","♫","✧","❋","♡","✺","♪","✴","✹"][i];b.setAttribute("aria-label",`Luz ${i+1}`);b.onclick=()=>{if(locked)return;if(i!==seq[n]){sfx("tap");toast("Sigue el cuadro iluminado");return}locked=true;b.classList.add("hit");let p=pos(b);burst(p.x,p.y,palette[i%palette.length],34,5);sfx("pop");vibrate(16);n++;$("count").textContent=n+" / 9";b.classList.remove("lit");b.setAttribute("aria-label", "Luz "+(i+1));if(n===seq.length){finishLevel(2);return}later(()=>{b.classList.remove("hit");locked=false;light()},220)};$("pads").append(b);pads.push(b);}
 function light(){pads.forEach((b,i)=>{b.classList.toggle("lit",i===seq[n]);b.setAttribute("aria-label",i===seq[n]?"Toca esta luz "+(i+1):"Luz "+(i+1))})}light();
}
function friendship(){stage("mission",3);screen.innerHTML=head("Amistad","De corazón a corazón","Une las estrellas, una a una, siguiendo la que brilla.")+`<div class="constellation" id="constellation" role="group" aria-label="Constelación de corazón"><svg viewBox="0 0 100 91" aria-hidden="true"><path class="guide" d="M50 83 L15 49 L9 27 L22 10 L38 12 L50 24 L62 12 L78 10 L91 27 L85 49 Z"/><polyline id="drawn" class="drawn" points=""/></svg></div>${counter("count",10)}<p class="note">Cada estrella representa una bonita coincidencia.</p>`;
 const points=[[50,83],[15,49],[9,27],[22,10],[38,12],[50,24],[62,12],[78,10],[91,27],[85,49]];let n=0;const nodes=[];
 function light(){nodes.forEach((b,i)=>{b.classList.toggle("done",i<n);b.classList.toggle("next",i===n);b.setAttribute("aria-label",i<n?"Estrella conectada":i===n?"Conecta esta estrella":"Estrella por conectar")})}
 function choose(i){if(i!==n||n>=points.length)return;let b=nodes[i],p=pos(b);burst(p.x,p.y,palette[i%6],24,3.6);sfx("tap");vibrate(16);n++;let done=points.slice(0,n);if(n===points.length)done=done.concat([points[0]]);$("drawn").setAttribute("points",done.map(p=>p.join(",")).join(" "));$("count").textContent=n+" / 10";light();if(n===10){burst(W/2,H*.45,"#ffd98d",85,7);finishLevel(3)}}
 points.forEach(([x,y],i)=>{const b=document.createElement("button");b.className="star-node";b.style.cssText=`--x:${x}%;--y:${y/91*100}%`;b.textContent="✦";b.onclick=()=>choose(i);b.addEventListener("pointerenter",e=>{if(e.buttons===1)choose(i)});$("constellation").append(b);nodes.push(b);});light();
}
function reward(i){stage("reward",i);screen.classList.add("reward");const l=levels[i];if(i===0){scene.classList.add("jar");screen.innerHTML=`<div class="kicker">¡Luz guardada!</div><h2 class="reward-title">${l.wish}</h2><div class="glass-card"><p class="description">${l.msg}</p></div><div class="jar-gap"></div>${action("next","Continuar el viaje")}`;}else{screen.innerHTML=`<div class="kicker">¡Misión completada!</div><div class="reward-center"><div class="reward-icon" aria-hidden="true">${l.icon}</div><h2>${l.wish}</h2><div class="glass-card"><p class="description">${l.msg}</p></div></div>${action("next","Continuar el viaje")}`;}
 bind("next",()=>{sfx();vibrate(12);openMap()});
}
function celebrate(){stage("mission",4);screen.innerHTML=head("El nuevo año","¡Ilumina el 2027!","Toca cinco veces el cielo y crea tu propio espectáculo de fuegos artificiales.")+`<button class="firework-zone" id="sky" type="button" aria-label="Lanzar fuegos artificiales"></button>${counter("count",5)}<p class="note">Cada toque pinta una nueva luz en el cielo.</p>`;let n=0,done=false;
 $("sky").addEventListener("click",e=>{if(done)return;const r=app.getBoundingClientRect(),s=$("sky").getBoundingClientRect();let x=e.detail?e.clientX-r.left:s.left+s.width/2-r.left,y=e.detail?e.clientY-r.top:s.top+s.height/2-r.top;launch(x,y);n++;$("count").textContent=n+" / 5";if(n>=5){done=true;finishLevel(4)}})
}
function finale(){stage("final");completed=5;screen.classList.add("final");screen.innerHTML=`<div class="kicker">De corazón a corazón</div><div class="final-year">2027</div><h1 class="final-greeting">¡Feliz Año Nuevo!</h1><p class="final-message">Que este nuevo año nos regale salud, paz, risas interminables, nuevas oportunidades y momentos que jamás olvidemos.</p><p class="final-message">Que la vida te sorprenda bonito, que tus sueños encuentren su camino y que nunca te falten motivos para celebrar.</p><p class="final-message">Gracias por coincidir conmigo en esta vida.</p><p class="signature">Con aprecio, Noé.</p>${pulse}<div class="final-actions">${action("share","Compartir","secondary")}${action("replay","Volver a jugar","secondary")}</div><p class="note">Toca el cielo para seguir celebrando.</p>`;
 confetti();for(let i=0;i<5;i++)later(()=>launch(W*(.16+Math.random()*.68),H*(.10+Math.random()*.23),i===0),i*220);
 if(!reduced)finalTimer=setInterval(()=>launch(W*(.18+Math.random()*.64),H*(.08+Math.random()*.25),false),1700);
 const touch=e=>{if(e.target.closest("button"))return;const r=app.getBoundingClientRect();launch(e.clientX-r.left,e.clientY-r.top)};screen.addEventListener("click",touch);cleanup.push(()=>screen.removeEventListener("click",touch));
 bind("replay",()=>{particles=[];fireworks=[];music.currentTime=0;intro()});bind("share",async()=>{const data={title:"LATIDOS 2027",text:"Un pequeño viaje para recibir el 2027 con buenas vibras. ¡Feliz Año Nuevo!",url:location.href.split("#")[0]};try{if(navigator.share)await navigator.share(data);else if(navigator.clipboard){await navigator.clipboard.writeText(data.url);toast("Enlace copiado para compartir")}else{window.prompt("Copia el enlace",data.url)}}catch(e){if(e.name!=="AbortError")toast("No se pudo compartir. Copia la dirección del navegador.")}});
}
intro();
})();
