import {displayReading} from './readings.mjs';
export const LEVELS=['N5','N4','N3','N2','N1'];
export const INTERVALS=[1,3,7,14,30,60];
export function dayKey(time=Date.now()){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(time));}
export function schedule(previous={},grade,now=Date.now()){
 const repeatedToday=previous.reviews&&dayKey(previous.last)===dayKey(now)&&(previous.stage||0)>0;
 const stage=grade===0?0:repeatedToday?previous.stage:Math.min(6,(previous.stage||0)+(grade===2?2:1));
 const interval=grade===0?10*60*1000:INTERVALS[stage-1]*86400000;
 const due=grade===0?now+interval:Date.parse(dayKey(now)+"T00:00:00+09:00")+interval;
 return {...previous,stage,due,last:now,reviews:(previous.reviews||0)+1,mistakes:(previous.mistakes||0)+(grade===0?1:0),wrong:grade===0};
}
export function queueFor(cards,progress,level,count=10,mode='daily',now=Date.now()){
 const eligible=cards.filter(c=>c.meaning&&c.level===level);
 if(mode==='wrong')return eligible.filter(c=>progress[c.id]?.wrong).sort((a,b)=>(progress[a.id].last||0)-(progress[b.id].last||0)).slice(0,count);
 if(mode==='saved')return eligible.filter(c=>progress[c.id]?.bookmarked).slice(0,count);
 const due=eligible.filter(c=>progress[c.id]?.reviews&&progress[c.id].due<=now).sort((a,b)=>progress[a.id].due-progress[b.id].due);
 if(mode==='review')return due.slice(0,count);
 const freshK=eligible.filter(c=>c.kind==='kanji'&&!progress[c.id]?.reviews),freshV=eligible.filter(c=>c.kind==='vocab'&&!progress[c.id]?.reviews);
 const fresh=[];while(freshK.length||freshV.length){if(freshK.length)fresh.push(freshK.shift());if(freshV.length)fresh.push(freshV.shift());}
 const recall=eligible.filter(c=>progress[c.id]?.reviews&&!progress[c.id]?.wrong&&progress[c.id].due>now&&progress[c.id].last<now-12*3600000).sort((a,b)=>progress[a.id].last-progress[b.id].last).slice(0,Math.max(1,Math.floor(count/5)));
 return [...due,...fresh.slice(0,3),...recall,...fresh.slice(3)].slice(0,count);
}
export function quizOptions(card,cards,type='meaning',random=Math.random){
 const answer=type==='reading'?displayReading(card):card.meaning;
 const values=[...new Set(cards.filter(c=>c.id!==card.id&&c.level===card.level&&c.kind===card.kind).map(c=>type==='reading'?displayReading(c):c.meaning).filter(x=>x&&x!==answer))];
 const shuffled=values.map(v=>[random(),v]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 return [answer,...shuffled.slice(0,3)].map(v=>[random(),v]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
}
export function streakFor(days,today=dayKey()){
 let result=0;const cursor=new Date(today+'T00:00:00Z');if(!days[today])cursor.setUTCDate(cursor.getUTCDate()-1);
 while(days[cursor.toISOString().slice(0,10)]){result++;cursor.setUTCDate(cursor.getUTCDate()-1);}return result;
}
export function toHiragana(value){return String(value||'').normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/[\s.\-・、,]/g,'').trim();}
export function meaningAliases(value){return String(value||'').split(/[·;,\/]/).map(x=>x.replace(/\([^)]*\)/g,'').replace(/의 겸양어/g,'').replace(/[\s.,!?。~]/g,'').trim()).filter(Boolean);}
export function checkTyped(card,reading,meaning){const readings=card.reading?[card.reading]:[...card.on||[],...card.kun||[]];const accepted=meaningAliases(card.meaning);return {reading:readings.map(toHiragana).includes(toHiragana(reading))&&!!reading.trim(),meaning:accepted.includes(meaningAliases(meaning).join(''))||meaningAliases(meaning).some(x=>accepted.includes(x)),acceptedReadings:[...new Set(readings.map(toHiragana))],acceptedMeanings:accepted};}
