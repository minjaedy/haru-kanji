import fs from 'node:fs/promises';import sharp from 'sharp';
await fs.mkdir('public/icons',{recursive:true});
for(const [name,size] of [['icon-192',192],['icon-512',512],['apple-180',180]])await sharp('public/favicon.svg').resize(size,size).png().toFile(`public/icons/${name}.png`);
await sharp({create:{width:512,height:512,channels:4,background:'#5251c8'}}).composite([{input:await sharp('public/favicon.svg').resize(360,360).png().toBuffer(),gravity:'center'}]).png().toFile('public/icons/maskable-512.png');
