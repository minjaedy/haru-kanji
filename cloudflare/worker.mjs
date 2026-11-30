import {timingSafeEqual} from 'node:crypto';
import {accessToken} from './firebase.js';
import {normalizeState,validateAction,reduceAction} from '../lib/state.mjs';
import allIds from './card-ids.json' with {type:'json'};
const ids=new Set(allIds);
export function authorized(header,key){if(!key||!header?.startsWith('Bearer '))return false;const a=Buffer.from(header.slice(7)),b=Buffer.from(key);return a.length===b.length&&timingSafeEqual(a,b);}
async function db(env,method='GET',state,etag){
 const token=await accessToken(env);return fetch(env.FIREBASE_URL+'/learning/main.json',{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...(method==='GET'?{'X-Firebase-ETag':'true'}:{}),...(etag?{'if-match':etag}:{})},...(state?{body:JSON.stringify(state)}:{})});
}
export async function read(env){const r=await db(env);if(!r.ok)throw Error('저장 서버에 연결하지 못했어요.');return {state:normalizeState(await r.json()),etag:r.headers.get('etag')};}
export async function commit(env,actions){for(let i=0;i<8;i++){const {state,etag}=await read(env);const next=actions.reduce(reduceAction,state);const r=await db(env,'PUT',next,etag);if(r.status===412)continue;if(!r.ok)throw Error('진도를 저장하지 못했어요.');return next;}throw Error('다른 기기에서 저장 중이에요. 다시 시도해 주세요.');}
export async function handle(request,env,store={read,commit}){
 const url=new URL(request.url),origin=request.headers.get('origin');
 const cors={'Access-Control-Allow-Origin':env.APP_ORIGIN,'Vary':'Origin','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Cache-Control':'no-store'};
 const json=(x,status=200)=>Response.json(x,{status,headers:cors});
 if(url.pathname==='/health')return Response.json({ok:true,app:'haru-kanji'});
 if(origin!==env.APP_ORIGIN)return json({error:'허용되지 않은 요청이에요.'},403);
 if(url.pathname!=='/study')return json({error:'Not found'},404);
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(!authorized(request.headers.get('authorization'),env.LEARNING_KEY))return json({error:'개인 연결 링크를 확인해 주세요.'},401);
 try{
  if(request.method==='GET')return json((await store.read(env)).state);
  if(request.method!=='POST')return json({error:'Method not allowed'},405);
  const raw=await request.text();if(raw.length>131072)return json({error:'한 번에 저장할 수 있는 양을 초과했어요.'},413);
  let body;try{body=JSON.parse(raw);}catch{return json({error:'잘못된 저장 요청이에요.'},400);}
  if(!Array.isArray(body?.actions)||!body.actions.length||body.actions.length>50||!body.actions.every(a=>validateAction(a,ids)))return json({error:'학습 기록 형식을 확인해 주세요.'},400);
  // Sequence ordering matters to replay protection, including in a single batch.
  const seq={};for(const a of body.actions){if(seq[a.device]>=a.seq)return json({error:'저장 순서가 올바르지 않아요.'},400);seq[a.device]=a.seq;}
  return json(await store.commit(env,body.actions));
 }catch{return json({error:'진도 서버와 연결이 원활하지 않아요. 기기에 저장해 둔 뒤 다시 시도해 주세요.'},503);}
}
export default {fetch:handle};
