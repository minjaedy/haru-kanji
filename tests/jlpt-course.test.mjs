import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {curriculum,buildMock,buildPractice,resultsFor,reviewsFor,encodeRun,restoreRun,courseQueue} from '../lib/jlpt-study.mjs';
import {passages} from '../lib/reading-course.mjs';
import {emptyState,reduceAction,validateAction} from '../lib/state.mjs';
import {acceptedReadings} from '../lib/questions.mjs';
const cards=JSON.parse(fs.readFileSync(new URL('../public/data/cards.json',import.meta.url)));
const now=Date.parse('2026-12-02T12:00:00+09:00');
const rng=(seed=31)=>()=>((seed=(seed*16807)%2147483647)-1)/2147483646;
test('authored questions have distinct IDs, one stored answer and Japanese options (structural only)',()=>{
 assert.equal(curriculum.length,197);assert.equal(new Set(curriculum.map(q=>q.id)).size,curriculum.length);
 for(const q of curriculum){assert.equal(q.options.length,4,q.id);assert.equal(new Set(q.options).size,4,q.id);assert.equal(q.options.filter(x=>x===q.answer).length,1,q.id);assert.ok(q.explanation.length>=8,q.id);assert.ok(!q.options.some(x=>/[가-힣]/.test(x)),q.id);if(q.evidence)assert.ok(q.passage.includes(q.evidence),q.id);if(q.ordered){assert.equal(q.answer,q.ordered[2]);assert.equal(q.ordered.length,4);}}
});

test('revised content never silently regrades a saved older question',()=>{
 const questions=buildMock(cards,'N5',30,rng());
 const saved=JSON.parse(encodeRun({mode:'mock',level:'N5',questions,index:0,startedAt:now,deadline:now+1800000,answers:{[questions[0].id]:questions[0].answer}}));
 assert.ok(restoreRun(JSON.stringify(saved),cards));
 delete saved.contentRevision;
 assert.equal(restoreRun(JSON.stringify(saved),cards),null);
 saved.contentRevision='old-content';
 assert.equal(restoreRun(JSON.stringify(saved),cards),null);
});

test('mock reading choices exclude every alternate reading present in the source data',()=>{
 for(const level of ['N5','N4','N3','N2','N1'])for(let seed=1;seed<=10;seed++){
  for(const q of buildMock(cards,level,50,rng(seed*6781)).filter(q=>q.type==='reading')){
   assert.equal(q.options.length,4,q.id);
   assert.equal(new Set(q.options).size,4,q.id);
   assert.deepEqual(q.options.filter(r=>acceptedReadings(q.card,cards).has(r)),[q.answer],q.id);
  }
 }
});
test('every level has all grammar formats and short, medium and information reading',()=>{
 for(const l of ['N5','N4','N3','N2','N1']){const qs=curriculum.filter(q=>q.level===l);for(const t of ['form','order','text','short','medium','information'])assert.ok(qs.some(q=>q.type===t),l+t);assert.equal(qs.filter(q=>q.type==='form').length,20);}
 for(const l of ['N1','N2'])assert.ok(passages.some(p=>p.level===l&&p.type==='integrated'));
 assert.ok(passages.find(p=>p.level==='N1'&&p.type==='thematic').passage.length>=900);
});
test('30 and 50 question mock exams include all subjects, intact passages, no Korean answer choices',()=>{
 for(const level of ['N5','N4','N3','N2','N1'])for(const count of [30,50])for(let seed=1;seed<9;seed++){
  const qs=buildMock(cards,level,count,rng(seed));assert.equal(qs.length,count);assert.equal(new Set(qs.map(q=>q.id)).size,count);
  assert.ok(qs.every(q=>q.level===level));assert.ok(qs.every(q=>q.type!=='meaning'));assert.ok(qs.every(q=>!q.options.some(v=>/[가-힣]/.test(v))));
  for(const s of ['vocab','grammar','reading'])assert.ok(qs.some(q=>q.subject===s));
  for(const t of ['order','text','form'])assert.ok(qs.some(q=>q.type===t));
  for(const pid of new Set(qs.filter(q=>q.passageId).map(q=>q.passageId)))assert.equal(qs.filter(q=>q.passageId===pid).length,2);
 }
});
test('mixed daily study respects selected level, goal and due reviews before new content',()=>{
 const g=curriculum.find(q=>q.level==='N4'&&q.type==='form'),r=curriculum.find(q=>q.level==='N4'&&q.subject==='reading');
 const progress={[g.id]:{reviews:2,due:now-100,last:now-86400000},[r.id]:{reviews:2,due:now-100,last:now-86400000}};
 for(const count of [6,10,16]){const qs=buildPractice({cards,progress,level:'N4',count,now,random:rng()});assert.equal(qs.length,count);assert.ok(qs.every(q=>q.level==='N4'));assert.ok(qs.some(q=>q.id===g.id));assert.ok(qs.some(q=>q.id===r.id));}
 assert.equal(buildPractice({cards,level:'N4',mode:'review',now}).length,0);
});
test('new curriculum progress uses the same SRS, backup validation and day deduplication',()=>{
 const q=curriculum[0],ids=new Set([...cards,...curriculum].map(q=>q.id));const action={type:'review',cardId:q.id,grade:1,device:'d-00000000-0000-0000-0000-000000000001',seq:1,at:now};
 assert.equal(validateAction(action,ids,now),true);let s=reduceAction(emptyState(),action);assert.ok(s.progress[q.id].due>now);s=reduceAction(s,{...action,seq:2});assert.equal(Object.keys(s.dayCards['2026-12-02']).length,1);assert.equal(s.progress[q.id].stage,1);
 const next=courseQueue(curriculum.filter(q=>q.level==='N5'&&q.subject==='grammar'),s.progress,3,now);assert.ok(!next.some(x=>x.id===q.id));
 const tomorrow=courseQueue(curriculum.filter(q=>q.level==='N5'&&q.subject==='grammar'),s.progress,3,now+86400000);assert.equal(tomorrow[0].id,q.id);
});
test('in-progress mock restores answers, option order, deadline and flags without exposing progress changes',()=>{
 const questions=buildMock(cards,'N3',30,rng());const run={mode:'mock',level:'N3',questions,index:12,startedAt:now,deadline:now+1800000,answers:{[questions[0].id]:questions[0].options[2]},flags:[questions[12].id],reviewed:[],finished:false};
 const restored=restoreRun(encodeRun(run),cards);assert.equal(restored.index,12);assert.deepEqual(restored.answers,run.answers);assert.equal(restored.deadline,run.deadline);assert.deepEqual(restored.questions.map(q=>q.options),questions.map(q=>q.options));assert.deepEqual(restored.flags,run.flags);
 assert.equal(restoreRun('{',cards),null);assert.equal(restoreRun(JSON.stringify({...run,questions:[{id:'missing',options:[]}]}),cards),null);
 const raw=JSON.parse(encodeRun(run));raw.answers[questions[0].id]='not an option';assert.equal(restoreRun(JSON.stringify(raw),cards),null);
});
test('results use correct count per subject and count unanswered as incorrect',()=>{
 const qs=buildMock(cards,'N5',30,rng());const stats=resultsFor(qs,{[qs[0].id]:qs[0].answer});assert.equal(stats.reduce((n,s)=>n+s.total,0),30);assert.equal(stats.reduce((n,s)=>n+s.correct,0),1);
});

test('unanswered items never earn daily study credit or advance SRS',()=>{const qs=buildMock(cards,'N1',30,rng()),answers={[qs[0].id]:qs[0].answer,[qs[1].id]:qs[1].options.find(v=>v!==qs[1].answer)};assert.deepEqual(reviewsFor(qs,answers).map(x=>x.grade),[1,0]);assert.equal(reviewsFor(qs,answers,[qs[0].id]).length,1);assert.equal(reviewsFor(qs,{}).length,0);});

test('mock passage rotation does not permanently exclude any passage',()=>{for(const level of ['N5','N4','N3','N2','N1']){const seen=new Set();for(let i=1;i<=80;i++)buildMock(cards,level,30,rng(i*12517)).filter(q=>q.passageId).forEach(q=>seen.add(q.passageId));assert.equal(seen.size,passages.filter(p=>p.level===level).length);}});
