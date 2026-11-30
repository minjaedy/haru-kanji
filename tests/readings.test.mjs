import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {displayReading,koreanReading,readingList,wordExamples} from '../lib/readings.mjs';
const cards=JSON.parse(fs.readFileSync(new URL('../public/data/cards.json',import.meta.url),'utf8'));
test('all 10,194 unique source items are studyable in Korean',()=>{
 assert.equal(cards.length,10194);assert.equal(new Set(cards.map(c=>c.id)).size,10194);
 assert.equal(cards.filter(c=>c.kind==='kanji').length,2383);
 assert.equal(cards.filter(c=>c.kind==='vocab').length,7811);
 for(const c of cards){assert.match(c.meaning,/[가-힣]/,c.id);assert.ok(!/다음 단어를 만듦|어간의 하나/.test(c.meaning),c.id);}
});
test('一 explains actual words, their different readings and meanings',()=>{
 const examples=wordExamples(cards.find(c=>c.id==='k-一'),cards);
 assert.deepEqual(examples.map(w=>[w.text,w.reading,koreanReading(w.reading),w.meaning]),[
 ['一','いち','이치','숫자 1'],['一つ','ひとつ','히토츠','하나 · 한 개'],['一人','ひとり','히토리','한 사람']]);
});
test('readings use hiragana while conventional katakana words keep katakana',()=>{
 assert.equal(displayReading({kind:'kanji',on:['イチ']}),'いち');
 assert.equal(displayReading({kind:'vocab',text:'学校',reading:'ガッコウ'}),'がっこう');
 assert.equal(displayReading({kind:'vocab',text:'コーヒー',reading:'コーヒー'}),'コーヒー');
 assert.equal(readingList(['ひと.つ','ひとつ']),'ひとつ');
 assert.equal(koreanReading('がっこう'),'각코우');
});
test('N5 through N2 kanji explanations have usable word examples',()=>{
 for(const c of cards.filter(c=>c.kind==='kanji'&&c.level!=='N1')){
  const examples=wordExamples(c,cards);assert.ok(examples.length,c.id);
  assert.ok(examples.every(w=>w.text.includes(c.text)&&w.reading&&w.meaning),c.id);
 }
});
