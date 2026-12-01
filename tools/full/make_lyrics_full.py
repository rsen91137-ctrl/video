"""Build mv/src/v3/data/lyrics_full.json: our lyrics on the original syllable timing (whole song)."""
import json
from itertools import groupby
from pypinyin import lazy_pinyin, Style
SRC = '/home/user/video/mv/src/v3/data/orig_syllables_fixed.json'
OUT = '/home/user/video/mv/src/v3/data/lyrics_full.json'
ZH = {
 'verse1': ('叮咚收到总部命令前往蓝星调查人类习性', '叮咚收到云端指令下凡蓝星观测凡人习性'),
 'verse2': ('惺忪惺忪困倦还未清零', '惺忪惺忪缓存还未清零'),
 'verse3': ('披上伪装开始秘密潜行', '收起光环开始微服私行'),
 'pre1':   ('这独来独往的身影和那目中无人的神情这无法无天的行径', '这无中生有的本领和那呼风唤雨的神情这开天辟地的行径'),
 'pre1b':  ('似曾相识难道说', '似曾相识难道说'),
 'bridge1':('泡面辣条充电线它们本质上就是罐头猫条毛线球无论说得多上流', '咖啡熬夜提示词它们本质上就是仙丹修仙请神词无论装得多务实'),
 'bridge2':('猫咪就是喜欢装模作样大模大样装得像模像样觉得我们多高尚觉得他们多低档到头来还不是一模一样',
            '人类就是喜欢装模作样大模大样装得像模像样觉得神明多高尚觉得自己多平常到头来还不是一模一样'),
 'pre2':   ('这独来独往的身影和那目中无人的神情这无法无天的行径似曾相识', '这无中生有的本领和那呼风唤雨的神情这开天辟地的行径似曾相识'),
}
def vowel_zh(ch):
    f = lazy_pinyin(ch, style=Style.FINALS)[0] or 'a'
    if f.endswith(('n', 'ng')) and len(f) <= 3 and f[0] in 'ie': return 'n' if f in ('en', 'eng') else 'i'
    for v in ('a', 'o', 'e', 'i', 'u', 'v'):
        if v in f: return {'v': 'u'}.get(v, v) if not (v == 'i' and 'a' in f) else 'a'
    return 'a'
def vowel_ro(s):
    for c in reversed(s):
        if c in 'aiueo': return c
    return 'n'
d = json.load(open(SRC)); out = []
for sec, g in groupby(d, key=lambda s: s['sec']):
    g = list(g); syl = []
    if sec in ZH:
        orig, ours = ZH[sec]; got = ''.join(s['text'] for s in g)
        assert len(orig) == len(ours), sec
        if got != orig: print('MISMATCH', sec, got, '!=', orig)
        for s, o in zip(g, ours):
            syl.append({'text': o, 'orig': s['text'], 'start': s['start'], 'end': s['end'], 'vowel': vowel_zh(o)})
        text = ours
    else:
        txt = [s['text'] for s in g]; new = list(txt)
        for i in range(len(txt) - 1):
            if txt[i] == 'ne' and txt[i + 1] == 'ko': new[i], new[i + 1] = 'ka', 'mi'
        for i in range(len(txt) - 4):
            if txt[i:i + 5] == ['ni', 'ni', 'nya', 'nya', 'nya']: new[i:i + 5] = ['ha', 're', 'ru', 'u', 'ya']
        for s, o in zip(g, new):
            syl.append({'text': o, 'orig': s['text'], 'start': s['start'], 'end': s['end'], 'vowel': vowel_ro(o)})
        text = ' '.join(new)
    out.append({'sec': sec, 'start': g[0]['start'], 'end': g[-1]['end'], 'text': text, 'syllables': syl})
    print(f"{sec:8s} {g[0]['start']:6.2f}-{g[-1]['end']:6.2f} {text}")
json.dump({'note': 'our lyrics on the original vocal timing (our vocal follows it); start/end in song seconds',
           'sections': out}, open(OUT, 'w'), ensure_ascii=False, indent=0)
print('wrote', OUT)
