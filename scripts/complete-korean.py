"""Apply licensed dictionary glosses and authored representative Korean meanings.
IDs and Japanese source fields stay stable so existing study records survive.
Run from any directory: python -X utf8 scripts/complete-korean.py
"""
import json, pathlib, re, collections
root = pathlib.Path(__file__).resolve().parents[1]
read = lambda p: json.loads((root/p).read_text(encoding='utf8'))
cards = read('public/data/cards.json')
dictionary = read('data/korean-dictionary.json')
order = read('data/vocab-review-order.json')
def lines(path):
    return [line.split('|') for line in (root/path).read_text(encoding='utf8').splitlines() if line.strip()]
authored = {f'k-{char}':meaning for char,meaning in lines('data/kanji-ko-complete.txt')}
rows = lines('data/vocab-ko-reviewed.txt')
assert {int(n) for n,_ in rows} == set(range(1,len(order)+1)) and len(rows)==len(order)
authored.update({order[int(n)-1]:meaning for n,meaning in rows})
corrections = {(text,reading):meaning for text,reading,meaning in lines('data/meaning-corrections.txt')}
def concise(value):
    pieces=[]
    for p in value.split(' · '):
        if re.search(r'어[간소].*하나|다음 .*쓰임|다음 단어|음독의 하나|지명 등에',p):continue
        p=re.sub(r'\([^()]*\)','',p)
        p=re.sub(r'\([^()]*\)','',p)
        p=re.sub(r'[«『][^»』]*[»』]','',p)
        p=re.sub(r'^[.\s]+|[.,。\s]+$','',p)
        p=re.sub(r',\s*',' · ',p)
        if p and p not in pieces:pieces.append(p)
    return ' · '.join(pieces[:3])
for c in cards:
    if c['id'] in dictionary:
        c.update(dictionary[c['id']]);c['meaning']=concise(c['meaning'])
    if c['id'] in authored:c.update(meaning=authored[c['id']],meaningSource='haru-editorial')
    key=(c['text'],c.get('reading',''))
    if key in corrections:c.update(meaning=corrections[key],meaningSource='haru-editorial')
    if not c.get('meaningSource'):c['meaningSource']='haru-editorial'
    assert c['meaning'] and re.search('[가-힣]',c['meaning']), c
assert len(cards)==10194 and len({c['id'] for c in cards})==len(cards)
(root/'public/data/cards.json').write_text(json.dumps(cards,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
print('Korean study coverage:',len(cards),dict(collections.Counter(c['kind'] for c in cards)))
for level in ['N5','N4','N3','N2','N1']: print(level,dict(collections.Counter(c['kind'] for c in cards if c['level']==level)))
