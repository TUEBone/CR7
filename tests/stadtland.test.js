import test from 'node:test';
import assert from 'node:assert/strict';
import {WordMatch, answerFor, wordsFor} from '../js/stadtland.js';
import {CATEGORIES} from '../js/stadtland-data.js';

test('solo: category then letter, new letters keep the same card and round, solution does not award',()=>{
  const game=new WordMatch({mode:'solo',categories:['Stadt'],rounds:2},()=>0);
  assert.equal(game.phase,'category');
  assert.equal(game.award(0),false);
  assert.equal(game.reroll(),false);
  assert.equal(game.reveal(),true);
  const old=game.card.letter;
  assert.equal(game.reroll(),true);
  assert.notEqual(game.card.letter,old);
  assert.equal(game.card.category,'Stadt');
  assert.equal(game.round,1);
  assert.ok(answerFor(game.card.category,game.card.letter));
  assert.equal(game.award(null,true),true);
  assert.equal(game.showExample,true);
  assert.equal(game.players[0].cards.length,0);
  assert.equal(game.award(0),false);
  game.next();game.reveal();game.award(0);game.next();
  assert.equal(game.phase,'finished');
  assert.equal(game.players[0].cards.length,1);
});

test('call mode awards cards to exactly one chosen player and skips without points',()=>{
  const game=new WordMatch({mode:'call',names:['Emil','Alex','Kim'],categories:['Tier','Sportart'],rounds:3},()=>0);
  game.reveal();assert.equal(game.reroll(),false);
  assert.equal(game.award(17),false);
  assert.equal(game.award(2),true);assert.equal(game.award(0),false);
  assert.deepEqual(game.players.map(p=>p.cards.length),[0,0,1]);
  game.next();assert.equal(game.card.category,'Sportart');game.reveal();game.award();
  game.next();game.reveal();game.award(0);game.next();
  assert.equal(game.phase,'finished');
  assert.deepEqual(game.players.map(p=>p.cards.length),[1,0,1]);
});

test('all built-in categories have answers and all drawn letters have examples',()=>{
  assert.ok(CATEGORIES.length>=68);
  for(const category of CATEGORIES){
    assert.ok(wordsFor(category).length,category);
    const game=new WordMatch({mode:'solo',categories:[category]},()=>0);
    game.reveal();
    const seen=new Set();
    for(let i=0;i<game.letters(category).length;i++){
      assert.ok(answerFor(category,game.card.letter),category);
      assert.ok(!seen.has(game.card.letter),category);
      seen.add(game.card.letter);game.reroll();
    }
  }
});

test('custom categories use supplied examples and missing examples safely fall back',()=>{
  const game=new WordMatch({mode:'solo',categories:['Vereine'],examples:{Vereine:['BVB','Kickers','']},rounds:1},()=>0);
  game.reveal();assert.equal(game.card.letter,'B');game.reroll();assert.equal(game.card.letter,'K');
  assert.equal(answerFor('Vereine','K',game.examples),'Kickers');
  const custom=new WordMatch({mode:'solo',categories:['Eigen']},()=>0);
  assert.equal(custom.card.letter,'A');assert.equal(answerFor('Eigen','A'),undefined);
});

test('wardrobe minigames receive just one Stadt Land Fluss entry on repeated renders',async()=>{
  const {mountStadtLandMenu}=await import('../js/stadtland.js');
  const added=[];
  const memory={parentElement:{querySelector(){return added[0]||null;}},after(node){added.push(node);}};
  globalThis.document={querySelector(selector){assert.match(selector,/minigames/);return memory;},createElement(tag){assert.equal(tag,'button');return {dataset:{}};}};
  try{
    mountStadtLandMenu();mountStadtLandMenu();
    assert.equal(added.length,1);assert.equal(added[0].textContent,'Stadt, Land, Fluss');
    assert.equal(typeof added[0].onclick,'function');
  }finally{delete globalThis.document;}
});
