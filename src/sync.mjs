import {emptyState,normalizeState,snapshot,reduceAction,applyPending,validateAction} from '../lib/state.mjs';
export const API='https://haru-kanji-service.couple-private-push.workers.dev';
const STORAGE='haru-kanji-sync-v1';
let saved;try{saved=JSON.parse(localStorage.getItem(STORAGE)||'null');}catch{}
let box=saved||{key:'',device:'d-'+crypto.randomUUID(),seq:0,base:emptyState(),pending:[]};
box.base=normalizeState(box.base);box.pending??=[];
let status=box.key?'connecting':'local',busy=false,started=false;
const listeners=new Set();
export const connected=()=>!!box.key;
export function current(){return {...snapshot(applyPending(box.base,box.pending)),sync:status};}
function emit(){for(const l of listeners)l(current());}
function persist(){localStorage.setItem(STORAGE,JSON.stringify(box));}
export function subscribe(listener){listeners.add(listener);listener(current());return()=>{listeners.delete(listener);};}
async function api(method,actions,key=box.key){const r=await fetch(API+'/study',{method,headers:{Authorization:'Bearer '+key,...(actions?{'Content-Type':'application/json'}:{})},...(actions?{body:JSON.stringify({actions})}:{}),cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok){if(r.status===401)throw Error('개인 연결 링크가 올바르지 않아요.');throw Error('서버에 연결하지 못했어요.');}return normalizeState(await r.json());}
export function enqueue(action){const a={...action,device:box.device,seq:++box.seq,at:Date.now()};box.pending.push(a);try{persist();}catch{status='storage-full';emit();throw Error('기기 저장 공간이 부족해요. 기록을 내려받아 보관해 주세요.');}emit();void flush();}
export async function flush(){
 if(busy||!box.key)return;if(!navigator.onLine){status='offline';emit();return;}busy=true;status=box.pending.length?'saving':'connecting';emit();
 try{
  while(box.pending.length){const batch=box.pending.slice(0,50);const state=await api('POST',batch);box.base=state;box.pending.splice(0,batch.length);persist();emit();}
  const state=await api('GET');box.base=state;persist();status='saved';
 }catch{status='offline';}finally{busy=false;emit();}
}
export async function connect(value){
 let key=value.trim();try{const u=new URL(key);key=new URLSearchParams(u.hash.slice(1)).get('connect')||'';}catch{}
 if(!/^[\w-]{43}$/.test(key))throw Error('개인 연결 링크를 붙여 넣어 주세요.');
 if(busy)throw Error('진도 저장이 끝난 뒤 다시 연결해 주세요.');
 const state=await api('GET',undefined,key);
 if(box.key&&box.key!==key)throw Error('이미 다른 학습 공간에 연결되어 있어요.');
 box.key=key;box.base=state;persist();emit();await flush();
}
export function connectionLink(){return location.origin+import.meta.env.BASE_URL+'#connect='+box.key;}
export function exportData(){return {app:'haru-kanji',version:1,exportedAt:new Date().toISOString(),...current()};}
export async function importData(data,ids){
 if(data?.app!=='haru-kanji'||data.version!==1||!data.progress||typeof data.progress!=='object'||Array.isArray(data.progress))throw Error('하루한자 학습 기록 파일을 선택해 주세요.');
 const actions=[{type:'preferences',value:data.preferences},...Object.entries(data.progress).map(([cardId,value])=>({type:'restore',cardId,value})),{type:'history',value:data.days||{}}];
 if(actions.length>12002||!actions.every(a=>validateAction({...a,device:box.device,seq:box.seq+1,at:Date.now()},ids)))throw Error('기록 파일의 내용이 올바르지 않아요.');
 for(const action of actions)box.pending.push({...action,device:box.device,seq:++box.seq,at:Date.now()});persist();emit();void flush();
}
export function startSync(){if(started)return;started=true;const params=new URLSearchParams(location.hash.slice(1));const key=params.get('connect');if(key){history.replaceState(null,'',location.pathname+location.search);void connect(key).catch(e=>{status='link-error';emit();window.dispatchEvent(new CustomEvent('haru-sync-error',{detail:e.message}));});}else void flush();window.addEventListener('online',()=>void flush());window.addEventListener('focus',()=>void flush());setInterval(()=>{if(document.visibilityState==='visible')void flush();},15000);}
