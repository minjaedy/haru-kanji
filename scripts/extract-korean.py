"""Build review candidates from the openly licensed Korean Wiktionary dump.
Download the JSONL via https://kaikki.org/kowiktionary/rawdata.html first.
No runtime translation API, credentials, or paid service is used.
"""
import json,re,pathlib,collections,urllib.parse
root=pathlib.Path(__file__).resolve().parents[1]
cards=json.loads((root/'public/data/cards.json').read_text(encoding='utf8'))
entries=collections.defaultdict(list);reverse=collections.defaultdict(list)
for line in (root/'.local/dictionaries/raw.jsonl').open(encoding='utf8'):
 e=json.loads(line)
 if e.get('lang_code')=='ja' or e.get('lang')=='한자':entries[e['word']].append(e)
 if e.get('lang_code')=='ko' and re.fullmatch(r'[가-힣 -]{1,24}',e['word']):
  for t in e.get('translations',[]):
   if t.get('lang_code')=='ja':reverse[t['word']].append(e['word'])

def glosses(word,kind,visited=()):
 if word in visited:return []
 out=[]
 for e in entries[word]:
  if kind=='vocab' and e.get('lang_code')!='ja':continue
  if kind=='kanji' and e.get('lang')!='한자':continue
  for sense in e.get('senses',[]):
   for raw in sense.get('glosses',[]):
    g=raw.strip().rstrip('.。');ref=re.fullmatch(r'([一-龯])의 (?:약자|신자체|속자|간체자|이체자|일본식 약자)',g)
    if ref:out+=glosses(ref[1],kind,visited+(word,));continue
    # Cross-references and grammatical metadata alone are not definitions.
    if re.search(r'(?:의|의 옛|의 다른|를|을) (?:표기|형태|약자|신자체|간체자|이체자|고어|준말)|참조|참고|→|미정|뜻풀이 없음|발음',g):continue
    if re.search(r'[가-힣]',g) and len(g)<90:out.append(g)
 return list(dict.fromkeys(out))[:4]

result={};missing=[]
for c in cards:
 if c['meaning']:continue
 g=glosses(c['text'],c['kind']);src=c['text'];method='wiktionary'
 if not g and c['kind']=='vocab' and c['text'] in reverse:
  g=list(dict.fromkeys(reverse[c['text']]))[:3];src=g[0];method='wiktionary-translation'
 if g:result[c['id']]={'meaning':' · '.join(g),'meaningSource':method,'meaningUrl':'https://ko.wiktionary.org/wiki/'+urllib.parse.quote(src)}
 else:missing.append(c)
(root/'data').mkdir(exist_ok=True)
(root/'data/korean-dictionary.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
(root/'.local/missing-korean.json').write_text(json.dumps(missing,ensure_ascii=False,indent=2),encoding='utf8')
print('Dictionary candidates:',len(result),'Remaining:',len(missing),dict(collections.Counter(c['kind'] for c in missing)))
for kind in ['kanji','vocab']:
 for level in ['N5','N4','N3','N2','N1']:
  subset=[x for x in missing if x['kind']==kind and x['level']==level]
  (root/f'.local/missing-{kind}-{level}.txt').write_text('\n'.join(f"{x['text']}|{x.get('reading','')}|{x['english']}" for x in subset),encoding='utf8')
  print(kind,level,len(subset))
