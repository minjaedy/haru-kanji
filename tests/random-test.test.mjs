import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRandomTest,levelsInRange,shuffled,summarizeTest,testOptions} from '../lib/random-test.mjs';
import {questionType,readingAnswer,acceptedReadings} from '../lib/questions.mjs';
const cards=JSON.parse(fs.readFileSync(new URL('../public/data/cards.json',import.meta.url),'utf8'));
const levels=['N5','N4','N3','N2','N1'];
function seeded(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}

test('all inclusive level ranges support 30 and 50 unique balanced questions',()=>{
 for(let a=0;a<5;a++)for(let b=a;b<5;b++)for(const count of [30,50]){
  const selected=levels.slice(a,b+1),questions=createRandomTest(cards,{from:levels[a],to:levels[b],count},seeded(123+a*7+b));
  assert.equal(questions.length,count);
  assert.equal(new Set(questions.map(q=>q.card.text)).size,count);
  assert.ok(questions.every(q=>selected.includes(q.card.level)));
  const sizes=selected.map(l=>questions.filter(q=>q.card.level===l).length);
  assert.ok(Math.max(...sizes)-Math.min(...sizes)<=1);
  assert.ok(questions.some(q=>q.type==='reading'));
  assert.ok(questions.every(q=>q.type===questionType(q.card)));
  for(const q of questions){
   assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert.ok(q.options.includes(q.answer));
   if(q.type==='reading'){assert.equal(q.answer,readingAnswer(q.card));const valid=acceptedReadings(q.card,cards);assert.equal(q.options.filter(o=>valid.has(o)).length,1);}
  }
 }
});
test('sampling changes with the seed without mutating source data',()=>{
 const before=cards.map(c=>c.id),config={from:'N5',to:'N1',count:30};
 const a=createRandomTest(cards,config,seeded(42)),b=createRandomTest(cards,config,seeded(99));
 assert.notDeepEqual(a.map(q=>q.card.id),b.map(q=>q.card.id));assert.deepEqual(cards.map(c=>c.id),before);
 assert.deepEqual(a,createRandomTest(cards,config,seeded(42)));
});
test('reversed ranges normalize and invalid selections are rejected',()=>{
 assert.deepEqual(levelsInRange('N2','N4'),['N4','N3','N2']);
 assert.throws(()=>levelsInRange('N6','N1'));
 assert.throws(()=>createRandomTest(cards,{count:15}));
 assert.equal(createRandomTest([],{count:30}).length,0);
});
test('meaning distractors exclude shared representative synonyms',()=>{
 const target={id:'a',text:'山',kind:'kanji',level:'N5',meaning:'산 · 뫼'};
 const candidates=[target,{...target,id:'same',text:'岳',meaning:'산 · 큰 산'},...['물','불','나무','하늘'].map((meaning,i)=>({...target,id:String(i),text:String(i),meaning}))];
 const options=testOptions(target,candidates,'meaning',seeded(4));
 assert.ok(options.includes(target.meaning));assert.ok(!options.includes('산 · 큰 산'));assert.equal(options.length,4);
});
test('results and wrong-only retry match submitted answers across levels',()=>{
 const questions=createRandomTest(cards,{from:'N5',to:'N3',count:30},seeded(7));
 const answers=questions.map((q,i)=>i%3===0?q.options.find(o=>o!==q.answer):q.answer);
 const result=summarizeTest(questions,answers);
 assert.equal(result.correct,20);assert.equal(result.mistakes.length,10);
 assert.equal(result.byLevel.reduce((n,r)=>n+r.correct,0),20);
 assert.equal(result.byLevel.reduce((n,r)=>n+r.total,0),30);
 const retry=shuffled(result.mistakes,seeded(8));
 assert.equal(summarizeTest(retry,retry.map(q=>q.answer)).correct,10);
 assert.deepEqual(new Set(retry.map(q=>q.card.id)),new Set(questions.filter((q,i)=>i%3===0).map(q=>q.card.id)));
});
