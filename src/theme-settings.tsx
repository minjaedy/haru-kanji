import {useEffect, useState} from 'react';
import {MonitorSmartphone, Sun, Moon} from 'lucide-react';

export default function ThemeSettings() {
  const [preference, setPreference] = useState(document.documentElement.dataset.themePreference || 'system');
  useEffect(() => {
    const update = () => setPreference(document.documentElement.dataset.themePreference || 'system');
    window.addEventListener('haru-theme-change', update);
    return () => window.removeEventListener('haru-theme-change', update);
  }, []);
  return <fieldset className="theme-settings">
    <legend>화면 모드</legend>
    <div className="theme-options">
      {[{value:'system', label:'기기 설정', Icon:MonitorSmartphone},
        {value:'light', label:'라이트', Icon:Sun},
        {value:'dark', label:'다크', Icon:Moon}].map(({value,label,Icon}) =>
        <button key={value} type="button" aria-pressed={preference === value}
          onClick={() => window.dispatchEvent(new CustomEvent('haru-theme-select', {detail:value}))}>
          <Icon size={21}/><span>{label}</span>
        </button>)}
    </div>
  </fieldset>;
}
