import {emptyState,normalizeState,snapshot,reduceAction,applyPending,validateAction} from '../lib/state.mjs';
// Preserve the previous key and fold queued local work into the snapshot.
const STORAGE='haru-kanji-sync-v1';
let saved;try{saved=JSON.parse(localStorage.getItem(STORAGE)||'null');}catch{}
let box={device:saved?.device||'d-'+crypto.randomUUID(),seq:saved?.seq||0,base:applyPending(normalizeState(saved?.base||emptyState()),saved?.pending||[]),pending:[]};
let status='local',started=false;const listeners=new Set();
export function current(){return {...snapshot(box.base),sync:status};}
function emit(){for(const listener of listeners)listener(current());}
function persist(){try{localStorage.setItem(STORAGE,JSON.stringify(box));status='local';}catch{status='storage-full';throw Error('기기 저장 공간이 부족해요. 기록을 내려받아 보관해 주세요.');}}
export function subscribe(listener){listeners.add(listener);listener(current());return()=>{listeners.delete(listener);};}
export function enqueue(action){box.base=reduceAction(box.base,{...action,device:box.device,seq:++box.seq,at:Date.now()});try{persist();}finally{emit();}}
export async function flush(){try{persist();}finally{emit();}}
export function exportData(){return {app:'haru-kanji',version:1,exportedAt:new Date().toISOString(),...snapshot(box.base)};}
export async function importData(data,ids){
 if(data?.app!=='haru-kanji'||data.version!==1||!data.progress||typeof data.progress!=='object'||Array.isArray(data.progress))throw Error('하루한자 학습 기록 파일을 선택해 주세요.');
 const actions=[{type:'preferences',value:data.preferences},...Object.entries(data.progress).map(([cardId,value])=>({type:'restore',cardId,value})),{type:'history',value:data.days||{}}];
 if(actions.length>12002||!actions.every(a=>validateAction({...a,device:box.device,seq:box.seq+1,at:Date.now()},ids)))throw Error('기록 파일의 내용이 올바르지 않아요.');
 for(const action of actions)box.base=reduceAction(box.base,{...action,device:box.device,seq:++box.seq,at:Date.now()});try{persist();}finally{emit();}
}
export function startSync(){
 if(started)return;started=true;
 if(new URLSearchParams(location.hash.slice(1)).has('connect'))history.replaceState(null,'',location.pathname+location.search);
 try{persist();}catch(e){window.dispatchEvent(new CustomEvent('haru-sync-error',{detail:e.message}));}emit();
 window.addEventListener('storage',e=>{if(e.key!==STORAGE||!e.newValue)return;try{const s=JSON.parse(e.newValue);box={device:s.device,seq:s.seq,base:normalizeState(s.base),pending:[]};status='local';emit();}catch{}});
}
