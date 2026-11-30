import test from 'node:test';import assert from 'node:assert/strict';
import {emptyState} from '../lib/state.mjs';
const data=new Map(),key='haru-kanji-sync-v1';let fail=false,requests=0;
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>data.get(k)||null,setItem:(k,v)=>{if(fail)throw Error('quota');data.set(k,v);}},configurable:true});
globalThis.fetch=()=>{requests++;throw Error('Unexpected network request');};
test('local study persists immediately and reloads without any server',async()=>{
 const m=await import('../src/sync.mjs?first');m.enqueue({type:'review',cardId:'k-日',grade:1});m.enqueue({type:'bookmark',cardId:'k-日',value:true});await m.flush();
 const reload=await import('../src/sync.mjs?reload');assert.equal(reload.current().progress['k-日'].reviews,1);assert.equal(reload.current().progress['k-日'].bookmarked,true);assert.equal(reload.current().sync,'local');assert.equal(requests,0);
});
test('a fresh device starts empty and does not access another device progress',async()=>{
 const first=data.get(key);data.clear();const other=await import('../src/sync.mjs?other');assert.deepEqual(other.current().progress,{});other.enqueue({type:'review',cardId:'k-月',grade:1});assert.equal(other.current().progress['k-日'],undefined);data.set(key,first);
});
test('legacy queued reviews migrate once and old connection keys are removed',async()=>{
 data.set(key,JSON.stringify({key:'old-secret',device:'d-12345678-1234-1234-1234-123456789abc',seq:1,base:emptyState(),pending:[{type:'review',cardId:'k-一',grade:1,at:Date.now(),device:'d-12345678-1234-1234-1234-123456789abc',seq:1}]}));
 const m=await import('../src/sync.mjs?legacy');await m.flush();const again=await import('../src/sync.mjs?legacy-reload');
 assert.equal(again.current().progress['k-一'].reviews,1);assert.equal(JSON.parse(data.get(key)).pending.length,0);assert.ok(!data.get(key).includes('old-secret'));assert.equal(requests,0);
});
test('JSON backup import preserves existing progress and validates data',async()=>{
 const m=await import('../src/sync.mjs?backup');
 await m.importData({app:'haru-kanji',version:1,preferences:{level:'N5',goal:'N1',daily:10,reading:true},progress:{'k-山':{stage:2,last:Date.now(),due:Date.now()+100000,reviews:2,mistakes:0}},days:{'2026-11-29':5}},new Set(['k-山']));
 assert.equal(m.current().progress['k-山'].stage,2);assert.equal(m.current().progress['k-一'].reviews,1);assert.equal(m.current().days['2026-11-29'],5);assert.equal(m.exportData().key,undefined);
 await assert.rejects(()=>m.importData({app:'other'},new Set()));
});
test('storage failure is visible and in-memory progress can still be exported',async()=>{
 const m=await import('../src/sync.mjs?quota');fail=true;assert.throws(()=>m.enqueue({type:'review',cardId:'k-水',grade:1}),/저장 공간/);assert.equal(m.current().sync,'storage-full');assert.equal(m.exportData().progress['k-水'].reviews,1);fail=false;await m.flush();assert.equal(m.current().sync,'local');
});
