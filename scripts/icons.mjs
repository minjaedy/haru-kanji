import fs from 'node:fs/promises';import sharp from 'sharp';
await fs.mkdir('public/icons',{recursive:true});
for(const [name,size] of [['icon-192',192],['icon-512',512],['apple-180',180]])await sharp('public/favicon.svg').resize(size,size).png().toFile(`public/icons/${name}.png`);
await sharp({create:{width:512,height:512,channels:4,background:'#5251c8'}}).composite([{input:await sharp('public/favicon.svg').resize(360,360).png().toBuffer(),gravity:'center'}]).png().toFile('public/icons/maskable-512.png');
// Opaque square install icons let each OS apply its own rounded mask.
// Versioned paths also avoid reusing a stale web-clip icon from an earlier visit.
for(const [name,size] of [['app-192-v2',192],['app-512-v2',512],['apple-152-v2',152],['apple-167-v2',167],['apple-180-v2',180]]) {
 await sharp('public/favicon.svg').resize(size,size).flatten({background:'#5251c8'}).png().toFile(`public/icons/${name}.png`);
}
await fs.copyFile('public/icons/apple-180-v2.png','public/apple-touch-icon.png');
await sharp('public/favicon.svg').resize(32,32).png().toFile('public/icons/favicon-32-v2.png');
