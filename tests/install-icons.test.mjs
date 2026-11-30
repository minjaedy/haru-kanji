import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import sharp from 'sharp';

test('install manifest and Apple links resolve to valid PNGs inside this app', async () => {
  const manifest=JSON.parse(await fs.readFile('public/manifest.webmanifest','utf8'));
  assert.equal(manifest.id,'/haru-kanji/');
  assert.equal(manifest.scope,'/haru-kanji/');
  const html=await fs.readFile('index.html','utf8');
  const apple=[...html.matchAll(/<link rel="apple-touch-icon" sizes="(\d+)x\d+" href="%BASE_URL%([^"]+)"/g)];
  assert.equal(apple.length,3);
  for(const [path,size,opaque] of [
    ...manifest.icons.map(icon=>[icon.src,Number(icon.sizes.split('x')[0]),icon.purpose==='any']),
    ...apple.map(([,size,path])=>[path,Number(size),true]),
    ['apple-touch-icon.png',180,true],['icons/favicon-32-v2.png',32,false],
  ]) {
    const image=sharp('public/'+path),meta=await image.metadata();
    assert.equal(meta.format,'png',path);assert.equal(meta.width,size,path);assert.equal(meta.height,size,path);
    if(opaque) assert.equal((await image.stats()).isOpaque,true,path+' must have an opaque install background');
  }
});
