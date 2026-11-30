import test from 'node:test';import assert from 'node:assert/strict';
import {applyPending,emptyState} from '../lib/state.mjs';
let data=new Map();
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},configurable:true});
Object.defineProperty(globalThis,'navigator',{value:{onLine:true},configurable:true});
test('local study persists immediately and reload rehydrates it without login',async()=>{
 const m=await import('../src/sync.mjs?first');m.enqueue({type:'review',cardId:'k-日',grade:1});m.enqueue({type:'bookmark',cardId:'k-日',value:true});
 assert.ok(data.get('haru-kanji-sync-v1'));const reload=await import('../src/sync.mjs?reload');assert.equal(reload.current().progress['k-日'].reviews,1);assert.equal(reload.current().progress['k-日'].bookmarked,true);assert.equal(reload.current().sync,'local');assert.equal(reload.exportData().key,undefined);
});
test('queued local work uploads once, failed upload remains queued, retry merges server',async()=>{
 const m=await import('../src/sync.mjs?cloud');let server=emptyState(),fail=false;
 globalThis.fetch=async(url,init)=>{if(fail)throw Error('offline');if(init.method==='POST')server=applyPending(server,JSON.parse(init.body).actions);return Response.json(server);};
 await m.connect('x'.repeat(43));assert.equal(m.current().sync,'saved');assert.equal(server.progress['k-日'].reviews,1);assert.equal(JSON.parse(data.get('haru-kanji-sync-v1')).pending.length,0);
 navigator.onLine=false;m.enqueue({type:'review',cardId:'k-月',grade:0});assert.equal(m.current().sync,'offline');assert.equal(m.current().progress['k-月'].reviews,1);
 navigator.onLine=true;fail=true;await m.flush();assert.equal(JSON.parse(data.get('haru-kanji-sync-v1')).pending.length,1);
 fail=false;await m.flush();await m.flush();assert.equal(server.progress['k-月'].reviews,1);assert.equal(JSON.parse(data.get('haru-kanji-sync-v1')).pending.length,0);
});
test('JSON backup import merges old Sites data without publishing connection keys',async()=>{
 const m=await import('../src/sync.mjs?import');navigator.onLine=false;
 await m.importData({app:'haru-kanji',version:1,preferences:{level:'N5',goal:'N1',daily:10,reading:true},progress:{'k-山':{stage:2,last:Date.now(),due:Date.now()+100000,reviews:2,mistakes:0}},days:{'2026-11-29':5}},new Set(['k-山']));
 assert.equal(m.current().progress['k-山'].stage,2);assert.equal(m.current().days['2026-11-29'],5);assert.ok(!JSON.stringify(m.exportData()).includes('x'.repeat(43)));
 await assert.rejects(()=>m.importData({app:'other'},new Set()));
});
