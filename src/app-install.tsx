import {useEffect, useRef, useState} from 'react';
import {Share, SquarePlus} from 'lucide-react';

export function useAppInstall() {
  const prompt = useRef<any>(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(display-mode: standalone)');
    const update = () => setInstalled(media.matches || !!(navigator as any).standalone);
    const available = (event: Event) => {event.preventDefault(); prompt.current = event;};
    const complete = () => {prompt.current = null; setInstalled(true);};
    update();
    window.addEventListener('beforeinstallprompt', available);
    window.addEventListener('appinstalled', complete);
    media.addEventListener('change', update);
    return () => {
      window.removeEventListener('beforeinstallprompt', available);
      window.removeEventListener('appinstalled', complete);
      media.removeEventListener('change', update);
    };
  }, []);
  async function request() {
    const event = prompt.current;
    if (!event) return false;
    prompt.current = null;
    try {await event.prompt(); await event.userChoice; return true;}
    catch {return false;}
  }
  return {installed, request};
}

export function InstallHelp() {
  return <div className="app-install-help">
    <img src={import.meta.env.BASE_URL + 'icons/apple-180-v2.png'} width="76" height="76" alt="하루한자 앱 아이콘"/>
    <h2>홈 화면에서 하루한자</h2>
    <p>아이폰·아이패드에서는 Safari로 열어 주세요.</p>
    <ol><li><Share size={19}/><span>브라우저의 <b>공유</b> 누르기</span></li>
      <li><SquarePlus size={19}/><span><b>홈 화면에 추가</b> 선택</span></li>
      <li><span className="install-step">✓</span><span><b>웹 앱으로 열기</b>가 있으면 켜고 추가</span></li></ol>
    <p className="subtle">Chrome·Edge는 브라우저 메뉴의 ‘앱 설치’를 이용해 주세요.</p>
  </div>;
}
