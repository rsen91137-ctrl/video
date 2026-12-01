"""Phrase specs for sing_full.py from lyrics_full.json (syllable starts) + the original's rests (phr_analyze).
writes spec_main.json (Chinese lines sung from TTS) and spec_alt.json (alternates: TTS pre1b / 说白了, 叮咚 old take)."""
import json
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
V = SP + '/work/full/voice'
L = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
S = {s['sec']: s['syllables'] for s in L['sections']}
def st(sec, a, b): return [x['start'] for x in S[sec][a:b]]
def tx(sec, a, b): return ''.join(x['text'] for x in S[sec][a:b])
def P(name, tts, off, sec, a, b, pend, ends=None, fade=None, shift_first=None, shift_second=None):
    starts = st(sec, a, b)
    if shift_first is not None: starts[0] = shift_first
    if shift_second is not None: starts[1] = shift_second
    d = {'name': name, 'tts': tts, 'off': off, 'chars': tx(sec, a, b), 'starts': starts, 'pend': pend, 'sec': sec,
         'table_starts': st(sec, a, b)}
    if ends: d['ends'] = ends
    if fade: d['fade'] = fade
    return d
main = [
    # 叮咚: a ~25 ms sung closure before 咚 (the original dips ~30 ms), 咚 decays naturally (140 ms fade)
    P('ding', '016', 0, 'verse1', 0, 2, 14.06, ends=[13.85, None], fade=0.14, shift_second=13.84),
    # phrase ends follow the original's voicing measured with parselmouth (orig_f0.npy has dropouts that looked
    # like rests): 忪 is held to ~21.3, 清零 is legato, 行 / 径 / 术 / 样 are held longer
    P('v2a', '000', 0, 'verse2', 0, 4, 21.30),
    P('v2b', '000', 4, 'verse2', 4, 10, 23.64),
    P('v3', '001', 0, 'verse3', 0, 10, 26.55),
    # 这 (26.84) is 80 ms before 无 in the table (the original sings 这 at ~26.66): give it a 100 ms vowel
    P('p1a', '002', 0, 'pre1', 0, 8, 29.32, shift_first=26.78),
    P('p1b', '003', 0, 'pre1', 8, 17, 32.85),
    P('p1c', '004', 0, 'pre1', 17, 25, 35.93, fade=0.05),
    P('b1a', '007', 0, 'bridge1', 0, 7, 61.50, fade=0.03),
    P('b1b', '008', 0, 'bridge1', 7, 14, 62.47, fade=0.03),
    P('b1c', '009', 0, 'bridge1', 14, 21, 64.66),
    P('b1d', '010', 0, 'bridge1', 21, 28, 65.88, fade=0.04),
    P('b2a', '011', 0, 'bridge2', 0, 10, 67.10, fade=0.03),
    P('b2b', '012', 0, 'bridge2', 10, 20, 68.70, fade=0.03),
    P('b2c', '013', 0, 'bridge2', 20, 27, 69.62, fade=0.03),
    P('b2d', '014', 0, 'bridge2', 27, 34, 70.31, fade=0.03),
    P('b2e', '015', 0, 'bridge2', 34, 45, 72.62),
    P('p2a', '002', 0, 'pre2', 0, 8, 74.72, fade=0.03),
    P('p2b', '003', 0, 'pre2', 8, 17, 78.28, fade=0.03),
    P('p2c', '004', 0, 'pre2', 17, 25, 81.08, fade=0.03),
    P('p2d', '017', 0, 'pre2', 25, 29, 83.45),
]
alt = [
    P('p1b_tts', '005', 0, 'pre1b', 0, 7, 38.15, shift_first=36.00),
    {'name': 'shuobaile_tts', 'tts': '006', 'off': 0, 'chars': '说白了', 'starts': [58.70, 58.92, 59.14], 'pend': 59.24,
     'sec': 'pickup', 'table_starts': [58.70, 58.92, 59.14], 'fade': 0.03},
    P('ding_old', 'x000', 0, 'verse1', 0, 2, 14.06, ends=[13.85, None], fade=0.14, shift_second=13.84),
]
json.dump(main, open(V + '/spec_main.json', 'w'), ensure_ascii=False, indent=1)
json.dump(alt, open(V + '/spec_alt.json', 'w'), ensure_ascii=False, indent=1)
for p in main + alt: print(p['name'], p['chars'], p['starts'][0], p['pend'])
