import {useMemo,useRef,useState} from 'react';
import {ArrowRight,Check,CheckCheck,ChevronLeft,RotateCcw,Shuffle,Volume2,X} from 'lucide-react';
import {LEVELS} from '../lib/study.mjs';
import {createRandomTest,levelsInRange,shuffled,summarizeTest} from '../lib/random-test.mjs';
import {displayReading,readingList} from '../lib/readings.mjs';
import ReadingExamples from './reading-examples';

export default function RandomTest({cards,initialLevel,onClose,onReview,speak}:{cards:any[],initialLevel:string,onClose:()=>void,onReview:(card:any,grade:number)=>void,speak:(text:string)=>void}){
 const [from,setFrom]=useState('N5'),[to,setTo]=useState(initialLevel),[count,setCount]=useState(30);
 const [phase,setPhase]=useState('setup'),[questions,setQuestions]=useState<any[]>([]),[answers,setAnswers]=useState<string[]>([]),[index,setIndex]=useState(0),[error,setError]=useState(''),[retry,setRetry]=useState(false);
 const answerLock=useRef(false),body=useRef<HTMLDivElement>(null);
 const levels=levelsInRange(from,to),label=from===to?from:from+'–'+to;
 const question=questions[index],choice=answers[index];
 const result=useMemo(()=>summarizeTest(questions,answers),[questions,answers]);
 function range(value:string,edge:string){if(edge==='from'){setFrom(value);if(LEVELS.indexOf(value)>LEVELS.indexOf(to))setTo(value);}else{setTo(value);if(LEVELS.indexOf(value)<LEVELS.indexOf(from))setFrom(value);}}
 function begin(){const next=createRandomTest(cards,{from,to,count});if(next.length!==count){setError('문제가 부족해요. 범위를 넓혀 주세요.');return;}setError('');setQuestions(next);setAnswers([]);setIndex(0);setRetry(false);answerLock.current=false;setPhase('playing');}
 function answer(value:string){if(answerLock.current||choice!==undefined)return;answerLock.current=true;setAnswers(a=>[...a,value]);onReview(question.card,value===question.answer?1:0);}
 function next(){if(!answerLock.current)return;if(index+1===questions.length)setPhase('results');else setIndex(i=>i+1);answerLock.current=false;body.current?.scrollTo({top:0});}
 function retryWrong(){setQuestions(shuffled(result.mistakes).map(q=>({...q,options:shuffled(q.options)})));setAnswers([]);setIndex(0);setRetry(true);answerLock.current=false;setPhase('playing');body.current?.scrollTo({top:0});}
 return <div className="overlay session-overlay"><section className="session random-session" role="dialog" aria-modal="true" aria-label="랜덤 테스트">
  <header><span><Shuffle size={18}/>{phase==='setup'?'랜덤 테스트':label+' · '+(retry?'오답 다시 풀기':'랜덤 테스트')}</span><button className="icon-btn" aria-label="테스트 닫기" onClick={onClose}><X size={21}/></button></header>
  {phase==='setup'?<div className="random-body test-setup phase-enter">
   <div className="test-heading"><span className="test-symbol" aria-hidden="true"><Shuffle size={25}/></span><p className="eyebrow">MIX & CHECK</p><h2>어디까지 기억할까요?</h2><p>뜻 · 읽기 · 4지선다</p></div>
   <fieldset className="test-range"><legend>출제 범위</legend><div className="range-fields"><label>시작 급수<select value={from} onChange={e=>range(e.target.value,'from')}>{LEVELS.map((level:string)=><option key={level}>{level}</option>)}</select></label><span aria-hidden="true">—</span><label>끝 급수<select value={to} onChange={e=>range(e.target.value,'to')}>{LEVELS.map((level:string)=><option key={level}>{level}</option>)}</select></label></div><div className="range-preview" aria-label={'선택한 급수 '+levels.join(', ')}>{LEVELS.map((level:string)=><span key={level} className={levels.includes(level)?'included':''}>{level}</span>)}<button onClick={()=>{setFrom('N5');setTo('N1');}}>전체 범위</button></div></fieldset>
   <fieldset className="test-count"><legend>문제 수</legend><div>{[30,50].map(n=><button key={n} aria-pressed={count===n} className={count===n?'selected':''} onClick={()=>setCount(n)}><strong>{n}<small>문제</small></strong><span>{n===30?'기본 테스트':'길게 도전'}</span>{count===n&&<Check size={17}/>}</button>)}</div></fieldset>
   <p className="test-note">선택한 급수에서 골고루, 중복 없이.</p>{error&&<p role="alert" className="test-error">{error}</p>}<button className="primary wide" onClick={begin}>{label} · {count}문제 시작<ArrowRight size={18}/></button>
  </div>:phase==='playing'&&question?<>
   <div className="session-progress"><div className="progress-bar"><i style={{width:answers.length/questions.length*100+'%'}}/></div><span>{index+1} / {questions.length}</span></div>
   <div ref={body} key={index+'-'+retry} className="session-body random-body phase-enter"><span className="pill">{question.card.level} · {question.card.kind==='kanji'?'한자':'단어'}</span><p className="question">{question.type==='reading'?'어떻게 읽을까요?':'어떤 뜻일까요?'}</p><div lang="ja" className={'study-glyph compact '+(question.card.text.length>2?'long':'')}>{question.card.text}</div>
    <div className="options">{question.options.map((value:string,i:number)=><button key={value} disabled={choice!==undefined} className={choice!==undefined?(value===question.answer?'right':value===choice?'wrong':''):''} onClick={()=>answer(value)}><small>{i+1}</small><span lang={question.type==='reading'?'ja':'ko'}>{value}</span>{choice!==undefined&&value===question.answer&&<Check size={18}/>}</button>)}</div>
    {choice!==undefined&&<div className="answer-feedback test-answer" role="status"><b>{choice===question.answer?'정답이에요':'다시 기억해요'}</b><p><span lang="ja">{question.card.text} · {question.card.kind==='kanji'?readingList(question.card.on):displayReading(question.card)}</span></p><p>{question.card.meaning}</p><button className="primary wide" onClick={next}>{index+1===questions.length?'결과 보기':'다음 문제'}<ArrowRight size={17}/></button><details><summary>단어별 설명</summary><ReadingExamples card={question.card} cards={cards} speak={speak}/><button className="text-button" onClick={()=>speak(displayReading(question.card))}><Volume2 size={16}/>발음 듣기</button></details></div>}
   </div>
  </>:<div className="random-body test-results phase-enter"><div className="test-heading"><span className="test-symbol finish-symbol"><CheckCheck size={29}/></span><p className="eyebrow">TEST COMPLETE</p><h2>테스트 완료</h2><div className="test-score"><strong>{result.correct}</strong><span>/ {result.total}</span></div><p>정답률 {Math.round(result.correct/result.total*100)}%</p></div>
   <div className="test-level-results">{result.byLevel.map((r:any)=><div key={r.level}><b>{r.level}</b><div className="progress-bar"><i style={{width:r.correct/r.total*100+'%'}}/></div><span>{r.correct} / {r.total}</span></div>)}</div>
   {result.mistakes.length>0?<><button className="primary wide" onClick={retryWrong}><RotateCcw size={17}/>틀린 {result.mistakes.length}문제 다시 풀기</button><details className="test-mistakes"><summary>틀린 항목 {result.mistakes.length}개</summary>{result.mistakes.map((q:any)=><div key={q.card.id}><span className="pill">{q.card.level}</span><strong lang="ja">{q.card.text}</strong><p lang="ja">{q.card.kind==='kanji'?readingList(q.card.on):displayReading(q.card)}</p><p>{q.card.meaning}</p></div>)}</details></>:<p className="test-perfect"><Check size={17}/>모두 맞혔어요!</p>}
   <button className="secondary wide" onClick={()=>{setPhase('setup');setError('');}}>새 테스트</button><button className="text-button" onClick={onClose}><ChevronLeft size={16}/>돌아가기</button>
  </div>}
 </section></div>;
}
