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
export function openPitchDream(){
  const modal=document.createElement('dialog');
  modal.className='pitch-dream';
  document.body.append(modal);
  let level=1,timer,route,stars,pieces,trail,entry,rotation,runner,chaser,collected,finished;
  modal.onclose=()=>{clearInterval(timer);modal.remove();};
  function begin(){
    clearInterval(timer);
    route=courses[level-1];
    stars=new Set(Array.from({length:level},(_,i)=>route[Math.floor((i+1)*(route.length-1)/(level+1))]));
    pieces=route.map((cell,i)=>{
      const from=i?deltas.indexOf(route[i-1]-cell):3;
      const to=i+1<route.length?deltas.indexOf(route[i+1]-cell):1;
      return (from+2)%4===to?2:1;
    });
    trail=[];entry=3;rotation=0;runner=-1;chaser=-4;collected=new Set();finished=false;
    modal.innerHTML='<h2>Flucht durchs Traumstadion</h2><p class="score"></p><div class="pitch-grid"></div><p class="hint"></p><button class="rotate">↻ Drehen</button> <button class="advance" hidden></button> <button class="exit">Aufwachen</button>';
    const grid=modal.querySelector('.pitch-grid');
    for(let i=0;i<36;i++){
      const cell=document.createElement('button');cell.setAttribute('aria-label','Feld '+(i+1));
      cell.onclick=()=>place(i);grid.append(cell);
    }
    modal.querySelector('.exit').onclick=()=>modal.close();
    modal.querySelector('.rotate').onclick=()=>{rotation=(rotation+1)%4;render();};
    render();
  }
  function nextCell(){return trail.length?neighbor(trail.at(-1).cell,trail.at(-1).out):route[0];}
  function render(){
    const next=nextCell(),shape=pieces[trail.length];
    const ports=[[50,0],[100,50],[50,100],[0,50]];
    [...modal.querySelector('.pitch-grid').children].forEach((el,cell)=>{
      const tile=trail.find(t=>t.cell===cell);
      const preview=!tile && cell===next && shape;
      el.classList.toggle('next',!!preview);
      const a=tile?.entry??rotation,b=tile?.out??(rotation+shape)%4;
      el.innerHTML=tile||preview?'<svg viewBox="0 0 100 100"><path d="M'+ports[a]+' Q50,50 '+ports[b]+'" fill="none" stroke="'+(preview?'#91ffd7':'#fffbe6')+'" stroke-width="8"/></svg>':'';
      const symbol=cell===route.at(-1)?'🥅':stars.has(cell)&&!collected.has(cell)?'⭐':'';
      if(symbol)el.innerHTML+='<b>'+symbol+'</b>';
      const who=cell===trail[chaser]?.cell?'messi':cell===(trail[runner]?.cell??route[0])?'ronaldo':'';
      if(who)el.innerHTML+='<span class="pitch-player '+who+'" style="background-image:url(./assets/sprites/'+who+'/idle_front.png)">'+(who==='ronaldo'?'<small>⚽</small>':'')+'</span>';
    });
    modal.querySelector('.score').textContent='Level '+level+' / 7 · Sterne '+collected.size+' / '+level;
    modal.querySelector('.hint').textContent=trail.length<3?'Lege drei Stücke für deinen Vorsprung. Tippe zum Legen auf das markierte Feld.':'Verbinde die Sterne mit dem Tor am rechten Rand!';
  }
  function end(won,message){
    finished=true;clearInterval(timer);modal.querySelector('.rotate').hidden=true;
    modal.querySelector('.hint').textContent=message;
    const button=modal.querySelector('.advance');button.hidden=false;
    button.textContent=won?(level===7?'Traum beenden':'Nächstes Level'):'Erneut versuchen';
    button.onclick=()=>{if(won && level===7)return modal.close();if(won)level++;begin();};
  }
  function step(){
    if(document.hidden)return;
    if(runner+1<trail.length){runner++;if(stars.has(trail[runner].cell))collected.add(trail[runner].cell);}
    chaser++;render();
    const tile=trail[runner];
    if(tile.cell===route.at(-1) && tile.out===1 && collected.size===level){modal.querySelector('.pitch-player.ronaldo')?.classList.add('shot');return end(true,'⚽ Tooor!'+(level===7?' Ronaldo wacht zu Hause auf.':''));}
    if(chaser>=runner)end(false,'Messi hat Ronaldo eingeholt!');
  }
  function place(cell){
    if(finished||cell!==nextCell()||trail.some(t=>t.cell===cell))return;
    const shape=pieces[trail.length],other=(rotation+shape)%4;
    if(rotation!==entry && other!==entry){modal.querySelector('.hint').textContent='Drehe das Stück, bis es an den Weg anschließt.';return;}
    const out=rotation===entry?other:rotation;
    trail.push({cell,entry,out});entry=(out+2)%4;rotation=0;render();
    const next=nextCell();
    if(cell===route.at(-1)&&out===1){
      if(![...stars].every(s=>trail.some(t=>t.cell===s)))return end(false,'Auf diesem Weg fehlen noch Sterne.');
    }else if(next<0||next>=36||trail.some(t=>t.cell===next)||trail.length===pieces.length)return end(false,'Der Weg endet hier.');
    if(trail.length===3)timer=setInterval(step,Math.max(1450,2700-level*150));
  }
  begin();modal.showModal();
}
