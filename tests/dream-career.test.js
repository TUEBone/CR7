import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {careerShotMultiplier,freshDreamAbilities,spendDreamPoint,bossSkillDrop,dreamAbilityBonuses} from '../js/dream.js';

test('dream career bonus increases every ten points and caps at twice the base damage',()=>{
 for(let stage=0;stage<=10;stage++){
  assert.equal(careerShotMultiplier(stage*10),(10+stage)/10);
  if(stage<10)assert.equal(careerShotMultiplier(stage*10+9),(10+stage)/10);
 }
 for(const points of [undefined,NaN,-10,Infinity])assert.equal(careerShotMultiplier(points),1);
 assert.equal(careerShotMultiplier(120),2);
});

// Inspect the real arena's update loop without running a browser or loading sprites.
function arena(points,abilities=freshDreamAbilities(),roll=.5){
 const element=()=>({addEventListener(){},setAttribute(){},append(){},showModal(){},querySelector(){return this;},
  clientWidth:640,clientHeight:640,getContext(){return {};},focus(){},replaceChildren(){}});
 const context=vm.createContext({document:{body:element(),createElement:element,addEventListener(){}},
  window:element(),Image:class {},AbortController,console,permanent:abilities,changed:0,Math:Object.assign(Object.create(Math),{random:()=>roll})});
 const source=readFileSync(new URL('../js/dream.js',import.meta.url),'utf8')
  .replaceAll('export ','').replace('import.meta.url','""');
 const start=source.indexOf(" menu('🛏️ Ronaldo träumt");
 assert.ok(start>0);
 vm.runInContext(source.slice(0,start)+`
  spawn=100;manual=true;
  return {skills,player,update,damageInfo,satellites,hit,keys,abilities,
   get drops(){return drops;},get changed(){return globalThis.changed;},set horde(value){horde=value;},
   get balls(){return balls;},set enemies(value){enemies=value;},
   set trail(value){trail=value;},set shot(value){shot=value;}};
 } globalThis.arena=openDream({},()=>{},${points},permanent,()=>globalThis.changed++);`,context);
 return context.arena;
}
const enemy=(x,y)=>({x,y,hp:100,damage:0,slow:0,stun:0,orbitReady:[],angle:0});

test('career and temporary shot-power bonuses multiply main shots, secondary shots and their splash',()=>{
 const a=arena(50);
 a.skills[3]=2;a.skills[1]=1;a.skills[0]=1;
 a.update(0,null);
 assert.equal(a.balls[0].damage,4.5);
 assert.equal(a.balls[1].damage,2.25);
 const target=enemy(a.balls[0].x,a.balls[0].y),nearby=enemy(target.x+40,target.y);
 a.enemies=[target,nearby];a.update(0,null);
 assert.equal(target.hp,93.25);
 assert.equal(nearby.hp,96.625);
 assert.match(a.damageInfo(3,2),/4,5 Schaden/);
});

test('satellite balls and fire trail inherit career power, but the jump wave does not',()=>{
 const a=arena(100);
 a.shot=100;a.skills[7]=2;a.skills[16]=1;a.skills[17]=1;
 const satellite=a.satellites()[0],target=enemy(satellite.x,satellite.y);
 a.enemies=[target];a.update(0,null);
 assert.equal(target.hp,92);
 assert.match(a.damageInfo(7,2),/8 Schaden/);
 const flame=enemy(a.player.x+100,a.player.y);
 a.trail=[{x:flame.x,y:flame.y,life:3}];a.enemies=[flame];a.update(.25,null);
 assert.ok(Math.abs(flame.hp-99.8)<1e-8);
 assert.match(a.damageInfo(16,1),/0,8 Schaden/);
 assert.match(a.damageInfo(17,1),/^2 Flächenschaden/);
});


test('permanent abilities have ten ranks, exact increments and a finite spendable balance',()=>{
 const a=freshDreamAbilities();a.points=30;
 for(const key of ['strength','defense','speed']){
  for(let n=0;n<10;n++)assert.equal(spendDreamPoint(a,key),true);
  assert.equal(spendDreamPoint(a,key),false);
 }
 assert.equal(a.points,0);
 assert.equal(spendDreamPoint(a,'strength'),false);
 assert.deepEqual(dreamAbilityBonuses(a,1.5),{power:2.5,damageTaken:.5,speed:2});
 assert.equal(bossSkillDrop(()=>.09999),true);assert.equal(bossSkillDrop(()=>.1),false);
});
test('permanent abilities affect actual ball damage, movement and contact/hazard damage',()=>{
 const a=arena(50,{points:0,strength:5,defense:10,speed:5});
 a.update(0,null);assert.equal(a.balls[0].damage,4);
 a.keys.add('d');a.update(.1,null);a.keys.clear();
 assert.ok(Math.abs(a.player.x-343.25)<1e-8);
 a.enemies=[{...enemy(a.player.x,a.player.y),damage:10}];
 a.update(0,null);assert.equal(a.player.hp,115);
 const b=arena(0,{points:0,strength:0,defense:10,speed:0});
 b.player.x=.23*640;b.player.y=.33*640;b.update(0,null);assert.equal(b.player.hp,118);
});
test('every boss has a separate chance for a chest, normal levels claim it once, horde chests are collected',()=>{
 const a=arena(0,freshDreamAbilities(),.09);a.shot=100;
 const boss={...enemy(200,200),boss:true};
 a.enemies=[boss];a.hit(boss,100);a.hit(boss,100);
 assert.equal(a.drops.length,2);assert.equal(a.drops.filter(d=>d.chest).length,1);
 a.update(0,null);assert.equal(a.abilities.points,1);assert.equal(a.changed,1);
 a.update(0,null);assert.equal(a.abilities.points,1);
 const b=arena(0,freshDreamAbilities(),.09);b.horde=true;b.shot=100;
 const otherBoss={...enemy(200,200),boss:true};b.enemies=[otherBoss];b.hit(otherBoss,100);b.update(0,null);
 assert.equal(b.abilities.points,0);
 const chest=b.drops.find(d=>d.chest);b.player.x=chest.x;b.player.y=chest.y;b.update(0,null);
 assert.equal(b.abilities.points,1);assert.equal(b.changed,1);b.update(0,null);assert.equal(b.changed,1);
 const c=arena(0,freshDreamAbilities(),.1);c.hit({...enemy(200,200),boss:true},100);
 assert.equal(c.drops.length,1);
 const d=arena(0,freshDreamAbilities(),0);d.hit(enemy(200,200),100);assert.equal(d.drops.length,1);
});
