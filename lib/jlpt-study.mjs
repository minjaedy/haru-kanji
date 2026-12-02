import {grammar,orderQuestions,textQuestions,examVocabulary} from './curriculum.mjs';
import {readingQuestions} from './reading-course.mjs';
import {queueFor,dayKey,LEVELS} from './study.mjs';
import {createQuestion,examReadingOptions} from './questions.mjs';
export const curriculum=[...grammar,...orderQuestions,...textQuestions,...readingQuestions,...examVocabulary];
export const subjects={vocab:'한자·어휘',grammar:'문법',reading:'독해'};
export const types={form:'문법 형식',order:'문장 배열',text:'문장·문맥',short:'단문',medium:'중문',long:'장문',thematic:'주장 이해',information:'정보 검색',integrated:'통합 이해',reading:'한자 읽기',meaning:'뜻 확인',context:'문맥 어휘',paraphrase:'유의 표현',orthography:'표기',usage:'용법',formation:'어휘 형성'};
export const examMinutes={N5:60,N4:80,N3:100,N2:105,N1:110};
export function shuffle(items,random=Math.random){const out=[...items];for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
export function cardQuestion(card,cards,random=Math.random){const q=createQuestion(card,cards,random);return {id:card.id,level:card.level,subject:'vocab',type:q.type,title:card.text,prompt:card.text,options:q.options,answer:q.answer,meaning:card.meaning,explanation:q.type==='reading'?`${card.text}는 ${q.answer}로 읽어요. 뜻은 「${card.meaning}」예요.`:`${card.text}의 뜻은 「${card.meaning}」예요.`,card};}
export function courseQueue(items,progress,count,now=Date.now(),reviewOnly=false){
 const due=items.filter(q=>progress[q.id]?.reviews&&progress[q.id].due<=now).sort((a,b)=>progress[a.id].due-progress[b.id].due);
 if(reviewOnly)return due.slice(0,count);
 const fresh=items.filter(q=>!progress[q.id]?.reviews);
 const recall=items.filter(q=>progress[q.id]?.reviews&&!progress[q.id].wrong&&progress[q.id].due>now&&dayKey(progress[q.id].last)!==dayKey(now)).sort((a,b)=>progress[a.id].last-progress[b.id].last).slice(0,Math.max(1,Math.floor(count/5)));
 return [...due,...fresh.slice(0,2),...recall,...fresh.slice(2)].slice(0,count);
}
export function buildPractice({cards,progress={},level='N5',count=10,mode='daily',onlyIds,now=Date.now(),random=Math.random}){
 const bank=curriculum.filter(q=>q.level===level);
 if(onlyIds)return curriculum.filter(q=>onlyIds.includes(q.id)).map(q=>({...q,options:shuffle(q.options,random)}));
 const gs=bank.filter(q=>q.subject==='grammar'),rs=bank.filter(q=>q.subject==='reading');
 let result=[];
 if(mode==='grammar'||mode==='reading')result=courseQueue(mode==='grammar'?gs:rs,progress,count,now);
 else if(mode==='review')result=courseQueue(bank,progress,count,now,true);
 else{
  const rn=Math.max(1,Math.floor(count/5)),gn=Math.max(1,Math.floor(count*0.3)),vn=count-rn-gn;
  const vs=queueFor(cards,progress,level,vn,'daily',now).map(c=>cardQuestion(c,cards,random));
  result=[...vs,...courseQueue(gs,progress,gn,now),...courseQueue(rs,progress,rn,now)];
  // Interleave subjects, retaining the due/fresh order within each subject.
  const buckets=['vocab','grammar','reading'].map(s=>result.filter(q=>q.subject===s));result=[];
  while(buckets.some(b=>b.length))for(const b of buckets)if(b.length)result.push(b.shift());
 }
 return result.map(q=>({...q,options:shuffle(q.options,random)}));
}
export function buildMock(cards,level,count=30,random=Math.random){
 if(!LEVELS.includes(level)||![30,50].includes(count))throw Error('모의고사 설정을 확인해 주세요.');
 const bank=curriculum.filter(q=>q.level===level),vn=count===30?10:20,gn=count===30?12:20,rn=count-vn-gn;
 const lexical=bank.filter(q=>q.subject==='vocab');
 const seen=new Set();
 const words=shuffle(cards.filter(c=>c.level===level&&c.kind==='vocab'&&/[\p{Script=Han}]/u.test(c.text)),random).filter(c=>{if(seen.has(c.text))return false;seen.add(c.text);return true;}).slice(0,vn-lexical.length).map(c=>({...cardQuestion(c,cards,random),options:examReadingOptions(c,cards,random)}));
 const gtypes=['form','order','text'];const gb=gtypes.map(t=>shuffle(bank.filter(q=>q.subject==='grammar'&&q.type===t),random));
 const grammars=[...gb[0].slice(0,gn-4),...gb[1].slice(0,2),...gb[2].slice(0,2)];
 // Select whole passages; rotate types so long/integrated reading is not silently omitted.
 const readings=bank.filter(q=>q.subject==='reading'),pids=[...new Set(readings.map(q=>q.passageId))];
 const shuffled=shuffle(pids,random);
 const required=level==='N1'||level==='N2'?['thematic','information']:level==='N3'?['long','information']:['information'];
 const first=required.map(t=>shuffled.find(id=>readings.find(q=>q.passageId===id).type===t)).filter(Boolean);
 const chosen=[...first,...shuffled.filter(id=>!first.includes(id))].slice(0,rn/2);
 const result=[...lexical,...words,...grammars,...chosen.flatMap(id=>readings.filter(q=>q.passageId===id))];
 if(result.length!==count)throw Error('이 급수의 문제를 충분히 준비하지 못했어요.');
 return result.map(q=>({...q,options:shuffle(q.options,random)}));
}
export function resultsFor(questions,answers){return Object.entries(subjects).map(([id,label])=>{const qs=questions.filter(q=>q.subject===id);return {id,label,total:qs.length,correct:qs.filter(q=>answers[q.id]===q.answer).length};}).filter(x=>x.total);}
// Unanswered exam items remain fresh. They still count as incorrect in the result,
// but must not complete the daily goal or pretend the learner studied them.
export function reviewsFor(questions,answers,reviewed=[]){return questions.filter(q=>Object.hasOwn(answers,q.id)&&!reviewed.includes(q.id)).map(q=>({question:q,grade:answers[q.id]===q.answer?1:0}));}
export const RUN_KEY='haru-jlpt-run-v1';
// Bump when authored prompts/answers change: an old answer must not be graded
// against a revised question. This does not change completed SRS progress.
export const CONTENT_REVISION='2026-12-02-editorial-1';
export function encodeRun(run){return JSON.stringify({...run,contentRevision:CONTENT_REVISION,questions:run.questions.map(q=>({id:q.id,options:q.options}))});}
export function restoreRun(raw,cards){
 try{const r=JSON.parse(raw);if(!r||r.contentRevision!==CONTENT_REVISION||!['daily','grammar','reading','review','mock'].includes(r.mode)||!LEVELS.includes(r.level)||!Array.isArray(r.questions)||!r.questions.length||r.questions.length>50||!Number.isFinite(r.startedAt)||r.startedAt>Date.now()+300000||!Number.isFinite(r.deadline)||r.deadline<0)return null;
  const byId=new Map([...curriculum,...cards].map(q=>[q.id,q]));
  const qs=r.questions.map(x=>{const base=byId.get(x.id);if(!base)throw Error();const q=base.subject?base:cardQuestion(base,cards);if(!Array.isArray(x.options)||x.options.length!==4||new Set(x.options).size!==4||!x.options.includes(q.answer)||x.options.some(v=>typeof v!=='string'||v.length>400))throw Error();if(base.subject&&x.options.some(v=>!base.options.includes(v)))throw Error();return {...q,options:x.options};});
  if(new Set(qs.map(q=>q.id)).size!==qs.length)return null;
  const answers={};for(const [id,v]of Object.entries(r.answers||{})){if(!qs.find(q=>q.id===id)?.options.includes(v))return null;answers[id]=v;}
  return {...r,questions:qs,answers,index:Math.max(0,Math.min(qs.length-1,Math.trunc(r.index)||0)),finished:!!r.finished,reviewed:Array.isArray(r.reviewed)?r.reviewed.filter(id=>qs.some(q=>q.id===id)):[],flags:Array.isArray(r.flags)?r.flags.filter(id=>qs.some(q=>q.id===id)):[]};
 }catch{return null;}
}
