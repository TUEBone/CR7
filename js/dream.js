const dreamSkills = [
 ['Explosionsball','Treffer verursachen Flächenschaden.'], ['Doppelschuss','Ein zusätzlicher Ball mit halber Stärke.'],
 ['Schnellschuss','25 % höhere Schussrate.'], ['Schusskraft','25 % mehr Schaden.'],
 ['Durchschuss','Ein weiteres Ziel durchschlagen.'], ['Bandenball','Ein zusätzlicher Abpraller.'],
 ['Eisball','Getroffene Gegner werden langsamer.'], ['Satellitenball','Pro Skillstufe kreist ein weiterer Fußball um dich.'],
 ['Lebensregeneration','Alle drei Sekunden Leben zurückgewinnen.'], ['Schutzaura','Blockiert einen Kontakt und lädt sich wieder auf.'],
 ['Kondition','20 zusätzliche Lebenspunkte.'], ['Zweikampfstärke','20 % weniger Kontaktschaden.'],
 ['Sprintschnelligkeit','15 % schneller laufen.'], ['Sternenmagnet','Sterne aus größerer Entfernung einsammeln.'],
 ['Befreiungsschlag','Nach einem Treffer Gegner wegstoßen.'], ['SIUUU-Jubel','Jeder fünfte Sieg lähmt Gegner in der Nähe.'],
 ['Feuerspur','Deine Spur brennt drei Sekunden und verursacht pro Stufe 20 % deines Schussschadens je Sekunde.'],
 ['Sprungkraft','Ronaldos Landung erzeugt alle vier Sekunden eine Bodenwelle.'],
 ['Riesenball','Alle eigenen Fußbälle werden größer.']
];
const dreamAsset = path => new URL(path,import.meta.url).href;
const tau = 2*Math.PI;
const bound = (x,lo,hi) => Math.max(lo,Math.min(hi,x));
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);

const dreamStatsKey = 'cr7-dream-statistics';
const dreamStatsLabels = {
 runs:'Träume gestartet', kills:'Gegner besiegt insgesamt', stars:'Traumsterne gesammelt',
 reached:'Hordenmodus erreicht', hordeRuns:'Hordenmodus gestartet',
 hordeKills:'Gegner im Hordenmodus besiegt', bestKills:'Meiste Horden-Kills pro Lauf',
 bestTime:'Längste Hordenrunde', totalTime:'Spielzeit im Hordenmodus insgesamt'
};
function readDreamStats(){
 let saved;
 try { saved=JSON.parse(localStorage.getItem(dreamStatsKey)); } catch {}
 return Object.fromEntries(Object.keys(dreamStatsLabels).map(key=>[
  key, Number.isFinite(saved?.[key]) && saved[key]>=0 ? saved[key] : 0
 ]));
}
export function openDreamStats(trigger){
 const stats=readDreamStats();
 const dialog=document.createElement('dialog');
 dialog.className='room-action-menu';
 dialog.setAttribute('aria-label','Traumstatistik');
 dialog.innerHTML='<h2>Traumstatistik</h2><dl></dl><form method="dialog"><button>Zurück</button></form>';
 for(const [key,label] of Object.entries(dreamStatsLabels)){
  const term=document.createElement('dt'), value=document.createElement('dd');
  term.textContent=label;
  const seconds=Math.floor(stats[key]);
  value.textContent=key.endsWith('Time') ? Math.floor(seconds/60)+' Min. '+seconds%60+' Sek.' : stats[key].toLocaleString('de-DE');
  dialog.querySelector('dl').append(term,value);
 }
 dialog.addEventListener('close',()=>{dialog.remove();trigger.focus();},{once:true});
 document.body.append(dialog);
 dialog.showModal();
}

export function careerShotMultiplier(points=0){
 const stages=Number.isFinite(points)?Math.floor(bound(points,0,100)/10):0;
 return (10+stages)/10;
}

// Permanent boss rewards, separate from the star upgrades of each individual dream.
export const freshDreamAbilities=()=>({points:0,strength:0,defense:0,speed:0});
const abilityNames=[['strength','Stärke',10,'Schusskraft'],['defense','Verteidigung',-5,'erlittener Schaden'],['speed','Geschwindigkeit',10,'Laufgeschwindigkeit']];
export function spendDreamPoint(abilities,key){
 if(!abilityNames.some(([id])=>id===key)||abilities.points<=0||abilities[key]>=10)return false;
 abilities.points--;abilities[key]++;return true;
}
export function bossSkillDrop(random=Math.random){return random()<.1;}
export function dreamAbilityBonuses(abilities=freshDreamAbilities(),career=1){
 return {power:career+abilities.strength/10,damageTaken:1-abilities.defense/20,speed:1+abilities.speed/10};
}
function renderAbilities(container,abilities,onChange,onBack){
 container.replaceChildren();
 const heading=document.createElement('h2');heading.textContent='Dauerhafte Fähigkeiten';container.append(heading);
 const points=document.createElement('p');points.textContent='💎 '+abilities.points+' freie Skillpunkte';points.setAttribute('role','status');container.append(points);
 const hint=document.createElement('p');hint.textContent='Jeder Boss kann mit 10 % Chance eine Skillpunkt-Truhe hinterlassen. Deine Fähigkeiten bleiben in allen Träumen erhalten.';container.append(hint);
 for(const [key,name,perPoint,benefit] of abilityNames){
  const rank=abilities[key],button=document.createElement('button');
  const percent=rank*perPoint;
  button.textContent=name+' · '+rank+'/10 · '+(percent>=0?'+':'')+percent+' % '+benefit+' (je '+(perPoint>0?'+':'')+perPoint+' %)'+(rank===10?' · MAX':abilities.points>0?' · +1':'');
  button.disabled=rank===10||abilities.points<=0;
  button.onclick=()=>{
   if(spendDreamPoint(abilities,key)){onChange();renderAbilities(container,abilities,onChange,onBack);}
  };
  container.append(button);
 }
 const back=document.createElement('button');back.textContent='Zurück';back.onclick=onBack;container.append(back);
 (container.querySelector('button:not(:disabled)')||back).focus();
}
export function openDreamAbilities(trigger,abilities=freshDreamAbilities(),onChange=()=>{}){
 const dialog=document.createElement('dialog');
 dialog.className='room-action-menu dream-choice-menu';
 dialog.setAttribute('aria-label','Dauerhafte Traumfähigkeiten');
 dialog.addEventListener('close',()=>{dialog.remove();trigger.focus();},{once:true});
 document.body.append(dialog);
 renderAbilities(dialog,abilities,onChange,()=>dialog.close());
 dialog.showModal();
 dialog.querySelector('button:not(:disabled)')?.focus();
}

export function openDream(bed,onLevelWon=()=>{},careerPoints=0,abilities=freshDreamAbilities(),onAbilitiesChanged=()=>{}) {
 const careerMultiplier=careerShotMultiplier(careerPoints);
 const dialog=document.createElement('dialog');
 dialog.id='dream-arena';
 dialog.setAttribute('aria-label','Ronaldos Traumstadion');
 dialog.innerHTML='<canvas aria-label="Traumstadion"></canvas><div class="dream-hud"><span></span><button>Pause</button></div><div class="dream-panel"></div>';
 document.body.append(dialog);
 dialog.showModal();
 const canvas=dialog.querySelector('canvas'), ctx=canvas.getContext('2d');
 const panel=dialog.querySelector('.dream-panel'), hud=dialog.querySelector('.dream-hud span');
 const pauseButton=dialog.querySelector('.dream-hud button');
 const controls=new AbortController(), keys=new Set(), sticks=new Map();
 const listen=(el,event,fn,opts={})=>el.addEventListener(event,fn,{...opts,signal:controls.signal});
 const sheet=new Image();
 let width,height,raf,last=0,state='sleep',elapsed=0,level=1,bossSpawned=false;
 let spawn=0,shot=0,kick=0,invincible=0,shield=0,regen=0,kills=0,stars=0,cost=5;
 let aim=Math.PI/2,manual=false,walk=0,heading=aim,locked=false,gamepadPause=false,menuPad=false;
 const player={x:0,y:0,hp:120,max:120}, skills=Array(dreamSkills.length).fill(0);
 const permanent=()=>dreamAbilityBonuses(abilities,careerMultiplier);
 const standardBallDamage=(rank=skills[3])=>2*(1+.25*rank)*permanent().power;
 const satelliteBallDamage=(rank=skills[7])=>2*rank*permanent().power;
 let chestNotice=0;
 let hordeWave=0,horde=false;
 let nextWave=4;
 let enemies=[],balls=[],drops=[],effects=[],trail=[];
 let collectedStars=0,hordeKills=0,reached=0;
 let recorded={runs:0,kills:0,stars:0,reached:0,hordeRuns:0,hordeKills:0,totalTime:0};
 function saveStats(){
  const current={runs:1,kills,stars:collectedStars,reached,hordeRuns:Number(horde),hordeKills,totalTime:horde?elapsed:0};
  const stats=readDreamStats();
  for(const key of Object.keys(current))stats[key]+=current[key]-recorded[key];
  stats.bestKills=Math.max(stats.bestKills,hordeKills);
  stats.bestTime=Math.max(stats.bestTime,current.totalTime);
  try {
   localStorage.setItem(dreamStatsKey,JSON.stringify(stats));
   recorded=current;
  } catch {}
 }
 listen(window,'pagehide',saveStats);
 function resize(){
  const oldW=width,oldH=height,scale=640/Math.min(canvas.clientWidth||1,canvas.clientHeight||1);
  width=Math.round(canvas.clientWidth*scale);height=Math.round(canvas.clientHeight*scale);
  canvas.width=width;canvas.height=height;
  for(const p of [player,...enemies,...balls,...drops,...effects,...trail]){
   p.x=oldW?p.x*width/oldW:width/2;p.y=oldH?p.y*height/oldH:height/2;
  }
 }
 resize(); listen(window,'resize',resize);
 function close(){
  if(state==='closed')return;
  saveStats();
  state='closed';cancelAnimationFrame(raf);controls.abort();dialog.close();dialog.remove();bed.focus();
 }
 function menu(title,buttons){
  keys.clear();sticks.clear();locked=false;panel.hidden=false;panel.replaceChildren();
  const h=document.createElement('h2');h.textContent=title;panel.append(h);
  for(const [label,action] of buttons){
   const b=document.createElement('button');b.textContent=label;b.onclick=action;panel.append(b);
  }
  panel.querySelector('button')?.focus();
 }
 function resume(){state='play';panel.hidden=true;pauseButton.focus();last=performance.now();}
 function pause(){
  if(state!=='play'&&state!=='pause')return;
  state='pause';menu('Traumpause',[
   ['Weiterspielen',resume],['Dauerhafte Fähigkeiten · '+abilities.points+' frei',()=>{state='abilities';renderAbilities(panel,abilities,onAbilitiesChanged,()=>{state='pause';pause();});}],['Zielen: '+(manual?'Manuell':'Automatisch'),()=>{manual=!manual;pause();}],
   ['Schadenswerte',()=>{
    menu('Schadenswerte',[['Zurück',pause]]);
    const list=document.createElement('p');
    list.textContent=['Karrierebonus: '+careerMultiplier.toLocaleString('de-DE',{minimumFractionDigits:1})+'× Ball-Schusskraft','Dauerhafte Stärke: +'+abilities.strength*10+' %','Standardschuss: '+standardBallDamage().toLocaleString('de-DE')+' Schaden',...dreamSkills.flatMap(([name],i)=>skills[i]?[name+': '+damageInfo(i,skills[i])]:[])].join(' · ');
    panel.insertBefore(list,panel.querySelector('button'));
   }],['Aufwachen',close]]);
 }
 function finish(win){
  saveStats();
  state='end';menu(win?'Level 5 geschafft! +10 Wohnmünzen':'Ronaldo wacht auf …',[['Zurück ins Wohnzimmer',close]]);
 }
 function damageInfo(i,rank){
  const shotDamage=standardBallDamage(i===3?rank:skills[3]);
  const fmt=n=>n.toLocaleString('de-DE',{maximumFractionDigits:3});
  if(i===18)return [1,1.5,1.75,2][rank].toLocaleString('de-DE')+'× Balldurchmesser';
  if(i===17)return (2*rank)+' Flächenschaden im Radius von '+(55+5*rank);
  if(i===7)return rank+' umlaufende Bälle · '+fmt(satelliteBallDamage(rank))+' Schaden je Ball und Treffer';
  if(i===16)return fmt(.2*rank*shotDamage)+' Schaden pro Sekunde in der Spur';
  if(i===0)return fmt(shotDamage*.5)+' Flächenschaden beim Hauptball (50 % des jeweiligen Treffers)';
  if(i===1)return rank+' Zusatzbälle mit je '+fmt(shotDamage*.5)+' Schaden';
  if(i===15||i===14)return '0 direkter Schaden';
  if(i<7)return fmt(shotDamage)+' Schaden pro Hauptball';
  return '0 direkter Schaden';
 }
 function upgrade(){
  const choices=skills.map((n,i)=>i).filter(i=>skills[i]<3);
  if(stars<cost||!choices.length)return;
  state='upgrade';stars-=cost;cost+=2;
  const buttons=[];
  while(choices.length&&buttons.length<3){
   const i=choices.splice(Math.floor(Math.random()*choices.length),1)[0];
   buttons.push([dreamSkills[i][0]+' '+(skills[i]+1)+' · '+dreamSkills[i][1]+' · '+damageInfo(i,skills[i]+1),()=>{
    skills[i]++;if(i===17 && skills[i]===1)nextWave=elapsed+4;if(i===10){player.max+=20;player.hp+=20;}resume();
   }]);
  }
  menu('Wähle deinen Traumskill',buttons);
 }
 pauseButton.onclick=pause;
 listen(dialog,'cancel',e=>{e.preventDefault();if(state==='play')pause();else if(state==='pause')resume();else if(state==='abilities'){state='pause';pause();}else if(state==='end')close();});
 listen(window,'blur',()=>{if(state==='play')pause();});
 listen(document,'visibilitychange',()=>{if(document.hidden&&state==='play')pause();});
 function key(e,down){
  const k=e.key.toLowerCase();e.stopImmediatePropagation();
  if(!['arrowleft','arrowup','arrowright','arrowdown','a','s','d','w',' ','enter','escape','backspace'].includes(k))return;
  if(state!=='play'){
   if(down&&k.startsWith('arrow')){e.preventDefault();cycle(k==='arrowup'||k==='arrowleft'?-1:1);}
   if(down&&(k==='escape'||k==='backspace')&&(state==='pause'||state==='abilities')){e.preventDefault();if(state==='abilities'){state='pause';pause();}else resume();}
   return;
  }
  e.preventDefault();
  if(down&&(k==='escape'||k==='backspace')){pause();return;}
  if(k==='enter'||k===' ')locked=down;
  if(down)keys.add(k);else keys.delete(k);
 }
 function cycle(dir){const bs=[...panel.querySelectorAll('button:not(:disabled)')];if(bs.length)bs[(bs.indexOf(document.activeElement)+dir+bs.length)%bs.length].focus();}
 listen(window,'keydown',e=>key(e,true),{capture:true});listen(window,'keyup',e=>key(e,false),{capture:true});
 const pointer=(e)=>({x:e.offsetX*width/canvas.clientWidth,y:e.offsetY*height/canvas.clientHeight});
 listen(canvas,'pointerdown',e=>{
  if(state!=='play')return;
  const p=pointer(e);const aiming=manual&&(e.pointerType==='mouse'||p.x>width/2);
  sticks.set(e.pointerId,{...p,ox:p.x,oy:p.y,aiming,mouse:e.pointerType==='mouse'});
  canvas.setPointerCapture(e.pointerId);
 });
 listen(canvas,'pointermove',e=>{const s=sticks.get(e.pointerId);if(s)Object.assign(s,pointer(e));});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,type,e=>sticks.delete(e.pointerId));
 const bossNames=['Linienrichter','Die Grätsche','Freistoßkünstler','Mauerchef','Pokalhüter'];
 const badges=['🚩','🥈','🟣','🛡️','🧤'];
 function beginSpecial(e){
  const angle=Math.atan2(player.y-e.y,player.x-e.x);
  return {time:0,x:e.x,y:e.y,targetY:player.y/height,gap:bound(player.x/width,.15,.85),
   angle,side:e.y<height/2?1:-1,range:distance(e,player)+120};
 }
 function dash(e,a,t){
  const travel=bound(t,0,.8)*a.range/.8;
  e.x=bound(a.x+Math.cos(a.angle)*travel,20,width-20);
  e.y=bound(a.y+Math.sin(a.angle)*travel,20,height-20);
 }
 function curve(a,i,t){
  const angle=a.angle+(i-1)*.18,forward=t*(a.range+120),bend=85*Math.sin(t*Math.PI)*(i===1?-1:1);
  return {x:a.x+Math.cos(angle)*forward-Math.sin(angle)*bend,y:a.y+Math.sin(angle)*forward+Math.cos(angle)*bend};
 }
 function rebound(pos,limit){const span=limit-24,phase=((pos-12)%(2*span)+2*span)%(2*span);return 12+Math.min(phase,2*span-phase);}
 function ballScale(){return [1,1.5,1.75,2][skills[18]];}
 function bossBall(p,paint){if(paint)label(p,'⚽','#fff',56);return distance(player,p)<38;}
 function special(e,paint){
  const a=e.attack,t=a.time;
  if(e.bossLevel===1){
   const y=a.targetY*height;
   if(paint){ctx.fillStyle=t<2?'#ffcd394f':'#fd5537aa';ctx.fillRect(0,y-88,width,176);}
   return t>=2 && Math.abs(player.y-y)<88;
  }
  if(e.bossLevel===2 || (e.bossLevel===5 && t>=3)){
   const prep=e.bossLevel===2?0:3,progress=t-prep-1;
   if(progress<0 && paint){ctx.strokeStyle='#ffce55';ctx.setLineDash([12,8]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(a.x+Math.cos(a.angle)*a.range,a.y+Math.sin(a.angle)*a.range);ctx.stroke();ctx.setLineDash([]);}
   if(progress>=0&&!paint)dash(e,a,progress);
   return progress>=0 && progress<.8 && distance(e,player)<36;
  }
  if(e.bossLevel===3){
   let touched=false;
   for(let i=0;i<3;i++){
    const progress=(t-.85-i*.65)/1.45;
    if(progress<0 && progress>-.6 && paint){
     ctx.beginPath();ctx.strokeStyle='#dc9cff';for(let j=0;j<=16;j++){const p=curve(a,i,j/16);if(j)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);}ctx.stroke();
    }
    if(progress>=0&&progress<=1)touched=bossBall(curve(a,i,progress),paint)||touched;
   }
   return touched;
  }
  if(e.bossLevel===4){
   let touched=false;
   for(let index=0;index<3;index++){
   const age=t-index*2;if(age<0||age>6)continue;
   const start=a.side===1?0:height,y=start+a.side*height*bound((age-1)/5,0,1),gap=bound(a.gap*width+(index===1?80:0),65,width-65);
   if(paint){ctx.fillStyle='#ffbc48aa';ctx.fillRect(0,y-12,gap-55,24);ctx.fillRect(gap+55,y-12,width-gap-55,24);
    for(let x=22;x<width;x+=42)if(Math.abs(x-gap)>70)sprite({x,y},4,Math.PI/2*a.side,40);}
   touched ||= age>=1&&Math.abs(player.y-y)<24&&Math.abs(player.x-gap)>47;
   }return touched;
  }
  let touched=false;
  for(const sign of [-1,1]){
   const age=t-.5;if(age<0)continue;
   const wall=sign<0?12:width-12;
   const vx=(wall-a.x)/.8;
   const p={x:rebound(a.x+vx*age,width),y:rebound(a.y+(a.targetY*height-a.y)*age/1.6,height)};
   touched=bossBall(p,paint)||touched;
  }
  return touched;
 }
 function bossMove(e,dt){
  if(!e.attack && elapsed>=e.nextAttack)e.attack=beginSpecial(e);
  if(!e.attack)return false;
  const a=e.attack,prev=a.time;a.time+=dt;
  if(e.bossLevel===5 && prev<3 && a.time>=3){
   a.angle=Math.atan2(player.y-e.y,player.x-e.x);a.range=distance(player,e)+120;
  }
  const touched=special(e,false);
  if(a.time>[2.35,3.2,3.8,10.1,6.2][e.bossLevel-1]){e.attack=null;e.nextAttack=elapsed+3;}
  return touched;
 }
 function spawnEnemy(boss=false,bossLevel=level){
  const highest=level-1,oldest=highest-2;
  let type=boss?Math.min(bossLevel-1,2):Math.max(0,highest-Math.floor(Math.random()*2));
  if(!boss && oldest>=0 && Math.random()<.16 && enemies.filter(e=>e.type===oldest).length<5)type=oldest;
  const edge=Math.floor(Math.random()*4);
  const x=edge<2?(edge===0?18:width-18):Math.random()*(width-36)+18;
  const y=edge>=2?(edge===2?18:height-18):Math.random()*(height-36)+18;
  const tier=horde&&!boss?hordeWave:0;
  if(tier)type=4;
  const multiplier=1.5**tier;
  const hp=boss?(10+5*type)*15:[10,15,20,30,40][type]*multiplier;
  enemies.push({x,y,type,boss,bossLevel,tier,damage:(5+2.5*type)*multiplier,nextAttack:elapsed+1,hp,max:hp,slow:0,stun:0,orbitReady:[],angle:0});
 }
 function hit(e,damage){if(e.hp<=0)return;e.hp-=damage;
  if(e.hp<=0){kills++;if(horde)hordeKills++;drops.push({x:e.x,y:e.y});
   if(e.boss&&bossSkillDrop())drops.push({x:bound(e.x+24,18,width-18),y:bound(e.y,20,height-20),chest:true});
   if(skills[15]&&kills%5===0)for(const other of enemies)if(distance(other,e)<160)other.stun=skills[15];
  }
 }
 function collectChest(d){
  if(d.collected)return false;
  d.collected=true;abilities.points=Math.min(1000000000,abilities.points+1);
  chestNotice=3;onAbilitiesChanged();return true;
 }
 function update(dt,pad){
  elapsed+=dt;chestNotice=Math.max(0,chestNotice-dt);spawn-=dt;shot-=dt;kick-=dt;invincible-=dt;shield-=dt;regen+=dt;
  if(regen>=3){regen-=3;player.hp=Math.min(player.max,player.hp+skills[8]);}
  const limit=[20,20,25,30,30][level-1];
  if(horde && elapsed>=(hordeWave+1)*30){
   hordeWave++;spawnEnemy(true,1+(hordeWave-1)%5);spawn=0;
  }
  if(!horde && !bossSpawned && elapsed>=60){
   if(enemies.length>=limit){
    const farthest=enemies.reduce((a,b)=>distance(a,player)>distance(b,player)?a:b);
    enemies.splice(enemies.indexOf(farthest),1);
   }
   spawnEnemy(true);bossSpawned=true;
  }
  if(spawn<=0&&(horde || (enemies.length<limit-(elapsed>=56?1:0)&&!bossSpawned))){spawnEnemy();spawn=horde?Math.max(.22,.6-elapsed*.001):1.6-level*.2;}
  let dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
  let dy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
  let directed=false;
  for(const s of sticks.values()){
   const x=s.aiming&&s.mouse?s.x-player.x:s.x-s.ox,y=s.aiming&&s.mouse?s.y-player.y:s.y-s.oy;
   if(s.aiming&&Math.hypot(x,y)>4){
    aim=Math.atan2(y,x);directed=true;
    const length=Math.hypot(x,y);
    if(!s.mouse&&length>40){s.ox=s.x-40*x/length;s.oy=s.y-40*y/length;}
   }
   if(!s.aiming){const radius=40,scale=Math.max(radius,Math.hypot(x,y));dx+=x/scale;dy+=y/scale;
    if(scale>radius){s.ox=s.x-x*radius/scale;s.oy=s.y-y*radius/scale;}}
  }
  if(pad){
   dx+=(Math.abs(pad.axes[0])>.15?pad.axes[0]:0)+Number(!!pad.buttons[15]?.pressed)-Number(!!pad.buttons[14]?.pressed);
   dy+=(Math.abs(pad.axes[1])>.15?pad.axes[1]:0)+Number(!!pad.buttons[13]?.pressed)-Number(!!pad.buttons[12]?.pressed);
   if(manual&&Math.hypot(pad.axes[2],pad.axes[3])>.25){aim=Math.atan2(pad.axes[3],pad.axes[2]);directed=true;}
  }
  const previous={x:player.x,y:player.y};
  const len=Math.hypot(dx,dy),speed=155*(permanent().speed+.15*skills[12]);
  if(len>.1){heading=Math.atan2(dy,dx);walk+=dt*10;player.x=bound(player.x+dx/Math.max(1,len)*speed*dt,18,width-18);player.y=bound(player.y+dy/Math.max(1,len)*speed*dt,20,height-20);}
  else walk=0;
  if(invincible<=0 && hazards().some(({x,y,alpha})=>alpha>=.99 && ((player.x-x*width)/32)**2+((player.y-y*height)/20)**2<=1)){
   player.hp-=4*permanent().damageTaken;invincible=1;if(player.hp<=0){finish(false);return;}
  }
  trail=trail.filter(flame=>(flame.life-=dt)>0);
  if(skills[16] && distance(previous,player)>0 && (!trail.length || distance(previous,trail[trail.length-1])>=9)){
   trail.push({...previous,life:3});
  }
  let target=null;for(const e of enemies)if(!target||distance(e,player)<distance(target,player))target=e;
  if(!manual&&target)aim=Math.atan2(target.y-player.y,target.x-player.x);
  if(manual&&!directed&&!locked&&len>.1&&!Array.from(sticks.values()).some(s=>s.aiming))aim=heading;
  if(shot<=0&&(manual||target)){
   for(let i=0;i<1+skills[1];i++){
    const a=aim+(i===0?0:(i%2?1:-1)*.14*Math.ceil(i/2));
    balls.push({x:player.x+Math.cos(a)*15,y:player.y+Math.sin(a)*15,vx:Math.cos(a)*390,vy:Math.sin(a)*390,life:3,damage:standardBallDamage()*(i?.5:1),bounce:skills[5],pierce:skills[4],hits:new Set()});
   }
   shot=.45/(1+.25*skills[2]);kick=.14;
  }
  for(const ball of balls){
   ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;ball.life-=dt;
   if(ball.x<5||ball.x>width-5||ball.y<5||ball.y>height-5){
    if(ball.bounce--<=0){ball.life=0;continue;}
    if(ball.x<5||ball.x>width-5)ball.vx*=-1;if(ball.y<5||ball.y>height-5)ball.vy*=-1;
    ball.x=bound(ball.x,5,width-5);ball.y=bound(ball.y,5,height-5);
   }
   for(const e of enemies)if(e.hp>0&&!ball.hits.has(e)&&distance(ball,e)<(e.boss?30:19)+9*(ballScale()-1)){
    ball.hits.add(e);hit(e,ball.damage);e.slow=skills[6]?2:0;
    if(skills[0]){const radius=48+12*skills[0];effects.push({x:e.x,y:e.y,radius,life:.2});
     for(const other of enemies)if(other!==e&&distance(e,other)<radius)hit(other,ball.damage*.5);}
    if(ball.pierce--<=0){ball.life=0;break;}
   }
  }
  balls=balls.filter(b=>b.life>0);effects=effects.filter(e=>(e.life-=dt)>0);
  if(skills[17] && elapsed>=nextWave){
   nextWave=elapsed+4;
   const radius=55+5*skills[17];
   effects.push({x:player.x,y:player.y,radius,life:.45,wave:true});
   for(const e of enemies)if(distance(player,e)<=radius)hit(e,2*skills[17]);
  }
  const orbitBalls=satellites();
  for(const e of enemies){
   if(e.hp<=0)continue;
   e.angle=Math.atan2(player.y-e.y,player.x-e.x);e.slow-=dt;e.stun-=dt;
   const attacking=e.boss && bossMove(e,e.stun>0?0:dt);
   const step=(42+level*5)*(e.slow>0?1-.3*skills[6]:1)*(e.stun>0||e.attack?0:dt);
   e.x+=Math.cos(e.angle)*step;e.y+=Math.sin(e.angle)*step;
   if(skills[16] && trail.some(flame=>distance(flame,e)<21)){
    hit(e,dt*.2*skills[16]*standardBallDamage());
   }
   orbitBalls.forEach((ball,index)=>{
    if(elapsed >= (e.orbitReady[index] ?? 0) && distance(e,ball)<24+11.5*(ballScale()-1)){
     hit(e,satelliteBallDamage());
     e.orbitReady[index]=elapsed+.6;
    }
   });
   if(e.hp>0&&invincible<=0&&(attacking||distance(e,player)<(e.boss?34:22))){
    invincible=1;
    if(skills[9]&&shield<=0){shield=20/skills[9];continue;}
    player.hp-=(attacking?25:e.damage)*(1-.2*skills[11])*permanent().damageTaken;
    if(skills[14])for(const other of enemies)if(distance(player,other)<85){const a=Math.atan2(other.y-player.y,other.x-player.x);other.x=bound(other.x+Math.cos(a)*45*skills[14],15,width-15);other.y=bound(other.y+Math.sin(a)*45*skills[14],15,height-15);}
    if(player.hp<=0){finish(false);return;}
   }
  }
  const completed=enemies.some(e=>e.boss&&e.hp<=0);
  enemies=enemies.filter(e=>e.hp>0);
  let wonChest=false;
  for(const d of drops){
   const dist=distance(player,d);
   // Story levels end immediately upon a boss victory: give any chest as part of the level reward.
   if(d.chest){
    if(completed&&!horde)wonChest=collectChest(d)||wonChest;
    else if(dist<28)collectChest(d);
    continue;
   }
   if(dist<18){stars++;collectedStars++;d.collected=true;}
   else if(dist<42+35*skills[13]){const step=Math.min(dist,240*dt);d.x+=(player.x-d.x)/dist*step;d.y+=(player.y-d.y)/dist*step;}
  }
  drops=drops.filter(d=>!d.collected);
  if(completed&&!horde){
   onLevelWon();
   if(level===5){
    reached=1;saveStats();
    state='between';menu('Level 5 geschafft! +10 Wohnmünzen'+(wonChest?' · 💎 Truhe: +1 Skillpunkt':''),[
     ['Aufwachen',close],['Hordenmodus',()=>{horde=true;elapsed=0;saveStats();nextWave=4;spawn=0;enemies=[];balls=[];effects=[];trail=[];resume();}]
    ]);return;
   }
   state='between';
   menu('Level '+level+' geschafft! +10 Wohnmünzen'+(wonChest?' · 💎 Truhe: +1 Skillpunkt':''),[['Weiter zu Level '+(level+1),()=>{
    level++;elapsed=0;nextWave=4;spawn=0;bossSpawned=false;enemies=[];balls=[];trail=[];effects=[];
    resume();upgrade();
   }]]);
   return;
  }
  upgrade();
 }
 function satellites(){
  const count=skills[7];
  return Array.from({length:count},(_,index)=>{
   const angle=elapsed*3.75+index*tau/count;
   return {x:player.x+Math.cos(angle)*47,y:player.y+Math.sin(angle)*47};
  });
 }
 function sprite(p,row,a,size){
  const direction=(Math.round((Math.PI/2-a)*16/tau)+16)%16;
  ctx.drawImage(sheet,80*direction,80*row,80,80,p.x-size/2,p.y-size*.72,size,size);
 }
 function label(p,s,color,size){ctx.font='bold '+size+'px system-ui';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(s,p.x,p.y);}
 const pitches=[
  ['Vulkanarena','#251e30','#302335','#ff582d',[[.23,.33],[.74,.65]]],
  ['Nebelmoor','#263a40','#2b4446','#93ce50',[[.27,.68],[.73,.27],[.18,.32]]],
  ['Dämmerwald','#355347','#395b4d','#ffc353',[[.26,.34],[.74,.38],[.55,.76]]],
  ['Morgenwiese','#4a7758','#568360','#f5aa53',[[.25,.25],[.72,.65]]],
  ['Sonnenstadion','#75a95b','#83b667','#f5b358',[[.24,.68],[.76,.32],[.55,.82]]]
 ];
 function hazards(){
  const phase=elapsed%12,cycle=Math.floor(elapsed/12)+(phase>=11?1:0);
  const alpha=phase<10?1:Math.abs(phase-11);
  return pitches[level-1][4].map(([x,y],i)=>({
   x:cycle?.12+.76*((x+cycle*.381966)%1):x,
   y:cycle?.12+.76*((y+cycle*.618034)%1):y,alpha,i
  }));
 }
 function draw(){
  const [name,base,stripe,color,pools]=pitches[level-1];ctx.fillStyle=base;ctx.fillRect(0,0,width,height);
  for(let i=0;i<10;i+=2){ctx.fillStyle=stripe;ctx.fillRect(0,i*height/10,width,height/10);}
  ctx.save();
  const light=ctx.createRadialGradient(width*.78,height*.12,5,width*.78,height*.12,width*.8);
  light.addColorStop(0,['#ce42382a','#adc3cc32','#b68bc642','#ffe3aa60','#ffefaf88'][level-1]);
  light.addColorStop(1,'transparent');ctx.fillStyle=light;ctx.fillRect(0,0,width,height);
  const motif=['✦','≈','♠','❧','✿'][level-1];
  ctx.globalAlpha=.32;
  for(let i=0;i<16;i++){
   const x=(i+.5)*width/16;
   label({x,y:height-16-(i%3)*6},motif,['#f99874','#c0d7dc','#082f28','#ebf1b6','#fff4ba'][level-1],17+i%4*3);
  }
  ctx.restore();
  ctx.strokeStyle='#80bba577';ctx.lineWidth=3;ctx.strokeRect(12,12,width-24,height-24);
  ctx.beginPath();ctx.moveTo(12,height/2);ctx.lineTo(width-12,height/2);ctx.stroke();ctx.beginPath();ctx.arc(width/2,height/2,65,0,tau);ctx.stroke();
  for(const pool of hazards()){
   ctx.save();ctx.translate(pool.x*width,pool.y*height);ctx.scale(1,.66);ctx.globalAlpha=pool.alpha;
   const glow=ctx.createRadialGradient(-5,-4,2,0,0,36);
   glow.addColorStop(0,'#fff5b0');glow.addColorStop(.33,color);glow.addColorStop(.74,level===1?'#b32a0d':'#746238');glow.addColorStop(1,'#30252a');
   ctx.fillStyle=glow;ctx.beginPath();
   for(let n=0;n<=48;n++){const a=n*tau/48,r=32+3*Math.sin(5*a+pool.i)+2*Math.cos(3*a);ctx.lineTo(r*Math.cos(a),r*Math.sin(a));}
   ctx.closePath();ctx.fill();
   for(let k=0;k<5;k++){const a=k*2.4+pool.i,x=15*Math.cos(a),y=17*Math.sin(a);
    ctx.strokeStyle='#ffefaf';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(x,y,1+(elapsed+k)%3,Math.PI,1.9*Math.PI);ctx.stroke();
    if(level===1){ctx.fillStyle='#542a25';ctx.beginPath();ctx.moveTo(x-7,y+3);ctx.lineTo(x-2,y-2);ctx.lineTo(x+6,y-3);ctx.lineTo(x+3,y+1);ctx.closePath();ctx.fill();}
   }ctx.restore();
  }
  for(const flame of trail){
   ctx.globalAlpha=Math.min(.85,flame.life);
   ctx.fillStyle='#ff6228';ctx.beginPath();ctx.arc(flame.x,flame.y,10,0,tau);ctx.fill();
   ctx.fillStyle='#ffc04c';ctx.beginPath();ctx.arc(flame.x,flame.y-2,5,0,tau);ctx.fill();
  }
  ctx.globalAlpha=1;
  for(const e of enemies)if(e.boss&&e.attack)special(e,true);
  for(const d of drops){
   if(!d.chest){label(d,'★','#ffdc60',21);continue;}
   ctx.save();ctx.translate(d.x,d.y);
   ctx.shadowColor='#ffce5c';ctx.shadowBlur=14;ctx.fillStyle='#b87327';ctx.fillRect(-15,-12,30,22);
   ctx.shadowBlur=0;ctx.strokeStyle='#ffdc78';ctx.lineWidth=3;ctx.strokeRect(-15,-12,30,22);
   ctx.beginPath();ctx.moveTo(-15,-3);ctx.lineTo(15,-3);ctx.stroke();ctx.fillStyle='#fff0a0';ctx.fillRect(-3,-6,6,9);ctx.restore();
   label({x:d.x,y:d.y-18},'💎','#fff',18);
  }
  for(const e of enemies){if(e.type>=3){
    ctx.save();ctx.filter=e.type===3?'hue-rotate(135deg) saturate(1.7)':'hue-rotate(290deg) saturate(2)';
    sprite(e,5,e.angle,e.type===3?62:69);ctx.restore();
    label({x:e.x,y:e.y-44},e.tier?'♛ '+(5+e.tier):e.type===3?'◆':'♛',e.type===3?'#5affce':'#ff85bf',16);
   }else sprite(e,e.type+3,e.angle,e.boss?88:55);if(e.boss){label({x:e.x,y:e.y-70},badges[e.bossLevel-1]+' '+bossNames[e.bossLevel-1],'#ffdf85',17);ctx.fillStyle='#ffd260';ctx.fillRect(e.x-25,e.y-64,50*e.hp/e.max,4);}}
  ctx.globalAlpha=invincible>0?.65:1;sprite(player,kick>0?2:walk?1:0,kick>0?aim:walk?heading:aim,60+Math.sin(walk)*1.5);ctx.globalAlpha=1;
  if(skills[9]&&shield<=0){ctx.strokeStyle='#82dcff';ctx.beginPath();ctx.arc(player.x,player.y-8,29,0,tau);ctx.stroke();}
  for(const b of balls)label(b,'⚽','#fff',18*ballScale());
  for(const ball of satellites())label(ball,'⚽','#fff',23*ballScale());
  for(const e of effects){ctx.strokeStyle=e.wave?'#a7f4ff':'#ffcb5c';ctx.beginPath();ctx.arc(e.x,e.y,e.radius*(1-e.life/(e.wave?.45:.21)),0,tau);ctx.stroke();}
  for(const s of sticks.values()){ctx.strokeStyle='#ffffff88';ctx.beginPath();ctx.arc(s.ox,s.oy,33,0,tau);ctx.stroke();}
  hud.textContent='♥ '+Math.max(0,Math.ceil(player.hp))+' · ★ '+stars+'/'+cost+' · 💎 '+abilities.points+' · '+name+' · Level '+level+'/5 · '+(horde?'Horde · '+Math.floor(elapsed)+' s':bossSpawned?'Boss':Math.max(0,Math.ceil(60-elapsed))+' s');
  if(chestNotice>0){label({x:width/2,y:height*.26},'💎 +1 Skillpunkt','#fff0a0',26);}
 }
 function frame(now){
  if(state==='closed')return;
  const dt=Math.min(.04,Math.max(0,(now-last)/1000));last=now;
  const pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean);
  if(pad){const start=!!pad.buttons[9]?.pressed;if(start&&!gamepadPause){if(state==='play')pause();else if(state==='pause')resume();else if(state==='abilities'){state='pause';pause();}}gamepadPause=start;
   const dir=pad.buttons[12]?.pressed?-1:pad.buttons[13]?.pressed?1:0,ok=pad.buttons[0]?.pressed;
   if(!panel.hidden&&!menuPad){if(dir)cycle(dir);else if(ok)panel.querySelector('button:focus')?.click();}menuPad=!!(dir||ok);
  }
  if(state==='play'){update(dt,pad);draw();}
  if(state!=='closed')raf=requestAnimationFrame(frame);
 }
 menu('🛏️ Ronaldo träumt …',[]);
 sheet.onload=()=>{if(state!=='sleep')return;const sleeper=document.createElement('div');sleeper.className='dream-sleeper';const portrait=document.createElement('canvas');portrait.width=80;portrait.height=80;portrait.getContext('2d').drawImage(sheet,0,0,80,80,0,0,80,80);sleeper.append(portrait);panel.prepend(sleeper);const hint=document.createElement('p');hint.textContent='Zum Laufen ziehen · Ronaldo schießt automatisch';panel.append(hint);
  setTimeout(()=>{if(state==='sleep'){resume();raf=requestAnimationFrame(frame);}},3000);};
 sheet.onerror=()=>{if(state==='sleep'){state='end';menu('Traumfiguren konnten nicht geladen werden.',[['Zurück ins Wohnzimmer',close]]);}};
 sheet.src=dreamAsset('../assets/sprites/dream/players.webp');
 return close;
}
