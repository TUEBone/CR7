
;(() => {
  const style = document.createElement('style');
  style.textContent = `
    #app {width:100vw;max-width:none!important;height:100vh;padding:0 2vw}
    header {height:48px} footer,#fullscreen {display:none}
    #stage {height:calc(100vh - 50px)!important;width:100%!important;max-height:none!important;max-width:none!important;aspect-ratio:auto;border-radius:0}
    #game {object-fit:contain}
    #overlay.menu .hero-title {position:static}
    .memory-board {max-width:min(90vw,95vh)}
    #overlay:not(.modal):not(.menu):has(.target-ball) {width:calc((100vh - 50px)*2/3);max-width:100%;margin:auto}
    :focus {outline:4px solid #ffdc61!important;outline-offset:-4px;box-shadow:inset 0 0 0 6px #151b21!important}
    #care-stage:focus:after {content:'OK · Pflegen';background:#172a38;color:white;position:absolute;bottom:2%;left:3%;padding:5px}
  `;
  document.head.append(style);
  const scope = () => document.querySelector('dialog[open]') || document;
  function choices(){
    const care=document.getElementById('care-stage');
    if(care)care.tabIndex=0;
    return Array.from(scope().querySelectorAll('button,a[href],select,textarea,input,summary,[tabindex="0"]'))
      .filter(el=>!el.disabled && el.getClientRects().length && getComputedStyle(el).visibility!=='hidden');
  }
  function focus(el){ if(el){el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',inline:'nearest'});} }
  function initial(list){return list.find(el=>el.matches('[data-target]')) || list.find(el=>el.closest('#overlay,dialog')) || list[0];}
  function navigate(key,list,current){
    if(!current){focus(initial(list));return;}
    const horizontal=key==='Left'||key==='Right',sign=['Right','Down'].includes(key)?1:-1;
    const rect=current.getBoundingClientRect();
    let best=null,score=Infinity;
    for(const el of list){
      if(el===current)continue;
      const r=el.getBoundingClientRect();
      const dx=(r.left+r.right-rect.left-rect.right)/2,dy=(r.top+r.bottom-rect.top-rect.bottom)/2;
      const ahead=(horizontal?dx:dy)*sign,across=Math.abs(horizontal?dy:dx);
      if(ahead<2)continue;
      const cost=ahead+across*4;
      if(cost<score){score=cost;best=el;}
    }
    if(!best){const index=list.indexOf(current);best=list[(index+sign+list.length)%list.length];}
    focus(best);
  }
  function back(){
    const dialog=document.querySelector('dialog[open]');
    if(dialog){const close=dialog.querySelector('[data-close], [data-close-fullscreen],button:last-of-type');if(close)close.click();else dialog.close();return true;}
    if(view==='menu')return false;
    if(view==='save')closeSave();
    else if(view==='play'||view==='pause')pause();
    else if(view==='statistics')menu();
    else if(view==='intro' && document.querySelector('[data-duel]'))intro('free');
    else if(view==='home' && homeController.scene!=='room'){
      const h=homeController;
      if(h.scene==='memory' && h.root.querySelector('.memory-board'))h.root.querySelector('[data-memory-settings]').click();
      else h.change(({memory:'minigames',beds:'garden',cleanup:'garden'})[h.scene]||'room');
    }else menu();
    return true;
  }
  window.cr7TV=(key,down,player,held)=>{
    if(!down){keys.delete('Arrow'+key);return true;}
    if(key==='Back')return back();
    if(view==='play' && !paused && !ended && !finish && !document.querySelector('dialog[open]')){
      if(model.players && player && player!==(model.shooter==='messi'?2:1))return true;
      if(held)return true;
      if(key==='Right'||key==='Left'){keys.add('Arrow'+key);repeat=.14;move(key==='Right'?1:-1);}
      if(key==='OK'){keys.clear();action();}
      if(mode==='headers' && ['Up','Down'].includes(key))document.querySelector('[data-power="'+(key==='Up'?'slow':'clear')+'"]')?.click();
      return true;
    }
    const list=choices();
    let current=list.includes(document.activeElement)?document.activeElement:null;
    if(key!=='OK'){
      if(held && (key==='Down'||key==='Up') && list.length){
        const step=key==='Down'?1:-1;
        focus(list[(list.indexOf(current)+step+list.length)%list.length]);
      }else navigate(key,list,current);
      return true;
    }
    if(held)return true;
    current=current || initial(list);
    if(!current)return true;
    if(current.tagName==='SELECT'){
      current.selectedIndex=(current.selectedIndex+1)%current.options.length;
      current.dispatchEvent(new Event('change',{bubbles:true}));
    }else if(current.id==='care-stage'){
      const c=homeController.care,z=c.zones.find(zone=>!c.visited.has(zone.id));
      if(z){c.stroke({x:z.x-2,y:z.y},z,.1);homeController.updateCare();}
    }else{
      const match=homeController?.memoryTable?.match;
      if(current.matches('[data-card]') && match && !match.computer && player && player!==match.turn+1)return true;
      current.click();
    }
    return true;
  };
  let queued=false;
  function restore(){
    queued=false;
    if(view==='play'&&!finish)return;
    const list=choices();
    if(!list.includes(document.activeElement))focus(initial(list));
  }
  new MutationObserver(records=>{
    if(!queued && records.some(rec=>[...rec.addedNodes,...rec.removedNodes].some(n=>n.nodeType===1))){
      queued=true;requestAnimationFrame(restore);
    }
  }).observe(document.body,{childList:true,subtree:true});
  restore();
})();
