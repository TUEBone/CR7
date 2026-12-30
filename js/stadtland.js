import {CATEGORIES, EXAMPLES} from './stadtland-data.js';

// Local, offline word game. The same category/reveal/award flow as the
// standalone game, without the online modes or animal avatars.
const PREF_KEY = 'cr7-stadtland-categories-v1';
const DEFAULT_LETTERS = 'ABDEFGHKLMNPRSTWZ'.split('');
const EASY_EXCLUDED = ['Fluss','Land','Insekt','Musikinstrument','Film oder Serie','Superheld oder Heldin'];
const COLORS = ['#dceeff','#ffdfb4','#d8ebc9','#eadcf8','#fbd5d3','#ffe8a1','#c4e9e9','#d0daf2'];
const upper = word => word.trim().normalize('NFD').replace(/\p{Diacritic}/gu,'').charAt(0).toUpperCase();
const pick = (items, random) => items[Math.min(items.length-1, Math.floor(random()*items.length))];
const defaultSelection = () => CATEGORIES.filter(name => !EASY_EXCLUDED.includes(name));
const validName = name => typeof name === 'string' && name.trim().length > 0 && name.length <= 60;
const cleanWords = words => Array.isArray(words) ? [...new Set(words.filter(w=>validName(w)&&/^[A-Z]$/.test(upper(w))).map(w=>w.trim()))].slice(0,60) : [];
const allCategories = prefs => [...CATEGORIES,...prefs.custom];
const poolFor = prefs => allCategories(prefs).filter(name=>prefs.selected.includes(name));
const freshPrefs = () => ({custom:[],selected:defaultSelection(),examples:Object.create(null)});
function loadPrefs() {
  try {
    const saved = JSON.parse(localStorage.getItem(PREF_KEY));
    if(!saved || !Array.isArray(saved.custom) || !Array.isArray(saved.selected))return freshPrefs();
    const seen=new Set(CATEGORIES.map(n=>n.toLocaleLowerCase('de')));
    const custom=saved.custom.filter(validName).map(n=>n.trim()).filter(n=>{
      const key=n.toLocaleLowerCase('de');if(seen.has(key))return false;seen.add(key);return true;
    }).slice(0,100);
    const all=[...CATEGORIES,...custom], examples=Object.create(null);
    for(const n of all)if(Object.hasOwn(saved.examples||{},n))examples[n]=cleanWords(saved.examples[n]);
    return {custom,selected:all.filter(n=>saved.selected.includes(n)),examples};
  } catch{return freshPrefs();}
}
function savePrefs(prefs){try{localStorage.setItem(PREF_KEY,JSON.stringify(prefs));}catch{}}
export function wordsFor(category, custom={}) {
  const own=Object.hasOwn(custom,category)?cleanWords(custom[category]):[];
  return own.length?own:(Object.hasOwn(EXAMPLES,category)?EXAMPLES[category].split('|'):[]);
}
export function answerFor(category,letter,custom={}) {
  return wordsFor(category,custom).find(w=>upper(w)===letter);
}

/** Phase transitions are deliberately separate from rendering. */
export class WordMatch {
  constructor({mode='solo',names=['Du'],rounds=10,categories=CATEGORIES,examples={}},random=Math.random) {
    if(!['solo','call'].includes(mode)||!Number.isInteger(rounds)||rounds<1||!categories.length)throw Error('Ungültige Spieleinstellungen');
    if(mode==='call'&&(names.length<2||names.length>8))throw Error('2 bis 8 Personen erforderlich');
    this.mode=mode;this.players=(mode==='solo'?['Du']:names).map((name,id)=>({id,name,cards:[]}));
    this.rounds=rounds;this.categories=[...new Set(categories)];this.examples=examples;
    this.random=random;this.used=[];this.round=0;this.phase='ready';this.card=null;
    this.next();
  }
  letters(category) {
    const possible=[...new Set(wordsFor(category,this.examples).map(upper).filter(l=>/^[A-Z]$/.test(l)))];
    return possible.length?possible:DEFAULT_LETTERS;
  }
  next() {
    if(!['ready','result'].includes(this.phase))return false;
    if(this.round===this.rounds){this.phase='finished';return true;}
    let choices=this.categories.filter(n=>!this.used.includes(n));
    if(!choices.length){this.used=[];choices=this.categories;}
    const category=pick(choices,this.random);
    this.used.push(category);
    this.card={category,letter:pick(this.letters(category),this.random)};
    this.usedLetters=[this.card.letter];this.round++;this.winner=null;this.showExample=false;this.phase='category';
    return true;
  }
  reveal() {if(this.phase!=='category')return false;this.phase='letter';return true;}
  reroll() {
    if(this.mode!=='solo'||this.phase!=='letter')return false;
    const known=this.letters(this.card.category);
    const all=known.length>1?known:[...new Set([...known,...DEFAULT_LETTERS])];
    let unused=all.filter(l=>!this.usedLetters.includes(l));
    if(!unused.length){unused=all.filter(l=>l!==this.card.letter);this.usedLetters=[];}
    if(!unused.length)return false;
    this.card={...this.card,letter:pick(unused,this.random)};
    this.usedLetters.push(this.card.letter);return true;
  }
  award(id=null,showExample=false) {
    if(this.phase!=='letter')return false;
    const player=this.players.find(p=>p.id===id);
    if(id!==null&&!player)return false;
    if(player)player.cards.push({...this.card});
    this.winner=player?.id??null;this.showExample=showExample&&!player;
    this.phase='result';return true;
  }
  finish(){this.phase='finished';}
}

const html = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button = (label,action,style='')=>`<button type="button" class="${style}" data-sl-action="${action}">${label}</button>`;
const countLabel = n => `${n} ${n===1?'Karte':'Karten'}`;

export function openStadtLand(opener) {
  const existing=document.querySelector('#stadtland-game');
  if(existing?.open)return;
  const dialog=document.createElement('dialog');
  dialog.id='stadtland-game';dialog.setAttribute('aria-labelledby','stadtland-title');
  dialog.innerHTML='<div class="sl-shell"><div class="sl-header"><h2 id="stadtland-title">Stadt, Land, Fluss</h2><button type="button" data-sl-action="close" class="sl-close">Schließen</button></div><div class="sl-body"></div></div>';
  (document.querySelector('#app')||document.body).append(dialog);
  const body=dialog.querySelector('.sl-body');
  let prefs=loadPrefs(), screen='menu', previous='menu', match=null, names=['',''], rounds=10, query='', edit=null, notice='';
  const active=()=>match&&match.phase!=='finished'&&screen==='play';
  function close(){if(!active()||confirm('Laufende Runde und gesammelte Karten verwerfen?'))dialog.close();}
  function show(view,focus=true){screen=view;render();if(focus)(body.querySelector('.sl-round-actions .sl-primary, .sl-player-head[data-sl-award], .sl-finish .sl-primary')||body.querySelector('button:not(:disabled),input'))?.focus({preventScroll:true});dialog.scrollTop=0;}
  function start(mode){
    const categories=poolFor(prefs);
    if(!categories.length){notice='Bitte wähle mindestens eine Kategorie.';previous=screen;query='';show('categories');return;}
    const playerNames=names.map((n,i)=>n.trim()||`Spieler ${i+1}`);
    if(mode==='call'&&new Set(playerNames.map(n=>n.toLocaleLowerCase('de'))).size!==names.length){notice='Bitte unterschiedliche Spielernamen verwenden.';render();return;}
    match=new WordMatch({mode,names:playerNames,rounds:mode==='solo'?10:rounds,categories,examples:prefs.examples});
    notice='';show('play');
  }
  function playerBoard(){
    return `<div class="sl-players">${match.players.map(p=>{
      const assign=match.mode==='call'&&match.phase==='letter';
      const cards=p.cards.map(c=>`<span class="sl-won" title="${html(c.category+' · '+c.letter)}" aria-label="${html(c.category+' · '+c.letter)}"><b>${html(c.letter)}</b><small>${html(c.category)}</small></span>`).join('');
      return `<article class="sl-player ${match.phase==='result'&&match.winner===p.id?'sl-winning':''}" style="--team:${COLORS[p.id]}">
        ${assign?`<button class="sl-player-head" data-sl-award="${p.id}" type="button"><span class="sl-player-number">${p.id+1}</span><span class="sl-player-name">${html(p.name)}<small>Karte geben</small></span><strong>${countLabel(p.cards.length)}</strong></button>`:`<div class="sl-player-head"><span class="sl-player-number">${p.id+1}</span><span class="sl-player-name">${html(p.name)}</span><strong>${countLabel(p.cards.length)}</strong></div>`}
        ${cards?`<div class="sl-stack" aria-label="Gesammelte Karten">${cards}</div>`:''}</article>`;
    }).join('')}</div>`;
  }
  function play(){
    if(match.phase==='finished'){
      const sorted=[...match.players].sort((a,b)=>b.cards.length-a.cards.length), winners=sorted.filter(p=>p.cards.length===sorted[0].cards.length);
      const headline=match.mode==='solo'?`Du hast ${countLabel(sorted[0].cards.length)} gesammelt!`:`${winners.map(p=>html(p.name)).join(' & ')} ${winners.length>1?'gewinnen':'gewinnt'}!`;
      return `<section class="sl-finish"><h3>Abpfiff!</h3><p class="sl-finish-title">${headline}</p>${sorted.map(p=>`<div class="sl-rank"><span>${html(p.name)}</span><strong>${countLabel(p.cards.length)}</strong></div>`).join('')}${button('Noch einmal','again','sl-primary')}${button('Spielauswahl','menu')}</section>`;
    }
    const category=match.phase==='category',result=match.phase==='result',solo=match.mode==='solo';
    const letter=category?'?':html(match.card.letter);
    const example=answerFor(match.card.category,match.card.letter,match.examples);
    let action='';
    if(category)action=button('OK – Buchstabe zeigen','reveal','sl-primary');
    else if(result){
      const winner=match.players.find(p=>p.id===match.winner);
      const message=winner?(solo?'Du hast eine Karte gesammelt!':`${html(winner.name)} bekommt die Karte!`):match.showExample?(example?`<small>Eine mögliche Antwort</small><strong>${html(example)}</strong><small>Keine Karte vergeben</small>`:'Keine Beispielantwort hinterlegt · keine Karte vergeben'):'Keine Karte vergeben';
      action=`<div class="sl-result" role="status">${message}</div>`+button(match.round===match.rounds?'Ergebnis anzeigen':'Nächste Karte','next','sl-primary');
    }else if(solo)action=button('Gewusst! Karte nehmen','known','sl-primary')+button('Lösung anzeigen','solution');
    else action='<p class="sl-prompt">Wer hat richtig reingerufen? Tippe auf den Gewinner.</p>';
    return `<div class="sl-game-meta"><span>${solo?'Einzelspieler':'Reinrufen'} · Runde ${match.round} / ${match.rounds}</span>${button('Beenden','finish','sl-quiet')}</div>
      <div class="sl-progress" role="progressbar" aria-label="Rundenfortschritt" aria-valuenow="${match.round}" aria-valuemin="0" aria-valuemax="${match.rounds}"><span style="width:${100*match.round/match.rounds}%"></span></div>
      <section class="sl-card"><span class="sl-category-label">Kategorie</span><h3>${html(match.card.category)}</h3>
      ${solo&&!category&&!result?`<button type="button" class="sl-letter sl-letter-button" data-sl-action="reroll" aria-label="Neuer Buchstabe, aktuell ${letter}"><b>${letter}</b><small>↻ Neuer Buchstabe</small></button>`:`<div class="sl-letter"><b>${letter}</b></div>`}
      <div class="sl-round-actions">${action}</div></section>
      ${playerBoard()}${!category&&!result&&!solo?button('Niemand – Karte überspringen','skip','sl-skip'):''}`;
  }
  function categories(){
    const all=allCategories(prefs),list=all.filter(n=>n.toLocaleLowerCase('de').includes(query.toLocaleLowerCase('de')));
    return `<div class="sl-subhead"><h3>Kategorien</h3><strong>${poolFor(prefs).length} ausgewählt</strong></div>
      <div class="sl-presets">${button('Alle','all')}${button('Einfach','easy')}${button('Nur eigene','custom-only')}${button('Keine','none')}</div>
      <input type="search" data-sl-search placeholder="Kategorie suchen …" aria-label="Kategorie suchen" value="${html(query)}">
      <div class="sl-category-list">${list.map(n=>`<div class="sl-cat-row"><label><input type="checkbox" data-sl-category="${html(n)}" ${prefs.selected.includes(n)?'checked':''}> <span>${html(n)}</span></label>${prefs.custom.includes(n)?`<button type="button" data-sl-edit="${html(n)}" aria-label="Beispiele für ${html(n)} bearbeiten">Beispiele</button><button type="button" data-sl-remove="${html(n)}" aria-label="${html(n)} entfernen">×</button>`:''}</div>`).join('')||'<p>Keine passende Kategorie.</p>'}</div>
      <form class="sl-add" data-sl-add><label>Eigene Kategorie<input name="category" maxlength="60" placeholder="z. B. Lieblingsspieler" required></label><button type="submit">Hinzufügen</button></form>
      ${edit!==null?`<form data-sl-examples class="sl-add"><label>Beispiele für ${html(edit)} (durch Komma trennen)<textarea name="words" rows="3" maxlength="3600">${html(wordsFor(edit,prefs.examples).join(', '))}</textarea></label><button type="submit">Speichern</button></form>`:''}
      ${notice?`<p class="sl-notice" role="status">${html(notice)}</p>`:''}${button('Auswahl übernehmen','categories-done','sl-primary')}`;
  }
  function render(){
    dialog.dataset.screen=screen;
    if(screen==='menu')body.innerHTML=`<div class="sl-menu"><div class="sl-menu-pitch" aria-hidden="true"><div class="sl-kickoff">S<span>L</span>F</div></div>
      ${button('Einzelspieler<small>Wörter finden und Karten sammeln</small>','solo','sl-mode')}
      ${button('Reinrufen<small>2–8 Personen an einem Gerät</small>','setup','sl-mode')}
      ${button(`Kategorien auswählen · ${poolFor(prefs).length}`,'categories')}</div>`;
    else if(screen==='setup')body.innerHTML=`<section class="sl-setup"><h3>Wer spielt mit?</h3>
      <div class="sl-names">${names.map((name,i)=>`<div class="sl-name"><span class="sl-player-number" style="background:${COLORS[i]}">${i+1}</span><input data-sl-name="${i}" value="${html(name)}" maxlength="20" placeholder="Spieler ${i+1}" aria-label="Name Spieler ${i+1}">${names.length>2?`<button type="button" data-sl-delete-player="${i}" aria-label="Spieler ${i+1} entfernen">×</button>`:''}</div>`).join('')}</div>
      ${names.length<8?button('Spieler hinzufügen','add-player'):''}
      <label class="sl-rounds">Runden <select data-sl-rounds>${[5,10,15,20,30].map(n=>`<option value="${n}" ${n===rounds?'selected':''}>${n}</option>`).join('')}</select></label>
      ${button(`Kategorien auswählen · ${poolFor(prefs).length}`,'categories')}
      ${notice?`<p class="sl-notice" role="alert">${html(notice)}</p>`:''}
      ${button('Spiel starten','start','sl-primary')}${button('Zurück','menu')}</section>`;
    else if(screen==='categories')body.innerHTML=categories();
    else body.innerHTML=play();
  }
  function saveAndRender(){savePrefs(prefs);render();}
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const {slAction:act,slAward,slDeletePlayer,slEdit,slRemove}=b.dataset;
    if(slAward!==undefined){if(match.award(Number(slAward)))show('play');return;}
    if(slDeletePlayer!==undefined){names.splice(Number(slDeletePlayer),1);show('setup');return;}
    if(slEdit!==undefined){edit=slEdit;notice='';render();body.querySelector('[data-sl-examples] textarea')?.focus();return;}
    if(slRemove!==undefined){prefs.custom=prefs.custom.filter(n=>n!==slRemove);prefs.selected=prefs.selected.filter(n=>n!==slRemove);delete prefs.examples[slRemove];if(edit===slRemove)edit=null;saveAndRender();return;}
    switch(act){
      case 'close':close();break;
      case 'menu':notice='';match=null;show('menu');break;
      case 'setup':notice='';show('setup');break;
      case 'solo':start('solo');break;
      case 'start':start('call');break;
      case 'again':start(match.mode);break;
      case 'add-player':if(names.length<8){names.push('');render();body.querySelectorAll('[data-sl-name]')[names.length-1]?.focus();}break;
      case 'categories':previous=screen;query='';edit=null;notice='';show('categories');break;
      case 'categories-done':if(!poolFor(prefs).length){notice='Bitte mindestens eine Kategorie auswählen.';render();break;}notice='';show(previous);break;
      case 'all':prefs.selected=allCategories(prefs);saveAndRender();break;
      case 'easy':prefs.selected=[...defaultSelection(),...prefs.custom];saveAndRender();break;
      case 'custom-only':prefs.selected=[...prefs.custom];saveAndRender();break;
      case 'none':prefs.selected=[];saveAndRender();break;
      case 'reveal':if(match.reveal())show('play');break;
      case 'reroll':if(match.reroll()){render();const letter=body.querySelector('.sl-letter-button');letter?.focus({preventScroll:true});letter?.querySelector('b')?.animate?.([{transform:'rotateY(-85deg)',opacity:.25},{transform:'rotateY(0)',opacity:1}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:230});}break;
      case 'known':if(match.award(0))show('play');break;
      case 'solution':if(match.award(null,true))show('play');break;
      case 'skip':if(match.award())show('play');break;
      case 'next':if(match.next())show('play');break;
      case 'finish':if(confirm('Spiel jetzt beenden und Ergebnis anzeigen?')){match.finish();show('play');}break;
    }
  });
  dialog.addEventListener('input',e=>{
    const el=e.target;
    if(el.matches('[data-sl-name]'))names[Number(el.dataset.slName)]=el.value;
    if(el.matches('[data-sl-search]')){
      query=el.value;
      const selection=el.selectionStart;render();
      const search=body.querySelector('[data-sl-search]');search.focus();if(selection!==null)try{search.setSelectionRange(selection,selection);}catch{}
    }
  });
  dialog.addEventListener('change',e=>{
    const el=e.target;
    if(el.matches('[data-sl-rounds]'))rounds=Number(el.value);
    if(el.matches('[data-sl-category]')){
      const n=el.dataset.slCategory;
      prefs.selected=el.checked?[...new Set([...prefs.selected,n])]:prefs.selected.filter(x=>x!==n);
      savePrefs(prefs);body.querySelector('.sl-subhead strong').textContent=poolFor(prefs).length+' ausgewählt';
    }
  });
  dialog.addEventListener('submit',e=>{
    e.preventDefault();
    if(e.target.matches('[data-sl-add]')){
      const category=e.target.elements.category.value.trim();
      if(!validName(category)||allCategories(prefs).some(n=>n.toLocaleLowerCase('de')===category.toLocaleLowerCase('de'))||prefs.custom.length>=100){notice='Kategorie bereits vorhanden oder Limit erreicht.';render();return;}
      prefs.custom.push(category);prefs.selected.push(category);query='';edit=category;notice='';saveAndRender();
      body.querySelector('[data-sl-examples] textarea')?.focus();
    }
    if(e.target.matches('[data-sl-examples]')&&edit!==null){
      prefs.examples[edit]=cleanWords(e.target.elements.words.value.split(/[,;\n]/));edit=null;notice='';saveAndRender();
    }
  });
  // Directional navigation for TV remotes; inputs retain their normal editing keys.
  dialog.addEventListener('keydown',e=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)||e.target.closest('input:not([type=checkbox]),textarea,select'))return;
    const nodes=[...dialog.querySelectorAll('button:not(:disabled),input:not(:disabled),select,textarea')].filter(n=>n.getClientRects().length);
    const r=document.activeElement.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    const targets=nodes.filter(n=>n!==document.activeElement).map(n=>{
      const t=n.getBoundingClientRect(),dx=t.left+t.width/2-x,dy=t.top+t.height/2-y;
      const primary=e.key==='ArrowLeft'?-dx:e.key==='ArrowRight'?dx:e.key==='ArrowUp'?-dy:dy;
      const cross=['ArrowLeft','ArrowRight'].includes(e.key)?Math.abs(dy):Math.abs(dx);
      return {n,score:primary>4?primary+cross*2.7:Infinity};
    }).sort((a,b)=>a.score-b.score);
    if(Number.isFinite(targets[0]?.score)){e.preventDefault();e.stopPropagation();targets[0].n.focus();}
  });
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.addEventListener('close',()=>{dialog.remove();if(opener?.isConnected)opener.focus();},{once:true});
  render();dialog.showModal();body.querySelector('.sl-mode')?.focus();
}

// Keep the integration small and use the same observer as the wardrobe and dreams.
export function mountStadtLandMenu() {
  const memory=document.querySelector('#home-root[data-scene="minigames"] [data-ha="memory"]');
  if(!memory||memory.parentElement.querySelector('[data-stadtland]'))return;
  const entry=document.createElement('button');entry.type='button';entry.className='primary';entry.dataset.stadtland='';
  entry.textContent='Stadt, Land, Fluss';entry.onclick=e=>{e.stopPropagation();openStadtLand(entry);};
  memory.after(entry);
}
