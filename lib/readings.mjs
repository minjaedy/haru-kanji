export const hiragana=value=>String(value||'').normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[.\-]/g,'');
export function displayReading(card){const r=card.reading||card.on?.[0]||card.kun?.[0]||'';return card.kind==='vocab'&&/[ァ-ヶ]/.test(card.text)?r:hiragana(r);}
export const readingList=values=>[...new Set((values||[]).map(v=>String(v).normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/\./g,'')))].join(' · ');
const kana='あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをがぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽゔ';
const hangul='아 이 우 에 오 카 키 쿠 케 코 사 시 스 세 소 타 치 츠 테 토 나 니 누 네 노 하 히 후 헤 호 마 미 무 메 모 야 유 요 라 리 루 레 로 와 오 가 기 구 게 고 자 지 즈 제 조 다 지 즈 데 도 바 비 부 베 보 파 피 푸 페 포 부'.split(' ');
const mora=Object.fromEntries([...kana].map((k,i)=>[k,hangul[i]]));
const pairs={きゃ:'캬',きゅ:'큐',きょ:'쿄',しゃ:'샤',しゅ:'슈',しょ:'쇼',ちゃ:'차',ちゅ:'추',ちょ:'초',にゃ:'냐',にゅ:'뉴',にょ:'뇨',ひゃ:'햐',ひゅ:'휴',ひょ:'효',みゃ:'먀',みゅ:'뮤',みょ:'묘',りゃ:'랴',りゅ:'류',りょ:'료',ぎゃ:'갸',ぎゅ:'규',ぎょ:'교',じゃ:'자',じゅ:'주',じょ:'조',びゃ:'뱌',びゅ:'뷰',びょ:'뵤',ぴゃ:'퍄',ぴゅ:'퓨',ぴょ:'표',ふぁ:'파',ふぃ:'피',ふぇ:'페',ふぉ:'포',てぃ:'티',でぃ:'디',しぇ:'셰',ちぇ:'체',じぇ:'제',うぃ:'위',うぇ:'웨',うぉ:'워',ゔぁ:'바',ゔぃ:'비',ゔぇ:'베',ゔぉ:'보'};
function finalSound(out,final,fallback){const n=out.charCodeAt(out.length-1);return n>=44032&&n<=55203&&(n-44032)%28===0?out.slice(0,-1)+String.fromCharCode(n+final):out+fallback;}
// Approximate memory aid; audio remains the guide for actual pronunciation.
export function koreanReading(value){const s=hiragana(value);let out='';for(let i=0;i<s.length;i++){if(s[i]==='ん'){out=finalSound(out,4,'응');continue;}if(s[i]==='っ'){const next=s[i+1]||'';out=finalSound(out,/[かきくけこがぎぐげご]/.test(next)?1:/[ぱぴぷぺぽばびぶべぼ]/.test(next)?17:19,'읏');continue;}if(s[i]==='ー'){out+='ー';continue;}if(pairs[s.slice(i,i+2)]){out+=pairs[s.slice(i,i+2)];i++;continue;}out+=mora[s[i]]||({ぁ:'아',ぃ:'이',ぅ:'우',ぇ:'에',ぉ:'오'}[s[i]])||s[i];}return out;}
const curated={
 一:[['一','いち','숫자 1'],['一つ','ひとつ','하나 · 한 개'],['一人','ひとり','한 사람']],
 日:[['日','ひ','해 · 날'],['日本','にほん','일본'],['日曜日','にちようび','일요일']],
 人:[['人','ひと','사람'],['一人','ひとり','한 사람'],['日本人','にほんじん','일본인']],
 月:[['月','つき','달'],['月曜日','げつようび','월요일'],['一月','いちがつ','1월']],
 生:[['生きる','いきる','살다'],['生まれる','うまれる','태어나다'],['学生','がくせい','학생']],
 行:[['行く','いく','가다'],['旅行','りょこう','여행'],['行う','おこなう','행하다 · 실시하다']],
 翌:[['翌日','よくじつ','다음 날'],['翌年','よくねん','다음 해']],
 隻:[['一隻','いっせき','배 한 척'],['二隻','にせき','배 두 척']],
 伺:[['伺う','うかがう','여쭙다 · 방문하다']],
};
const indexes=new WeakMap();
export function wordExamples(card,cards){
 if(card.kind==='vocab')return [{text:card.text,reading:displayReading(card),meaning:card.meaning}];
 if(curated[card.text])return curated[card.text].map(([text,reading,meaning])=>({text,reading,meaning}));
 let index=indexes.get(cards);if(!index){index=new Map();for(const w of cards.filter(c=>c.kind==='vocab'&&c.meaning&&c.reading))for(const ch of new Set(w.text)){if(!index.has(ch))index.set(ch,[]);index.get(ch).push(w);}indexes.set(cards,index);}
 const found=index.get(card.text)||[],preferred=card.words||[];
 const selected=[...found].sort((a,b)=>{const ai=preferred.indexOf(a.text),bi=preferred.indexOf(b.text);return (ai<0?1000:ai)-(bi<0?1000:bi);});
 const seen=new Set();return selected.filter(w=>{if(seen.has(w.text))return false;seen.add(w.text);return true;}).slice(0,3).map(w=>({text:w.text,reading:displayReading(w),meaning:w.meaning}));
}
export function readingHint(card){if(card.text==='一'&&card.kind==='kanji')return '숫자 1은 いち, 물건 하나는 ひとつ, 한 사람은 ひとり예요. ひと-는 다른 말과 결합할 때 쓰는 읽기예요.';return card.kind==='kanji'?'같은 한자도 단어에 따라 소리가 달라져요. 단어 전체의 읽는 법과 뜻을 함께 기억해요.':'';}
