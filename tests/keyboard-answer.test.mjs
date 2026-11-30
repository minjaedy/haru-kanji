import test from 'node:test';
import assert from 'node:assert/strict';
import {viewportFrame, bindViewport} from '../lib/viewport.mjs';
import {checkKnownAnswer} from '../lib/known-answer.mjs';
import {testOptions} from '../lib/random-test.mjs';

test('reading and selected meaning are graded independently', () => {
  const card = {kind: 'kanji', text: '一', on: ['イチ', 'イツ'], kun: ['ひと', 'ひと.つ'], meaning: '하나 · 한'};
  assert.equal(checkKnownAnswer(card, 'いち', card.meaning).reading, true);
  assert.equal(checkKnownAnswer(card, 'ひとつ', card.meaning).reading, true);
  assert.equal(checkKnownAnswer(card, 'イチ', card.meaning).reading, true);
  assert.equal(checkKnownAnswer(card, 'いち', '하나').meaning, false);
  assert.equal(checkKnownAnswer(card, 'いち', '하나 · 다른 뜻').meaning, false);
  assert.equal(checkKnownAnswer(card, '', card.meaning).reading, false);
  assert.equal(checkKnownAnswer(card, 'に', card.meaning).reading, false);
  assert.equal(checkKnownAnswer(card, 'に', card.meaning).meaning, true);
  assert.equal(checkKnownAnswer({reading:'ひとり',meaning:'한 사람'}, 'ひとり', '한 사람').reading, true);
});

test('meaning choices include exactly one answer without overlapping synonyms', () => {
  const card = {text:'一',level:'N5',kind:'kanji',meaning:'하나 · 한'};
  const cards = [card, ...['하나','한 · 첫째','둘','셋','넷','다섯'].map((meaning,i)=>({...card,text:String(i),meaning}))];
  const choices = testOptions(card,cards,'meaning');
  assert.equal(choices.length,4);
  assert.equal(choices.filter(choice=>checkKnownAnswer(card,'',choice).meaning).length,1);
  assert.ok(!choices.includes('하나') && !choices.includes('한 · 첫째'));
});

test('visible frame tracks iPhone keyboard panning, closing, and rotation', () => {
  assert.deepEqual(viewportFrame({height:390,width:390,offsetTop:85,offsetLeft:0,scale:1},390,844),{height:390,width:390,top:85,left:0});
  assert.deepEqual(viewportFrame({height:844,width:390,offsetTop:0,scale:1},390,844),{height:844,width:390,top:0,left:0});
  assert.deepEqual(viewportFrame({height:190,width:844,offsetTop:48,scale:1},844,390),{height:190,width:844,top:48,left:0});
  assert.deepEqual(viewportFrame(null,390,844),{height:844,width:390,top:0,left:0});
  assert.deepEqual(viewportFrame({height:0,offsetTop:-4},390,844),{height:844,width:390,top:0,left:0});
});

test('pinch zoom is not counteracted by shrinking the app again', () => {
  assert.deepEqual(viewportFrame({height:200,width:195,offsetTop:80,scale:2},390,844),{height:844,width:390,top:0,left:0});
});

function environment() {
  const viewport = Object.assign(new EventTarget(),{height:844,width:390,offsetTop:0,offsetLeft:0,scale:1});
  const styles = new Map([['--visible-height','99px']]), frames = new Map();
  let next = 0;
  const win = Object.assign(new EventTarget(),{visualViewport:viewport,innerHeight:844,innerWidth:390,
    requestAnimationFrame:fn=>{frames.set(++next,fn);return next;},cancelAnimationFrame:id=>frames.delete(id)});
  const doc = Object.assign(new EventTarget(),{activeElement:null,documentElement:{style:{
    getPropertyValue:name=>styles.get(name)||'',setProperty:(name,value)=>styles.set(name,value),removeProperty:name=>styles.delete(name)}}});
  return {win,doc,viewport,styles,frames,tick(){const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn());}};
}

test('resize and scroll update together; keyboard close and orientation restore; cleanup removes listeners', () => {
  const env = environment(), cleanup = bindViewport(env.win,env.doc);
  assert.equal(env.styles.get('--visible-height'),'844px');
  env.viewport.height=390;env.viewport.offsetTop=85;
  env.viewport.dispatchEvent(new Event('resize'));env.viewport.dispatchEvent(new Event('scroll'));
  assert.equal(env.frames.size,1);env.tick();
  assert.equal(env.styles.get('--visible-height'),'390px');
  assert.equal(env.styles.get('--visible-top'),'85px');
  env.viewport.height=844;env.viewport.offsetTop=0;
  env.viewport.dispatchEvent(new Event('resize'));env.tick();
  assert.equal(env.styles.get('--visible-height'),'844px');assert.equal(env.styles.get('--visible-top'),'0px');
  env.viewport.width=844;env.viewport.height=390;
  env.win.dispatchEvent(new Event('orientationchange'));env.tick();
  assert.equal(env.styles.get('--visible-width'),'844px');
  env.doc.dispatchEvent(new Event('focusin'));
  cleanup();assert.equal(env.frames.size,0);
  assert.equal(env.styles.get('--visible-height'),'99px');assert.equal(env.styles.has('--visible-top'),false);
  env.viewport.dispatchEvent(new Event('scroll'));env.win.dispatchEvent(new Event('resize'));env.doc.dispatchEvent(new Event('focusin'));
  assert.equal(env.frames.size,0);
});

test('resizing reveals the input inside its scroller; manual scrolling is not overridden', () => {
  const env=environment(),scroller={scrollTop:0,getBoundingClientRect:()=>({top:40,bottom:390})};
  env.doc.activeElement={matches:()=>true,closest:()=>scroller,getBoundingClientRect:()=>({top:400,bottom:450})};
  const cleanup=bindViewport(env.win,env.doc);
  env.viewport.dispatchEvent(new Event('resize'));env.tick();
  assert.equal(scroller.scrollTop,76);
  env.viewport.dispatchEvent(new Event('scroll'));env.tick();
  assert.equal(scroller.scrollTop,76);
  cleanup();
});

test('the mobile content scroller reveals an input above the keyboard, not the layout bottom', () => {
  const env=environment(),scroller={scrollTop:0,getBoundingClientRect:()=>({top:0,bottom:780})};
  env.viewport.height=390;
  env.doc.activeElement={matches:()=>true,closest:()=>scroller,getBoundingClientRect:()=>({top:400,bottom:450})};
  const cleanup=bindViewport(env.win,env.doc);
  env.viewport.dispatchEvent(new Event('resize'));env.tick();
  assert.equal(scroller.scrollTop,76);
  cleanup();
});
