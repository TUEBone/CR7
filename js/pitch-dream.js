// Directions clockwise from north. Each template enters from the west and exits east.
const courses = [
  [12,13,14,8,9,10,16,17],
  [24,25,19,13,14,15,21,22,23],
  [6,7,13,19,20,21,15,9,10,11],
  [18,19,13,7,8,14,20,26,27,28,22,16,17],
  [0,1,7,13,14,8,9,15,21,27,28,22,23],
  [30,31,25,19,13,14,20,26,27,21,15,9,10,16,22,23],
  [12,13,7,8,14,20,19,25,31,32,33,27,21,15,9,10,16,22,23]
];
const deltas = [-6,1,6,-1];
function neighbor(cell,dir){
  if(dir===1 && cell%6===5 || dir===3 && cell%6===0)return -1;
  return cell+deltas[dir];
}
const vectors=[[0,-1],[1,0],[0,1],[-1,0]];
function track(a,b) {
  if(a===4)return '<svg viewBox="0 0 100 100" aria-label="Kreuzung"><path d="M0 50H100M50 0V100" stroke="#fff4cc" stroke-width="8"/></svg>';
  const edge=d=>vectors[d].map(v=>50+50*v).join(',');
  return '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M'+edge(a)+' Q50,50 '+edge(b)+'" fill="none" stroke="#fff4cc" stroke-width="8"/></svg>';
}
const goldenGoal='<svg class="gold-net" viewBox="0 0 100 100" aria-label="Goldenes Tor"><defs><pattern id="pitchNet" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 0L9 9M9 0L0 9" stroke="#ffe7a4" stroke-width="1"/></pattern></defs><path d="M18 77V30L72 15L88 26V67L33 86Z" fill="#613713"/><path d="M18 77V30L72 15L88 26V67L33 86Z" fill="url(#pitchNet)" stroke="#d99c36" stroke-width="4"/><path d="M18 78V30L72 15V62" fill="none" stroke="#ffe486" stroke-width="7"/><path d="M16 77V28L72 13" fill="none" stroke="#fff5c3" stroke-width="2"/></svg>';
export function openPitchDream(){
  const modal=document.createElement('dialog');
  modal.className='pitch-dream';
  document.body.append(modal);
  let frame,level=1;
  modal.onclose=()=>{cancelAnimationFrame(frame);modal.remove();};
  function begin(){
    const route=courses[level-1],start=route[0],goal=route.at(-1);
    const stars=new Set(Array.from({length:level},(_,i)=>route[Math.floor((i+1)*(route.length-1)/(level+1))]));
    const board=new Map(),trail=[],collected=new Set();
    const drawPiece=()=>Math.random()<.18?4:(Math.random()<.5?1:2);
    const queue=Array.from({length:3},drawPiece);
    const laid=[];
    let selected=start,inlet=3,rotation=3,running=false,done=false,runner=0,messi=-3,last=0;
    modal.innerHTML='<h2>Flucht durchs Traumstadion</h2><p class="score"></p><div class="pitch-grid"></div><div class="pitch-queue"></div><p class="hint">Drehen, verwerfen oder am markierten Feld anlegen. Ronaldo startet nach drei Teilen.</p><button class="rotate">↻ Drehen</button> <button class="place">Anlegen</button> <button class="skip">Verwerfen</button> <button class="undo" hidden>Letztes Teil ersetzen</button> <button class="advance" hidden></button> <button class="exit">Aufwachen</button>';
    const get=s=>modal.querySelector(s),grid=get('.pitch-grid'),cells=[];
    const actors=['ronaldo','messi'].map(name=>{
      const actor=document.createElement('span');actor.className='pitch-runner '+name;
      if(name==='ronaldo')actor.innerHTML='<small>⚽</small>';
      grid.append(actor);return actor;
    });
    function paint(){
      cells.forEach((cell,i)=>{
        const tile=board.get(i);
        cell.classList.toggle('next',selected===i);
        cell.innerHTML=(tile?track(...tile):'')+(i===goal?goldenGoal:'')+(stars.has(i)&&!collected.has(i)?'<b>⭐</b>':'')+(i===start&&!tile?'<b>➜</b>':'');
      });
      get('.score').textContent='Level '+level+' / 7 · Sterne '+collected.size+' / '+level;
      get('.pitch-queue').innerHTML=queue.map((shape,i)=>'<span>'+(i?'Danach':'Jetzt')+track(shape===4?4:i?0:rotation,((i?0:rotation)+shape)%4)+'</span>').join('');
    }
    function consume(){queue.shift();queue.push(drawPiece());rotation=inlet;paint();}
    for(let i=0;i<36;i++){
      const cell=document.createElement('div');cell.setAttribute('aria-label','Feld '+(i+1));
      cell.tabIndex=-1;grid.append(cell);cells.push(cell);
    }
    get('.rotate').onclick=()=>{rotation=(rotation+1)%4;paint();};
    get('.skip').onclick=consume;
    get('.undo').onclick=()=>{
      const lastTile=laid.pop();
      if(!lastTile)return;
      board.delete(lastTile.cell);
      selected=lastTile.cell;inlet=lastTile.entry;rotation=inlet;
      const index=trail.findIndex(segment=>segment.cell===selected);
      if(index>=0){
        trail.splice(index);
        runner=Math.min(runner,index);
      }
      get('.undo').hidden=!laid.length;
      get('.hint').textContent='Lege ein neues Stück an der markierten Stelle.';
      paint();
    };
    get('.place').onclick=()=>{
      if(selected<0)return;
      const shape=queue[0],tile=shape===4?[4]:[rotation,(rotation+shape)%4];
      if(shape!==4&&!tile.includes(inlet)){get('.hint').textContent='Drehe das Stück bis zum Anschluss.';return;}
      let cell=selected,entry=inlet,out=shape===4?(entry+2)%4:tile.find(d=>d!==entry);
      const seen=new Set();
      const exit=()=>cell===goal;
      while(!exit()){
        cell=neighbor(cell,out);entry=(out+2)%4;
        if(exit())break;
        if(cell<0||cell>=36||cell===selected||seen.has(cell)||board.has(cell)&&board.get(cell)[0]!==4){
          get('.hint').textContent='Hier geht es nicht weiter. Drehe oder verwirf das Stück.';return;
        }
        if(!board.has(cell))break;
        seen.add(cell);out=(entry+2)%4;
      }
      if(exit()&&[...stars].some(s=>s!==selected&&!board.has(s))){get('.hint').textContent='Verbinde zuerst alle Sterne.';return;}
      laid.push({cell:selected,entry:inlet});
      board.set(selected,tile);get('.undo').hidden=false;selected=exit()?-1:cell;inlet=entry;consume();
      if(board.size>=3){running=true;get('.hint').textContent='Kreuzungen führen geradeaus und lassen sich quer nochmals passieren.';}
    };
    get('.exit').onclick=()=>modal.close();
    function finish(won){
      done=true;
      for(const s of ['.rotate','.skip','.place','.undo'])get(s).hidden=true;
      get('.hint').textContent=won?'⚽ Tooor!':'Messi hat Ronaldo eingeholt!';
      const button=get('.advance');button.hidden=false;
      button.textContent=won?(level===7?'Aufwachen':'Nächstes Level'):'Erneut versuchen';
      button.onclick=()=>{if(won&&level===7)return modal.close();if(won)level++;begin();};
    }
    function extend(){
      const prev=trail.at(-1),cell=prev?neighbor(prev.cell,prev.out):start;
      const entry=prev?(prev.out+2)%4:3,tile=board.get(cell);
      if(cell===goal){trail.push({cell,entry,out:(entry+2)%4});return true;}
      if(!tile || tile[0]!==4&&!tile.includes(entry))return false;
      trail.push({cell,entry,out:tile[0]===4?(entry+2)%4:tile.find(d=>d!==entry)});return true;
    }
    function pose(actor,distance){
      const segment=trail[Math.min(Math.floor(Math.max(distance,0)),trail.length-1)];
      let x=start%6+Math.min(0,distance),y=Math.floor(start/6)+.5,dir=1;
      if(distance>=0 && segment){
        const t=Math.min(1,distance-trail.indexOf(segment)),u=1-t;
        const a=vectors[segment.entry],b=vectors[segment.out];
        x=segment.cell%6+.5+(u*u*a[0]+t*t*b[0])/2;
        y=Math.floor(segment.cell/6)+.5+(u*u*a[1]+t*t*b[1])/2;
        dir=t<.5?(segment.entry+2)%4:segment.out;
      }
      const isMessi=actor===actors[1],name=isMessi?'messi':'ronaldo';
      const sheet=[isMessi?'stride_back.webp':'run_back.png',isMessi?'run_right_side.webp':'run_right_side.png',isMessi?'stride_front.webp':'run_front.png',isMessi?'run_right_side.webp':'run_left_side.png'][dir];
      const frames=isMessi?[8,4,8,4][dir]:8;
      if(actor.dataset.sheet!==sheet){actor.dataset.sheet=sheet;actor.style.backgroundImage='url(./assets/sprites/'+name+'/'+sheet+')';actor.style.backgroundSize=frames*100+'% 100%';}
      actor.style.backgroundPosition=(Math.floor(Math.abs(distance)*8)%frames)*100/(frames-1)+'% 0';
      actor.style.left=x*100/6+'%';actor.style.top=y*100/6+'%';
      actor.style.transform='translate(-50%,-78%) scaleX('+(isMessi&&dir===3?-1:1)+')';
      actor.hidden=distance<-.4;
    }
    function tick(now){
      const dt=last&&!document.hidden?Math.min(.08,(now-last)/1000):0;last=now;
      if(running){
        const speed=.45+level*.035;
        if(runner<trail.length||extend())runner=Math.min(trail.length,runner+dt*speed);
        const segment=trail[Math.max(0,Math.ceil(runner)-1)];
        if(segment && runner%1>=.5 && stars.has(segment.cell)&&!collected.has(segment.cell)){collected.add(segment.cell);paint();}
        messi+=dt*speed*.5;
        if(segment?.cell===goal && runner-(trail.length-1)>=.5 && collected.size===level)finish(true);
        else if(messi>=runner)finish(false);
      }
      pose(actors[0],runner);pose(actors[1],messi);
      if(!done)frame=requestAnimationFrame(tick);
    }
    paint();tick(performance.now());
  }
  begin();modal.showModal();
}
