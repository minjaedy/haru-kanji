import {useEffect,useRef,useState} from 'react';
import {ArrowRight,Check,Volume2} from 'lucide-react';
import {displayReading} from '../lib/readings.mjs';
import ReadingExamples from './reading-examples';

type Question={card:any;type:string;answer:string;options:string[]};
export default function ChoiceQuestion({question,cards,onAnswer,onContinue,nextLabel='다음 카드',wrongLabel,speak}: {
 question:Question;cards:any[];onAnswer:(correct:boolean)=>void;onContinue:(correct:boolean)=>void;
 nextLabel?:string;wrongLabel?:string;speak:(text:string)=>void;
}){
 const [choice,setChoice]=useState<string|null>(null);
 const answered=useRef(false),continued=useRef(false),feedback=useRef<HTMLDivElement>(null);
 const {card,type,answer,options}=question,correct=choice===answer;
 useEffect(()=>{
  if(choice===null||!feedback.current)return;
  const element=feedback.current,scroller=element.closest('.session-body');
  element.focus({preventScroll:true});
  if(scroller){const bounds=element.getBoundingClientRect(),view=scroller.getBoundingClientRect();if(bounds.bottom>view.bottom)scroller.scrollTop+=Math.max(0,Math.min(bounds.bottom-view.bottom+16,bounds.top-view.top-16));}
 },[choice]);
 return <div className="choice-question">
  <p className="question">{type==='reading'?'어떻게 읽을까요?':'어떤 뜻일까요?'}</p>
  <div lang="ja" className={'study-glyph compact '+(card.text.length>2?'long':'')}>{card.text}</div>
  <div className={'options '+(type==='reading'?'reading-options':'')} aria-label={type==='reading'?'히라가나 읽기 선택':'한국어 뜻 선택'}>
   {options.map((option,index)=><button key={option} type="button" disabled={choice!==null}
    className={choice!==null?(option===answer?'right':option===choice?'wrong':''):''}
    onClick={()=>{if(answered.current)return;answered.current=true;setChoice(option);onAnswer(option===answer);}}>
    <small aria-hidden="true">{index+1}</small><span lang={type==='reading'?'ja':'ko'}>{option}</span>
    {choice!==null&&option===answer&&<Check size={18} aria-label="정답"/>}
   </button>)}
  </div>
  {choice!==null&&<div ref={feedback} tabIndex={-1} className="answer-feedback test-answer choice-feedback" role="status">
   <b>{correct?'잘 기억했어요!':type==='reading'?'이렇게 읽고 기억해요.':'이 뜻을 기억해요.'}</b>
   <p lang="ja">{card.text} · {type==='reading'?answer:displayReading(card)}</p>
   <p className="answer-meaning">{card.meaning}</p>
   <button className="primary wide" onClick={()=>{if(continued.current)return;continued.current=true;onContinue(correct);}}>{!correct&&wrongLabel?wrongLabel:nextLabel}<ArrowRight size={17}/></button>
   <details><summary>자세히 보기 · 발음 듣기</summary><ReadingExamples card={card} cards={cards} speak={speak}/><button className="text-button" onClick={()=>speak(type==='reading'?answer:displayReading(card))}><Volume2 size={16}/>발음 듣기</button></details>
  </div>}
 </div>;
}
