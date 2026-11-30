import {Volume2} from 'lucide-react';
import {wordExamples,koreanReading,readingHint} from '../lib/readings.mjs';
export default function ReadingExamples({card,cards,speak}:{card:any,cards:any[],speak:(text:string)=>void}){
 const examples=wordExamples(card,cards);if(!examples.length)return null;
 return <section className="reading-examples" aria-label="단어별 읽는 법과 뜻"><h3>{card.kind==='kanji'?'단어로 읽으면, 이렇게':'읽는 법과 뜻'}</h3>{readingHint(card)&&<p className="reading-context">{readingHint(card)}</p>}
 <ul>{examples.map((w:any)=><li key={w.text+w.reading}><div className="word-explanation"><div><strong lang="ja">{w.text}</strong><span className="word-kana" lang="ja">{w.reading}</span><span className="word-pronunciation">{koreanReading(w.reading)}</span></div><p>{w.meaning}</p></div><button className="example-audio" aria-label={w.text+' 발음 듣기'} onClick={()=>speak(w.reading)}><Volume2 size={17}/></button></li>)}</ul><small className="pronunciation-note">한글 발음은 참고용이에요.</small></section>;
}
