import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {careerShotMultiplier} from '../js/dream.js';

test('dream career bonus increases every ten points and caps at twice the base damage',()=>{
 for(let stage=0;stage<=10;stage++){
  assert.equal(careerShotMultiplier(stage*10),(10+stage)/10);
  if(stage<10)assert.equal(careerShotMultiplier(stage*10+9),(10+stage)/10);
 }
 for(const points of [undefined,NaN,-10,Infinity])assert.equal(careerShotMultiplier(points),1);
 assert.equal(careerShotMultiplier(120),2);
});

// Inspect the real arena's update loop without running a browser or loading sprites.
function arena(points){
 const element=()=>({addEventListener(){},setAttribute(){},append(){},showModal(){},querySelector(){return this;},
  clientWidth:640,clientHeight:640,getContext(){return {};},focus(){}});
 const context=vm.createContext({document:{body:element(),createElement:element,addEventListener(){}},
  window:element(),Image:class {},AbortController,console});
 const source=readFileSync(new URL('../js/dream.js',import.meta.url),'utf8')
  .replaceAll('export ','').replace('import.meta.url','""');
 const start=source.indexOf(" menu('🛏️ Ronaldo träumt");
 assert.ok(start>0);
 vm.runInContext(source.slice(0,start)+`
  spawn=100;manual=true;
  return {skills,player,update,damageInfo,satellites,
   get balls(){return balls;},set enemies(value){enemies=value;},
   set trail(value){trail=value;},set shot(value){shot=value;}};
 } globalThis.arena=openDream({},()=>{},${points});`,context);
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
