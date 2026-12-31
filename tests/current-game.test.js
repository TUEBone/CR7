import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../js/game.js',import.meta.url),'utf8');
const core=source.slice(source.indexOf('const clamp ='),source.indexOf('const SPRITES ='));
const context=vm.createContext({console,structuredClone,btoa,atob});
vm.runInContext(core+'\nglobalThis.api={Headers,TargetWall,PetCare,PetWalk,freshState,exportCode,importCode,validateState,plantCrop,harvestCrop,buyFurniture,buyFood,resetPurchases,unlockKit,kitChoices,recordDetails,CROPS,FURNITURE,FOODS,recordRound,careerPoints};',context);
const a=context.api;
test('current runtime: old save fields migrate without losing scores, coins or clothing',()=>{const s=a.freshState();a.recordRound(s,'headers',500);delete s.details;delete s.home.estate.planted;delete s.home.estate.harvested;delete s.home.estate.byCrop;delete s.home.estate.picture;delete s.home.estate.track;for(const c of a.CROPS.filter(c=>c.unlock))delete s.home.estate.produce[c.id];for(const f of a.FOODS.filter(f=>f.unlock))delete s.home.food[f.id];const v=a.validateState(s);assert.equal(v.stats.headers.best,500);assert.equal(v.home.coins,100);assert.equal(v.home.estate.planted,0);assert.equal(v.details.headers.redHits,0);assert.equal(v.home.estate.track,0);});
test('current runtime: slow motion lasts five seconds and recharges after thirty seconds',()=>{const h=new a.Headers(()=>.5);assert.equal(h.useSlow(),true);assert.equal(h.useSlow(),false);h.balls[0].y=-100000;for(let i=0;i<501;i++)h.update(.01);assert.equal(h.slowRemaining,0);assert.ok(h.slowCooldown>24);h.balls.forEach(b=>b.y=-100000);for(let i=0;i<2500;i++){h.balls.forEach(b=>b.y=-100000);h.update(.01);}assert.equal(h.slowCooldown,0);assert.equal(h.useSlow(),true);});
test('current runtime: clear has a cooldown; red headers burst and earn 200 points',()=>{const h=new a.Headers(()=>.5);h.bonuses=[{x:240,y:494,vx:0,vy:150,cooldown:0,bonus:true}];h.update(.01);assert.equal(h.bonusHits,1);assert.equal(h.score,200);assert.equal(h.bonuses.length,0);assert.equal(h.bursts.length,1);assert.equal(h.clearBalls(),true);assert.equal(h.balls.length,0);assert.equal(h.clearBalls(),false);h.update(.01);assert.ok(h.balls.every(b=>b.y<120));});
test('current runtime: five torwand attempts require matching one of two distinct 10x8 cells',()=>{const w=new a.TargetWall(()=>.4);for(let i=0;i<5;i++){assert.notDeepEqual(w.holes[0],w.holes[1]);const hole=w.holes[0];w.phaseTime=((hole.col+.5)/10)/.72;w.tap();const value=(hole.row+.5)/8;w.phaseTime=value/.72;if(w.phaseTime<.18)w.phaseTime=(2-value)/.72;w.tap();assert.equal(w.result.goal,true);assert.equal(w.result.col,hole.col);assert.equal(w.result.row,hole.row);w.update(2.4);if(i<4)w.tap();}assert.equal(w.shots,5);assert.equal(w.goals,5);assert.equal(w.score,500);assert.equal(w.tap(),false);const s=a.freshState();a.recordDetails(s,'free',w);a.recordRound(s,'free',w.score);assert.equal(s.details.free.wallRounds,1);assert.equal(s.stats.free.played,1);});
test('current runtime: planting locks, harvest counts and food locks persist',()=>{const s=a.freshState(),h=s.home;assert.throws(()=>a.plantCrop(h,0,'lettuce',0));for(let i=0;i<10;i++){a.plantCrop(h,0,'carrot',0);a.harvestCrop(h,0,1000000);}assert.equal(h.estate.planted,10);a.plantCrop(h,0,'lettuce',0);assert.equal(h.estate.byCrop.carrot,10);assert.equal(h.estate.harvested,10);a.buyFood(h,'salmon');assert.equal(h.food.salmon,1);assert.throws(()=>a.buyFood(h,'premium'));assert.throws(()=>a.plantCrop(h,1,'aubergine',0));assert.ok(a.CROPS.length>=20);assert.equal(a.FURNITURE.filter(f=>f.slot==='sofa').length,25);assert.equal(a.FURNITURE.filter(f=>f.slot==='wardrobe').length,25);});
test('current runtime: refunds are exact and repeat-safe without changing career or earned totals',()=>{const s=a.freshState(),h=s.home;h.earned=1000;h.coins=1100;const original=h.coins;a.buyFurniture(h,'sofa-1');a.buyFurniture(h,'wardrobe-1-v2');const spent=original-h.coins;assert.equal(a.resetPurchases(s,'furniture'),spent);assert.equal(h.coins,original);assert.equal(a.resetPurchases(s,'furniture'),0);s.wardrobe.totalPoints=30000;a.unlockKit(s.wardrobe,'ronaldo','gold');assert.equal(a.kitChoices(s.wardrobe),2);assert.equal(a.resetPurchases(s,'kits'),1);assert.equal(a.kitChoices(s.wardrobe),3);assert.equal(s.wardrobe.totalPoints,30000);assert.equal(h.earned,1000);assert.equal(a.careerPoints(s),0);assert.equal(JSON.stringify(a.importCode(a.exportCode(s))),JSON.stringify(s));});
test('current runtime: 100 percent rinsing needs no minimum timer',()=>{const c=new a.PetCare('dog');c.stage='rinse';for(const z of c.zones)c.visited.add(z.id);assert.equal(c.rinseSeconds,0);assert.equal(c.ready,true);assert.equal(c.next(),true);assert.equal(c.stage,'brush');});
test('current runtime: malformed new detail fields cannot overwrite a save',()=>{const s=a.freshState();s.details.headers.redHits=-1;assert.throws(()=>a.exportCode(s));s.details.headers.redHits=0;s.home.estate.track=10;assert.throws(()=>a.exportCode(s));});
test('football mesh has exactly twelve pentagons and twenty hexagons',()=>{const start=source.indexOf('function footballMesh()'),end=source.indexOf('const BALL_MESH=',start);vm.runInContext(source.slice(start,end)+';globalThis.mesh=footballMesh();',context);assert.equal(context.mesh.filter(f=>f.dark&&f.points.length===5).length,12);assert.equal(context.mesh.filter(f=>!f.dark&&f.points.length===6).length,20);});
test('pet feet stay on walkable floor and lawn for every edge target',()=>{const start=source.indexOf('const GARDEN_BEDS ='),end=source.indexOf('HomeController.prototype.movePets=',start);vm.runInContext(source.slice(start,end)+';globalThis.floor=petFloor;globalThis.paths={planPetPath,gardenBlocked,gardenSegmentClear};',context);for(const scene of ['room','garden'])for(const x of [-100,0,50,100,1000])for(const y of [-100,0,50,100,1000]){const p=context.floor(scene,x,y);assert.ok(p.y>=(scene==='garden'?33.5:58));assert.ok(p.y<=(scene==='garden'?87:94));assert.ok(p.x>=7&&p.x<=93);}});
test('victory reward thresholds cover all modes and require the completed dribble finale',()=>{const start=source.indexOf('function qualifiesForVictory('),end=source.indexOf('const resultBeforeVictory=',start);vm.runInContext(source.slice(start,end)+';globalThis.qualifies=qualifiesForVictory;',context);const q=context.qualifies;assert.equal(q('dribble',{done:true},{goals:3}),true);assert.equal(q('dribble',{done:true},{goals:2}),false);assert.equal(q('dribble',{done:false},{goals:3}),false);assert.equal(q('headers',{score:3999}),false);assert.equal(q('headers',{score:4000}),true);assert.equal(q('free',{goals:7}),false);assert.equal(q('free',{goals:8}),true);assert.equal(q('free',{wall:true,goals:3}),false);assert.equal(q('free',{wall:true,goals:4}),true);});
test('furniture presents five models and five genuinely different color treatments per model',()=>{vm.runInContext('globalThis.furn={furnitureChoices,recolorFurniturePixels,FURNITURE_COLORS};',context);for(const slot of ['wardrobe','sofa'])for(let model=0;model<5;model++){const choices=context.furn.furnitureChoices(slot,model);assert.equal(choices.length,5);assert.equal(new Set(choices.map(f=>f.colorName)).size,5);const pixels=context.furn.FURNITURE_COLORS[slot].map(([,rgb])=>Array.from(context.furn.recolorFurniturePixels([180,120,60,255,10,10,10,255,150,150,150,0],rgb)));assert.equal(new Set(pixels.map(p=>p.slice(0,3).join(','))).size,5);for(const p of pixels){assert.equal(p[3],255);assert.deepEqual(p.slice(4,8),[10,10,10,255]);assert.equal(p[11],0);}}});
test('running ball rolls down instead of towards the top of the dribble field',()=>{const start=source.indexOf('class Renderer {'),end=source.indexOf('const HOME_META',start);vm.runInContext(source.slice(start,end)+';globalThis.Renderer=Renderer;',context);const renderer=Object.create(context.Renderer.prototype),times=[];renderer.background=renderer.player=()=>{};renderer.c={save(){},beginPath(){},rect(){},clip(){},restore(){}};renderer.ball=(x,y,r,time)=>times.push(time);renderer.dribble({waves:[],x:240,y:300,passed:0},2,null);assert.equal(times[0],-2);});
test('large wall hole accepts its 2x2 cells and bonus hole requires precise circle aim',()=>{const w=new a.TargetWall(()=>.25);const hole=w.holes[0];w.phaseTime=.5;assert.ok(w.cursor<.5);for(let col=0;col<10;col++)for(let row=0;row<8;row++){w.phase='direction';w.phaseTime=((col+.5)/10)/.72;w.tap();const v=(row+.5)/8;w.phaseTime=v/.72;if(w.phaseTime<.18)w.phaseTime=(2-v)/.72;w.tap();const wanted=w.holes.some(h=>!h.bonus&&col>=h.col&&col<h.col+2&&row>=h.row&&row<h.row+2);assert.equal(w.result.goal,wanted,`${col},${row}`);}for(const h of w.holes){assert.ok(h.col>=0&&h.col<=8);assert.ok(h.row>=0&&h.row<=6);}assert.equal(hole.col+1<10,true);});
test('clear refills one ball at a time and both powers are reusable after thirty seconds',()=>{const h=new a.Headers(()=>.5);h.elapsed=60;h.balls=Array.from({length:5},()=>({x:240,y:200,vx:0,vy:0,cooldown:0}));assert.equal(h.clearBalls(),true);assert.equal(h.useSlow(),true);assert.equal(h.clearBalls(),false);let last=0,previousRelease=0,releases=[];for(let i=0;i<3100;i++){for(const b of h.balls)b.y=-100000;h.update(.01);if(h.balls.length>last){assert.equal(h.balls.length,last+1);if(releases.length)assert.ok(i/100-previousRelease>=1.09);previousRelease=i/100;releases.push(i/100);last=h.balls.length;}}assert.ok(releases[0]>=.73);assert.equal(h.clearCooldown,0);assert.equal(h.slowCooldown,0);assert.equal(h.clearBalls(),true);assert.equal(h.clearUses,2);assert.equal(h.useSlow(),true);});
test('pet jump selects changing sprites and landing squash returns to normal',()=>{vm.runInContext('globalThis.pose=petJumpPose;',context);const take=context.pose({y:-10,vy:-700,elapsed:0,landingAge:1}),apex=context.pose({y:-200,vy:0,elapsed:0,landingAge:1}),fall=context.pose({y:-10,vy:700,elapsed:0,landingAge:1}),land=context.pose({y:0,vy:0,elapsed:0,landingAge:0}),rest=context.pose({y:0,vy:0,elapsed:0,landingAge:1});assert.equal(new Set([take.frame,apex.frame,fall.frame]).size,3);assert.ok(apex.sy>1);assert.ok(land.sy<1);assert.equal(rest.sy,1);assert.equal(rest.sx,1);});
test('shot streaks survive rounds and save codes, then reset only on a miss',()=>{vm.runInContext('globalThis.streak={recordShotStreak};',context);const s=a.freshState();for(let i=0;i<23;i++)context.streak.recordShotStreak(s,'wall',true);for(let i=0;i<6;i++)context.streak.recordShotStreak(s,'dribble',true);let loaded=a.importCode(a.exportCode(s));assert.equal(loaded.streaks.wall.current,23);assert.equal(loaded.streaks.wall.best,23);assert.equal(loaded.streaks.dribble.current,6);context.streak.recordShotStreak(loaded,'wall',false);assert.equal(loaded.streaks.wall.current,0);assert.equal(loaded.streaks.wall.best,23);assert.equal(loaded.streaks.wall.attempts,24);assert.equal(loaded.streaks.dribble.current,6);loaded.streaks.wall.current=25;assert.throws(()=>a.exportCode(loaded));});
test('old saves start new streak and cleanup totals at zero while keeping known cleanup records',()=>{const s=a.freshState();delete s.streaks;delete s.home.estate.cleanupHits;delete s.home.estate.cleanupTracked;s.home.estate.cleanups=7;s.home.estate.bestCleanup=15;const v=a.validateState(s);assert.equal(v.streaks.wall.current,0);assert.equal(v.home.estate.cleanups,7);assert.equal(v.home.estate.bestCleanup,15);assert.equal(v.home.estate.cleanupHits,0);assert.equal(v.home.estate.cleanupTracked,0);});
test('garden cleanup totals count once per round and retain the previous best',()=>{vm.runInContext('globalThis.Cleanup=GardenCleanup;',context);const s=a.freshState(),h=s.home;h.estate.cleanups=7;h.estate.bestCleanup=15;for(const hits of [8,12]){const m=new context.Cleanup(()=>.5);m.hits=hits;m.done=true;m.claim(h);m.claim(h);}assert.equal(h.estate.cleanups,9);assert.equal(h.estate.cleanupTracked,2);assert.equal(h.estate.cleanupHits,20);assert.equal(h.estate.cleanupHits/h.estate.cleanupTracked,10);assert.equal(h.estate.bestCleanup,15);assert.equal(a.importCode(a.exportCode(s)).home.estate.cleanupHits,20);});
test('wall meter dimensions align exactly with the wall and care targets scale with the pet',()=>{vm.runInContext('globalThis.layout={wallMeterRect,TARGET_WALL_GOAL,CARE_TRANSFORM,carePoint,CARE_ZONES};',context);const t=context.layout,g=t.TARGET_WALL_GOAL,h=t.wallMeterRect(false),v=t.wallMeterRect(true);assert.equal(h.x,g.x);assert.equal(h.w,g.w);assert.ok(h.y>g.y+g.h);assert.equal(v.y,g.y);assert.equal(v.h,g.h);assert.ok(v.x+v.w<g.x);assert.equal(t.CARE_TRANSFORM.scale,.9);const original={x:72,y:31};const actual=t.carePoint(original);assert.ok(Math.abs(t.CARE_ZONES[0].x-actual.x)<1e-9);assert.ok(Math.abs(t.CARE_ZONES[0].y-actual.y)<1e-9);assert.ok(Math.abs(t.CARE_ZONES[0].rx-5.4)<1e-9);});
test('a selected kit must not cache an empty idle sprite before image loading completes',()=>{const start=source.indexOf('class SpriteBank {'),end=source.indexOf('class Renderer {',start);vm.runInContext(source.slice(start,end)+';globalThis.Bank=SpriteBank;',context);for(const id of ['gold','madrid','ocean']){const bank=new context.Bank(),key='ronaldo/idle_front';bank.setKits({ronaldo:id});assert.equal(bank.image(key),null);assert.equal(bank.colored.has(key),false);const ready={loaded:true};bank.images.set(key,ready);let tints=0;bank.tint=()=>{tints++;return ready;};assert.equal(bank.image(key),ready);assert.equal(bank.image(key),ready);assert.equal(tints,1);bank.colored.set(key,null);assert.equal(bank.image(key),ready,'an old empty cache entry is recoverable');}});
test('washing doubles only the dog and restores original cat size and hit regions',()=>{vm.runInContext('globalThis.petCareSizes={CARE_TRANSFORM,CAT_CARE_TRANSFORM,CAT_CARE_ZONES,carePoint};',context);const t=context.petCareSizes;assert.equal(t.CARE_TRANSFORM.scale,.9);assert.equal(t.CAT_CARE_TRANSFORM.scale,1);const p=t.carePoint({x:79,y:34},'cat');assert.equal(t.CAT_CARE_ZONES[0].x,p.x);assert.equal(t.CAT_CARE_ZONES[0].y,p.y);assert.equal(t.CAT_CARE_ZONES[0].rx,6);assert.equal(t.CAT_CARE_ZONES[0].ry,7);});
test('small purple wall hole requires tighter aim and awards double points',()=>{vm.runInContext('globalThis.wallBonus={resolveWallShot,wallHoleGeometry};',context);const w=new a.TargetWall(()=>.4),big=w.holes[0],small=w.holes[1],g=context.wallBonus;assert.equal(big.bonus,false);assert.equal(small.bonus,true);assert.ok(g.wallHoleGeometry(small).r<g.wallHoleGeometry(big).r);const normal=g.resolveWallShot((big.col+1)/10,(big.row+1)/8,w.holes),bonus=g.resolveWallShot((small.col+1)/10,(small.row+1)/8,w.holes);assert.equal(normal.points,100);assert.equal(bonus.points,200);assert.equal(bonus.bonus,true);const smallPosition=g.wallHoleGeometry(small);const near=g.resolveWallShot((smallPosition.x-80+smallPosition.r*.95)/320,(smallPosition.y-115)/256,w.holes),miss=g.resolveWallShot((smallPosition.x-80+smallPosition.r*1.05)/320,(smallPosition.y-115)/256,w.holes);assert.equal(near.goal,true);assert.equal(miss.goal,false);});
test('garden routes reach grass behind beds without any segment crossing planted soil',()=>{const p=context.paths,start={x:62,y:74};for(const target of [{x:50,y:34.5},{x:15,y:34.5},{x:85,y:34.5},{x:35,y:45},{x:63.5,y:45},{x:20,y:80}]){const route=p.planPetPath('garden',start,target);assert.ok(route.length>0);let from=start;for(const step of route){assert.equal(p.gardenBlocked(step),false);assert.equal(p.gardenSegmentClear(from,step),true);from=step;}assert.ok(Math.hypot(from.x-target.x,from.y-target.y)<.01);}const behind=p.planPetPath('garden',start,{x:50,y:34.5});assert.ok(behind.length>1,'the route must detour around the bed row');for(const target of [{x:20,y:45},{x:50,y:45},{x:80,y:45}])assert.equal(p.gardenBlocked(context.floor('garden',target.x,target.y)),false);});

test('walk timer expires in mid jump, waits for landing, then both actors exit before reward',()=>{const w=new a.PetWalk(()=>.5);w.elapsed=29.98;w.jump();w.update(.01);w.update(.02);assert.equal(w.phase,'landing');assert.ok(w.y<0);assert.equal(w.done,false);const h=a.freshState().home;assert.equal(w.claim(h),0);const vy=w.vy;w.jump();assert.equal(w.vy,vy);for(let i=0;i<3000&&!w.done;i++)w.update(.01);assert.equal(w.y,0);assert.equal(w.phase,'done');assert.ok(105+w.exitOffset>580);assert.equal(w.elapsed,30);assert.ok(w.animationTime>1);assert.equal(w.obstacles.length,0);assert.ok(w.claim(h)>0);assert.equal(w.claim(h),0);});
test('every cat region fits without panning and strokes complete all care stages',()=>{const c=new a.PetCare('cat');for(let stage=0;stage<4;stage++){for(const z of c.zones){assert.equal(c.pan.x,0);assert.equal(c.pan.y,0);assert.ok(z.x+c.pan.x>=15&&z.x+c.pan.x<=85);assert.ok(z.y-z.ry>=0&&z.y+z.ry<=100);c.stroke({x:z.x-1,y:z.y},{x:z.x+1,y:z.y});}assert.equal(c.ready,true);assert.equal(c.next(),true);}assert.equal(c.done,true);});
test('audio routing keeps every record at home and uses stadium crowds in football menus',()=>{const start=source.indexOf('function audioScene('),end=source.indexOf('function uploadedAudioURL',start);vm.runInContext(source.slice(start,end)+';globalThis.audioRoute=audioScene;',context);for(const scene of ['room','garden','closet','care','feed','beds','cleanup','music'])for(let track=0;track<11;track++)assert.equal(context.audioRoute('home',scene,track),track<5?'song-'+(track+1):'instrumental');for(const track of [0,4,10])assert.equal(context.audioRoute('home','walk',track),'quiet');for(const view of ['menu','intro','play','pause','result','wardrobe','trophies'])assert.equal(context.audioRoute(view), 'crowd');assert.equal(context.audioRoute('home-loading'),'quiet');});

test('both shot duels alternate Ronaldo and Messi, share aim targets, and score five attempts each', () => {
  vm.runInContext('globalThis.PenaltyModel = Penalty;', context);
  for (const Model of [context.PenaltyModel, a.TargetWall]) {
    const match = new Model(() => .4, true);
    let previousTargets;
    for (let i = 0; i < 10; i++) {
      const shooter = i % 2 ? 'messi' : 'ronaldo';
      const targets = JSON.stringify(match.wall ? match.holes : [match.directionZones, match.heightZones]);
      if (i % 2) assert.equal(targets, previousTargets);
      previousTargets = targets;
      assert.equal(match.shooter, shooter);
      const speed = match.wall ? .72 : 1.12;
      const midpoint = ([lo, hi]) => (lo + hi) / 2;
      const hole = match.holes?.[1];
      const direction = i % 2 ? 0 : hole ? (hole.col + 1) / 10 : midpoint(match.directionZones[0]);
      const height = i % 2 ? 0 : hole ? (hole.row + 1) / 8 : midpoint(match.heightZones[0]);
      match.phaseTime = (2 - direction) / speed;
      assert.equal(match.tap(), true);
      match.phaseTime = (2 - height) / speed;
      assert.equal(match.tap(), true);
      assert.equal(match.shooter, shooter);
      assert.equal(match.result.goal, i % 2 === 0);
      assert.equal(match.tap(), false);
      match.update(2.4);
      assert.equal(match.shooter, shooter);
      assert.equal(match.complete, i === 9);
      assert.equal(match.tap(), i < 9);
    }
    assert.equal(match.players[0].goals, 5);
    assert.equal(match.players[0].score, match.wall ? 1000 : 500);
    assert.equal(match.players[1].score, 0);
  }
});

test('Messi shoots in profile and Ronaldo takes over in goal during his penalties', () => {
  const shotPlayerStart = source.indexOf('  shotPlayer(m, time, won)');
  const penaltyEnd = source.indexOf('const HOME_META', shotPlayerStart);
  const helpers = source.slice(source.indexOf('const KEEPER_CONTACT'), source.indexOf('// Procedural instruments'));
  const rendering = source.slice(shotPlayerStart, penaltyEnd).trimEnd();
  const Renderer = vm.runInContext(helpers + '\n(class Animations {\n' + rendering + ')', context);
  const renderer = new Renderer();
  const sprites = [];
  for (const name of ['background', 'goal', 'meter', 'text', 'ball', 'confetti']) renderer[name] = () => {};
  renderer.player = (...args) => sprites.push(args.slice(0, 2));
  renderer.penalty({shooter:'messi', phase:'direction', flight:0}, 0);
  assert.deepEqual(sprites.splice(0), [['ronaldo_keeper','idle_front'], ['messi','shoot_side']]);
  const result = {outcome:'save', x:230, y:208};
  renderer.penalty({shooter:'messi', phase:'flight', result, flight:.1}, 0);
  assert.deepEqual(sprites.splice(0), [['ronaldo_keeper','idle_front'], ['messi','run_right_side']]);
  renderer.penalty({shooter:'messi', phase:'flight', result, flight:1.3}, 0);
  assert.deepEqual(sprites.splice(0), [['ronaldo_keeper','dive_left'], ['messi','shoot_side']]);
  renderer.penalty({shooter:'ronaldo', phase:'direction', flight:0}, 0);
  assert.deepEqual(sprites, [['keeper','idle_front'], ['ronaldo','shoot_side']]);
});

test('fetch progress starts at zero, migrates older saves and preserves a valid partial reward',()=>{
  const state=a.freshState();
  assert.equal(state.home.fetchCount,0);
  assert.equal(a.importCode(a.exportCode(state)).home.fetchCount,0);
  state.home.fetchCount=3;
  assert.equal(a.importCode(a.exportCode(state)).home.fetchCount,3);
  delete state.home.fetchCount;
  assert.equal(a.validateState(state).home.fetchCount,0);
});


test('dream abilities persist in portable saves, migrate old saves and reject invalid ranks',()=>{
 const s=a.freshState();delete s.home.dreamAbilities;
 const old=a.validateState(s);
 assert.equal(JSON.stringify(old.home.dreamAbilities),JSON.stringify({points:0,strength:0,defense:0,speed:0}));
 old.home.dreamAbilities={points:2,strength:4,defense:7,speed:10};
 assert.equal(JSON.stringify(a.importCode(a.exportCode(old)).home.dreamAbilities),JSON.stringify(old.home.dreamAbilities));
 old.home.dreamAbilities.speed=11;assert.throws(()=>a.exportCode(old));
 old.home.dreamAbilities.speed=10;old.home.dreamAbilities.points=-1;assert.throws(()=>a.exportCode(old));
});
