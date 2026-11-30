import {schedule,dayKey,LEVELS} from './study.mjs';
export const preferences={level:'N5',goal:'N1',daily:10,reading:true};
export function emptyState(){return {version:1,preferences:{...preferences},progress:{},dayCards:{},days:{},devices:{},revision:0};}
export function normalizeState(s){return {...emptyState(),...s,preferences:{...preferences,...s?.preferences},progress:s?.progress||{},dayCards:s?.dayCards||{},days:s?.days||{},devices:s?.devices||{}};}
export function snapshot(state){const s=normalizeState(state),days={...s.days};for(const [day,cards] of Object.entries(s.dayCards))days[day]=Math.max(days[day]||0,Object.keys(cards).length);return {preferences:s.preferences,progress:s.progress,days,studiedToday:Object.keys(s.dayCards[dayKey()]||{})};}
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
export function validateAction(a,ids,now=Date.now()){
 if(!object(a)||!/^d-[a-f0-9-]{36}$/.test(a.device||'')||!Number.isSafeInteger(a.seq)||a.seq<1||!Number.isSafeInteger(a.at)||a.at<1577836800000||a.at>now+300000)return false;
 if(a.type==='preferences'){const p=a.value;return object(p)&&LEVELS.includes(p.level)&&p.goal==='N1'&&[6,10,16].includes(p.daily)&&typeof p.reading==='boolean';}
 if(a.type==='history')return object(a.value)&&Object.keys(a.value).length<=40000&&Object.entries(a.value).every(([k,v])=>/^20\d{2}-\d{2}-\d{2}$/.test(k)&&Number.isInteger(v)&&v>=0&&v<=12000);
 if(!ids.has(a.cardId))return false;
 if(a.type==='review')return [0,1,2].includes(a.grade);
 if(a.type==='bookmark')return typeof a.value==='boolean';
 if(a.type==='restore'){const p=a.value;return object(p)&&Object.keys(p).every(k=>['stage','due','last','reviews','mistakes','wrong','bookmarked','bookmarkAt'].includes(k))&&[p.stage??0].every(x=>Number.isInteger(x)&&x>=0&&x<=6)&&['due','last','reviews','mistakes','bookmarkAt'].every(k=>p[k]===undefined||Number.isSafeInteger(p[k])&&p[k]>=0&&p[k]<1e14)&&['wrong','bookmarked'].every(k=>p[k]===undefined||typeof p[k]==='boolean');}
 return false;
}
export function reduceAction(state,a){
 const s=normalizeState(structuredClone(state));if((s.devices[a.device]||0)>=a.seq)return s;
 if(!Object.hasOwn(s.devices,a.device)&&Object.keys(s.devices).length>=64)throw Error('연결 가능한 기기 수를 초과했어요.');
 if(a.type==='preferences'&&a.at>=(s.preferencesAt||0)){s.preferences={...preferences,level:a.value.level,daily:a.value.daily,reading:a.value.reading};s.preferencesAt=a.at;}
 else if(a.type==='history'){for(const [d,n]of Object.entries(a.value))s.days[d]=Math.max(s.days[d]||0,n);}
 else if(a.type==='bookmark'){const p=s.progress[a.cardId]||{};if(a.at>=(p.bookmarkAt||0))s.progress[a.cardId]={...p,bookmarked:a.value,bookmarkAt:a.at};}
 else if(a.type==='review'){
  const p=s.progress[a.cardId]||{};
  // A delayed offline answer must not rewind a newer answer from another device.
  if(a.at>=(p.last||0))s.progress[a.cardId]=schedule(p,a.grade,a.at);
  else s.progress[a.cardId]={...p,reviews:(p.reviews||0)+1,mistakes:(p.mistakes||0)+(a.grade===0?1:0)};
  (s.dayCards[dayKey(a.at)]??={})[a.cardId]=true;
 }else if(a.type==='restore'){
  const p=s.progress[a.cardId]||{},v=a.value;
  s.progress[a.cardId]=(v.last||0)>(p.last||0)?{...v,bookmarked:p.bookmarked??v.bookmarked,bookmarkAt:p.bookmarkAt??v.bookmarkAt??0}:{...v,...p};
 }
 s.devices[a.device]=a.seq;s.revision=(s.revision||0)+1;return s;
}
export function applyPending(state,pending){return pending.reduce(reduceAction,normalizeState(state));}
