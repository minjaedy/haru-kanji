import {LEVELS,meaningAliases} from './study.mjs';
import {displayReading} from './readings.mjs';

export function shuffled(items,random=Math.random){
 const result=[...items];
 for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
 return result;
}
export function levelsInRange(from='N5',to='N1'){
 const a=LEVELS.indexOf(from),b=LEVELS.indexOf(to);
 if(a<0||b<0)throw Error('급수를 선택해 주세요.');
 return LEVELS.slice(Math.min(a,b),Math.max(a,b)+1);
}
const canRead=c=>c.kind==='vocab'&&/[一-龯々]/.test(c.text)&&!!c.reading;
export function testOptions(card,cards,type,random=Math.random){
 const answer=type==='reading'?displayReading(card):card.meaning;
 const accepted=new Set(meaningAliases(card.meaning));
 const pool=cards.filter(c=>c.level===card.level&&c.kind===card.kind&&c.text!==card.text&&c.meaning);
 const distractors=[...new Set(pool.filter(c=>type==='reading'?canRead(c):!meaningAliases(c.meaning).some(m=>accepted.has(m))).map(c=>type==='reading'?displayReading(c):c.meaning))].filter(v=>v&&v!==answer);
 return shuffled([answer,...shuffled(distractors,random).slice(0,3)],random);
}

// Equal turns per level keep N1's larger dictionary from dominating a mixed test.
// A visible Japanese word appears only once, even when it has multiple source IDs.
export function createRandomTest(cards,{from='N5',to='N1',count=30}={},random=Math.random){
 if(![30,50].includes(count))throw Error('30문제 또는 50문제를 선택해 주세요.');
 const levels=levelsInRange(from,to),seen=new Set(),selected=[];
 const pools=new Map(levels.map(level=>[level,shuffled(cards.filter(c=>c.level===level&&c.meaning),random)]));
 const turns=shuffled(levels,random);
 while(selected.length<count){
  let added=false;
  for(const level of turns){
   const pool=pools.get(level);let card;
   while(pool.length){const next=pool.pop();if(!seen.has(next.text)){card=next;break;}}
   if(card){seen.add(card.text);selected.push(card);added=true;}
   if(selected.length===count)break;
  }
  if(!added)break;
 }
 const readingIds=new Set(shuffled(selected.filter(canRead),random).slice(0,Math.floor(selected.length/2)).map(c=>c.id));
 return shuffled(selected,random).map(card=>{
  const type=readingIds.has(card.id)?'reading':'meaning';
  return {card,type,answer:type==='reading'?displayReading(card):card.meaning,options:testOptions(card,cards,type,random)};
 }).filter(q=>q.options.length===4);
}

export function summarizeTest(questions,answers){
 const byLevel=LEVELS.map(level=>({level,total:questions.filter(q=>q.card.level===level).length,correct:questions.filter((q,i)=>q.card.level===level&&answers[i]===q.answer).length})).filter(x=>x.total);
 const mistakes=questions.filter((q,i)=>answers[i]!==q.answer);
 return {total:questions.length,correct:questions.length-mistakes.length,mistakes,byLevel};
}
