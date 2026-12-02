import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {acceptedReadings,createQuestion,questionType,readingAnswer,examReadingOptions} from '../lib/questions.mjs';
const cards=JSON.parse(fs.readFileSync(new URL('../public/data/cards.json',import.meta.url),'utf8'));

test('kanji and mixed words ask readings; hiragana and katakana words ask meanings',()=>{
 for(const text of ['日','食べる','お父さん','時々','𠮟る'])assert.equal(questionType({text}),'reading',text);
 for(const text of ['あの','あちら','こんにちは','コーヒー','パーティー'])assert.equal(questionType({text}),'meaning',text);
 assert.equal(readingAnswer({kind:'kanji',on:['ニチ'],kun:['ひ']}),'にち');
 assert.equal(readingAnswer({kind:'vocab',text:'カレー粉',reading:'カレーこ'}),'かれーこ');
});

test('alternative kanji readings and duplicate-word readings cannot become wrong choices',()=>{
 const target={text:'一',level:'N5',kind:'kanji',on:['イチ','イツ'],kun:['ひと.つ'],meaning:'하나'};
 const source=[target,{...target,on:['ひと'],kun:[]},...['イツ','ひとつ','ひと','に','さん','し','ご'].map((r,i)=>({...target,text:String(i),on:[r],kun:[]}))];
 const q=createQuestion(target,source),accepted=acceptedReadings(target,source);
 assert.equal(q.answer,'いち');assert.equal(q.options.length,4);
 assert.deepEqual(q.options.filter(o=>accepted.has(o)),['いち']);
});

test('every learning item has four distinct choices excluding known alternate readings',()=>{
 for(const card of cards){
  const q=createQuestion(card,cards);
  assert.ok(q.answer,card.id);assert.equal(q.options.length,4,card.id);
  assert.equal(new Set(q.options).size,4,card.id);assert.ok(q.options.includes(q.answer),card.id);
  if(q.type==='reading'){
   assert.doesNotMatch(q.answer,/[ァ-ヶ가-힣]/,card.id);
   const accepted=acceptedReadings(card,cards);
   assert.equal(q.options.filter(o=>accepted.has(o)).length,1,card.id);
  }else assert.equal(q.answer,card.meaning,card.id);
 }
});

test('exam readings prefer nearby attested spellings and exclude alternate readings and other levels',()=>{
 const target={text:'学校',level:'N5',kind:'vocab',reading:'がっこう',meaning:'학교'};
 const source=[target,{...target,reading:'がくこう'},
  ...['かっこう','がっきゅう','がくか','い','おもしろい','ほっかいどう'].map((reading,i)=>({...target,text:'別語'+i,reading})),
  {...target,text:'別級',level:'N1',reading:'がっこ'}];
 const options=examReadingOptions(target,source,()=>0.31);
 assert.equal(new Set(options).size,4);
 assert.deepEqual(new Set(options),new Set(['がっこう','かっこう','がっきゅう','がくか']));
 assert.equal(options.filter(r=>acceptedReadings(target,source).has(r)).length,1);
});

test('kana meaning choices exclude synonymous Korean answers',()=>{
 const card={text:'あちら',level:'N5',kind:'vocab',reading:'あちら',meaning:'저쪽 · 저곳'};
 const source=[card,...['저쪽','저곳 · 저 편','이쪽','어디','무엇','누구'].map((meaning,i)=>({...card,text:String(i),meaning}))];
 const q=createQuestion(card,source);
 assert.equal(q.type,'meaning');assert.equal(q.options.length,4);
 assert.ok(!q.options.includes('저쪽')&&!q.options.includes('저곳 · 저 편'));
});
