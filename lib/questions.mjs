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

// Practice-exam distractors come from attested readings in the same level.
// Prefer a similar spelling/length; never invent a reading or use a known
// alternate reading of the target as a supposedly wrong answer.
function readingDistance(a,b){
 let previous=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){
  const next=[i];
  for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,previous[j]+1,previous[j-1]+(a[i-1]===b[j-1]?0:1));
  previous=next;
 }
 return previous[b.length]+Math.abs(a.length-b.length);
}
const examOptions=new WeakMap();
export function examReadingOptions(card,cards,random=Math.random){
 const answer=readingAnswer(card),accepted=acceptedReadings(card,cards);
 let cached=examOptions.get(cards);
 if(!cached){cached=new Map();examOptions.set(cards,cached);}
 const key=card.level+':'+card.kind+':'+card.text+':'+answer;
 let candidates=cached.get(key);
 if(!candidates){
  candidates=[...new Set((indexFor(cards).groups.get(card.level+':'+card.kind)||[])
   .filter(c=>c.text!==card.text&&!accepted.has(c.reading)).map(c=>c.reading))]
   .map(value=>({value,distance:readingDistance(answer,value)}));
  cached.set(key,candidates);
 }
 const nearest=shuffle(candidates,random).sort((a,b)=>a.distance-b.distance).slice(0,3).map(c=>c.value);
 return shuffle([answer,...nearest],random);
}
