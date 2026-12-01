import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('public/theme.js','utf8'), key='haru-kanji-theme-v1';
class DetailEvent extends Event {constructor(type,options={}){super(type);this.detail=options.detail;}}
function boot({dark=false,saved=null,unavailable=false}={}) {
  const store=new Map([['haru-kanji-sync-v1','existing progress']]);
  if(saved!==null)store.set(key,saved);
  const media=Object.assign(new EventTarget(),{matches:dark});
  const root={dataset:{},style:{}};
  let bar='';
  const document={documentElement:root,querySelector:()=>({setAttribute:(_,v)=>bar=v})};
  const window=Object.assign(new EventTarget(),{matchMedia:()=>media});
  const localStorage={getItem:k=>{if(unavailable)throw Error('unavailable');return store.get(k)||null;},setItem:(k,v)=>{if(unavailable)throw Error('full');store.set(k,v);}};
  vm.runInNewContext(source,{window,document,localStorage,CustomEvent:DetailEvent});
  return {root,store,media,window,get bar(){return bar;},select:value=>window.dispatchEvent(new DetailEvent('haru-theme-select',{detail:value})),system:value=>{media.matches=value;media.dispatchEvent(new Event('change'));}};
}

test('first paint follows the system, including native controls and browser bar',()=>{
  const app=boot({dark:true});
  assert.equal(app.root.dataset.theme,'dark');assert.equal(app.root.dataset.themePreference,'system');
  assert.equal(app.root.style.colorScheme,'dark');assert.equal(app.bar,'#17151f');
  app.system(false);assert.equal(app.root.dataset.theme,'light');assert.equal(app.bar,'#f8f8fc');
});

test('explicit choices persist, override the system, and leave study progress intact',()=>{
  const app=boot({dark:false});app.select('dark');
  assert.equal(app.root.dataset.theme,'dark');assert.equal(app.store.get(key),'dark');
  app.system(false);assert.equal(app.root.dataset.theme,'dark');
  assert.equal(boot({saved:app.store.get(key),dark:false}).root.dataset.theme,'dark');
  app.select('light');app.system(true);assert.equal(app.root.dataset.theme,'light');
  app.select('system');assert.equal(app.root.dataset.theme,'dark');
  assert.equal(app.store.get('haru-kanji-sync-v1'),'existing progress');
});

test('corrupt or blocked storage falls back safely; in-memory switching still works',()=>{
  assert.equal(boot({saved:'invalid',dark:true}).root.dataset.theme,'dark');
  const app=boot({dark:true,unavailable:true});app.select('light');
  assert.equal(app.root.dataset.theme,'light');assert.equal(app.root.dataset.themePreference,'light');
});

test('other tabs update appearance without reacting to study-record writes',()=>{
  const app=boot();app.select('light');
  const event=new Event('storage');event.key=key;event.newValue='dark';app.window.dispatchEvent(event);
  assert.equal(app.root.dataset.theme,'dark');
  const progress=new Event('storage');progress.key='haru-kanji-sync-v1';progress.newValue='{}';app.window.dispatchEvent(progress);
  assert.equal(app.root.dataset.theme,'dark');
  const clear=new Event('storage');clear.key=null;clear.newValue=null;app.window.dispatchEvent(clear);
  assert.equal(app.root.dataset.themePreference,'system');assert.equal(app.root.dataset.theme,'light');
});

test('dark text, buttons and feedback retain readable contrast',()=>{
  const luminance=hex=>{const rgb=hex.match(/[\da-f]{2}/gi).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
  for(const [text,bg] of [['eee9f5','211d2b'],['b5a9c4','2b2537'],['21172f','b9a2ef'],['a8d9bd','20352e'],['efb4c1','3b2631']]) {
    const [a,b]=[luminance(text),luminance(bg)].sort((a,b)=>b-a);
    assert.ok((a+.05)/(b+.05)>=4.5,`${text} on ${bg}`);
  }
});
