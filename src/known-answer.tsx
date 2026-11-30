import {useEffect, useMemo, useRef, useState} from 'react';
import {Check} from 'lucide-react';
import {testOptions} from '../lib/random-test.mjs';
import {checkKnownAnswer} from '../lib/known-answer.mjs';
import {displayReading} from '../lib/readings.mjs';

export default function KnownAnswer({card, cards, onContinue}: {
  card: any; cards: any[]; onContinue: (correct: boolean) => void;
}) {
  const [reading, setReading] = useState('');
  const [meaning, setMeaning] = useState('');
  const [result, setResult] = useState<ReturnType<typeof checkKnownAnswer> | null>(null);
  const composing = useRef(false), submitted = useRef(false), continued = useRef(false);
  const input = useRef<HTMLInputElement>(null), feedback = useRef<HTMLDivElement>(null);
  const choices = useMemo(() => testOptions(card, cards, 'meaning'), [card, cards]);
  const correct = !!(result?.reading && result?.meaning);

  useEffect(() => {
    if (!result || !feedback.current) return;
    const element = feedback.current, scroller = element.closest('.session-body');
    element.focus({preventScroll: true});
    if (scroller) scroller.scrollTop += element.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 16;
  }, [result]);

  return <div className="known-answer">
    <div className="known-prompt">
      <div lang="ja" className={'known-glyph ' + (card.text.length > 2 ? 'long' : '')}>{card.text}</div>
      <p>읽는 법을 쓰고<br/>뜻을 골라 주세요.</p>
    </div>
    <form className="typed-form" onSubmit={event => event.preventDefault()}>
      <label className="reading-label" htmlFor="known-reading">
        <span>읽는 법 {card.kind === 'kanji' && <small>음독·훈독 중 하나</small>}</span>
        <input id="known-reading" ref={input} lang="ja" type="text" enterKeyHint="done"
          autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
          placeholder="히라가나로 입력" value={reading} disabled={!!result}
          onChange={event => setReading(event.target.value)}
          onCompositionStart={() => {composing.current = true;}}
          onCompositionEnd={() => {composing.current = false;}}
          onKeyDown={event => {
            if (event.key !== 'Enter' || composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
            // The keyboard's Done key finishes input; grading is always explicit.
            event.preventDefault();
            event.currentTarget.blur();
          }}/>
      </label>
      <fieldset className="meaning-field" disabled={!!result}>
        <legend>한국어 뜻 <small>하나 선택</small></legend>
        <div className="meaning-choices">
          {choices.map((option: string, index: number) => <label key={option}
            className={'meaning-choice ' + (meaning === option ? 'selected ' : '') +
              (result ? option === card.meaning ? 'right' : meaning === option ? 'wrong' : '' : '')}>
            <input type="radio" name="known-meaning" value={option} checked={meaning === option}
              onChange={() => setMeaning(option)}/>
            <span className="choice-number" aria-hidden="true">{meaning === option ? <Check size={15}/> : index + 1}</span>
            <span>{option}</span>
          </label>)}
        </div>
      </fieldset>
      {!result && <button className="primary wide" type="button" disabled={!reading.trim() || !meaning} onClick={() => {
        if (composing.current || submitted.current || !reading.trim() || !meaning) return;
        submitted.current = true;
        input.current?.blur();
        setResult(checkKnownAnswer(card, reading, meaning));
      }}>정답 확인</button>}
    </form>
    {result && <div ref={feedback} tabIndex={-1} role="status" className={'typed-feedback ' + (correct ? 'right' : 'wrong')}>
      <h3>{correct ? '정확하게 알고 있어요!' : '이 부분을 다시 기억해요.'}</h3>
      <p>읽는 법 {result.reading ? '✓' : '다시 확인'} · 뜻 {result.meaning ? '✓' : '다시 확인'}</p>
      <p lang="ja">{card.reading ? displayReading(card) : result.acceptedReadings.join(' · ')}</p>
      <p>{card.meaning}</p>
      <button className="primary wide" onClick={() => {
        if (continued.current) return;
        continued.current = true;
        onContinue(correct);
      }}>{correct ? '다음 카드' : '설명 보고 익히기'}</button>
    </div>}
  </div>;
}
