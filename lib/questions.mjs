import {displayReading,hiragana} from './readings.mjs';
import {meaningAliases} from './study.mjs';

// Kanji (including mixed words) test reading; kana-only words test meaning.
export const questionType=card=>/[\p{Script=Han}々〆]/u.test(card.text)?'reading':'meaning';
export const readingAnswer=card=>hiragana(displayReading(card)).replace(/\s/g,'');
const readings=card=>[...new Set((card.kind==='kanji'?[...(card.on||[]),...(card.kun||[])]:[card.reading]).map(hiragana).map(s=>s.replace(/\s/g,'')).filter(Boolean))];
const indexes=new WeakMap();
function indexFor(cards){
 let index=indexes.get(cards);
 if(!index){
  index={groups:new Map(),readings:new Map()};
  for(const card of cards){
   const key=card.level+':'+card.kind;
   if(!index.groups.has(key))index.groups.set(key,[]);
   index.groups.get(key).push({text:card.text,reading:readingAnswer(card),meaning:card.meaning,aliases:meaningAliases(card.meaning)});
   if(!index.readings.has(card.text))index.readings.set(card.text,new Set());
   for(const reading of readings(card))index.readings.get(card.text).add(reading);
  }
  indexes.set(cards,index);
 }
 return index;
}
export function acceptedReadings(card,cards){return new Set([...readings(card),...(indexFor(cards).readings.get(card.text)||[])]);}
function shuffle(items,random){const out=[...items];for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
export function testOptions(card,cards,type=questionType(card),random=Math.random){
 const answer=type==='reading'?readingAnswer(card):card.meaning;
 const accepted=type==='reading'?acceptedReadings(card,cards):new Set(meaningAliases(card.meaning));
 const pool=indexFor(cards).groups.get(card.level+':'+card.kind)||[];
 const distractors=[...new Set(pool.filter(c=>c.text!==card.text&&(type==='reading'?!accepted.has(c.reading):!c.aliases.some(m=>accepted.has(m)))).map(c=>type==='reading'?c.reading:c.meaning))].filter(v=>v&&v!==answer);
 return shuffle([answer,...shuffle(distractors,random).slice(0,3)],random);
}
export function createQuestion(card,cards,random=Math.random){
 const type=questionType(card);
 return {card,type,answer:type==='reading'?readingAnswer(card):card.meaning,options:testOptions(card,cards,type,random)};
}
