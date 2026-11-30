import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
const account='06bada574d14a5e1d912f35b4645f695',email='kmj843337@gmail.com';
const profile=process.env.HARU_CF_PROFILE||path.join(process.env.APPDATA,'xdg.config/.wrangler/config/coollife-personal.toml');
let config=fs.readFileSync(profile,'utf8');
const get=k=>config.match(new RegExp('^'+k+' = "([^"\\n]+)"','m'))?.[1];
let token=get('oauth_token');
if(!token)throw Error('Isolated personal OAuth login is missing. No fallback to default credentials.');
if(Date.parse(get('expiration_time'))<Date.now()+120000){
 const r=await fetch('https://dash.cloudflare.com/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:get('refresh_token'),client_id:'54d11594-84e4-41aa-b438-e81b8fa78ee7'})});
 if(!r.ok)throw Error('Personal Cloudflare login expired. Login again with the personal Gmail.');
 const data=await r.json();token=data.access_token;
 for(const [k,v]of Object.entries({oauth_token:token,refresh_token:data.refresh_token||get('refresh_token'),expiration_time:new Date(Date.now()+data.expires_in*1000).toISOString()}))config=config.replace(new RegExp('^'+k+' = .*','m'),k+' = '+JSON.stringify(v));fs.writeFileSync(profile,config);
}
async function api(p){const r=await fetch('https://api.cloudflare.com/client/v4'+p,{headers:{Authorization:'Bearer '+token}});const d=await r.json();if(!r.ok||!d.success)throw Error('Cannot verify personal Cloudflare identity');return d.result;}
const user=await api('/user');if(user.email!==email)throw Error('Wrong Cloudflare user. Deployment stopped.');
const accounts=await api('/accounts');if(!accounts.some(a=>a.id===account))throw Error('Personal Cloudflare account unavailable.');
console.log('Verified personal Cloudflare: '+user.email+' | '+account);
if(process.argv[2]==='deploy'){
 const env={...process.env,CLOUDFLARE_API_TOKEN:token,CLOUDFLARE_ACCOUNT_ID:account,WRANGLER_SEND_METRICS:'false'};delete env.CLOUDFLARE_API_KEY;delete env.CLOUDFLARE_EMAIL;
 const run=args=>{const r=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js',...args,'--config','cloudflare/wrangler.jsonc'],{env,stdio:'inherit'});if(r.status)process.exit(r.status);};
 run(['deploy']);run(['secret','bulk',path.join(process.env.USERPROFILE,'.codex/private/haru-kanji/worker-secrets.json')]);
}
