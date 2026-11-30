import {useEffect,useRef,useState} from 'react';
import {Download,Upload,Smartphone} from 'lucide-react';
import * as storage from './sync.mjs';
export default function DeviceSettings({notify,cards}:{notify:(s:string)=>void,cards:{id:string}[]}){
 const [install,setInstall]=useState<any>(null),[status,setStatus]=useState(storage.current().sync);
 const file=useRef<HTMLInputElement>(null);
 useEffect(()=>storage.subscribe((s:any)=>setStatus(s.sync)),[]);
 useEffect(()=>{const handler=(e:any)=>{e.preventDefault();setInstall(e);};window.addEventListener('beforeinstallprompt',handler);return()=>window.removeEventListener('beforeinstallprompt',handler);},[]);
 function download(){const url=URL.createObjectURL(new Blob([JSON.stringify(storage.exportData(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='haru-study-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <section className="device-settings"><h3><Smartphone size={20}/>이 기기의 학습 기록</h3><p>학습 기록은 기기·브라우저마다 따로 저장돼요.</p><span className={'connection-state '+status}>{status==='storage-full'?'기기 저장 공간 부족':'이 기기에 자동 저장됨'}</span><small>브라우저 데이터 삭제 전에 기록을 백업해 주세요.</small><div className="backup-buttons"><button className="text-button" onClick={download}><Download size={16}/>기록 내려받기</button><button className="text-button" onClick={()=>file.current?.click()}><Upload size={16}/>기록 가져오기</button></div>
 <input hidden ref={file} type="file" accept="application/json,.json" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;try{if(f.size>6*1024*1024)throw Error('6MB 이하의 학습 기록을 선택해 주세요.');await storage.importData(JSON.parse(await f.text()),new Set(cards.map(c=>c.id)));notify('학습 기록을 합쳤어요. 최신 진도는 유지돼요.');}catch(err:any){notify(err.message||'기록을 불러오지 못했어요.');}}}/>
 <details className="install-guide"><summary><Smartphone size={17}/>홈 화면에 앱 설치</summary>{install?<button className="secondary wide" onClick={async()=>{await install.prompt();setInstall(null);}}>하루한자 설치하기</button>:<p>아이폰·아이패드: Safari의 공유 버튼 → ‘홈 화면에 추가’.<br/>Chrome·Edge: 주소창의 앱 설치 버튼 또는 메뉴 → ‘설치’.</p>}</details></section>;
}
