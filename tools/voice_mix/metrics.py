"""Objective checks for a sung vocal on the SONG timeline (time 0 of the file == song time `--t0`).

usage: metrics.py VOCAL.wav [--t0 0] [--label NAME] [--json OUT.json] [--no-spk] [--ref-spk V3.wav]

Checks (song window 0-21 s; sections chorusA 0-12.9 s and verse1 13.0-20.4 s):
  onset   : CTC forced alignment of OUR lyrics (same MMS aligner as the original analysis) vs the syllable table
            work/orig_syllables_fixed.json -> median |err| ms, % within 60 ms, per syllable errors, mean CTC score
  pitch   : parselmouth AC F0 (10 ms) vs work/f0_orig_10ms.npy where both voiced -> median |diff| semitones,
            % frames within 0.5 st (octave errors counted as errors), voiced coverage of the original
  speaker : resemblyzer cosine similarity to the V3 reference (whole clip and per section)
  clicks  : isolated broadband high-frequency impulses (>5 kHz energy jumps >=12 dB above the local median
            within <=3 ms) -> count + times
  breaks  : voicing breaks of 10-40 ms inside regions where the ORIGINAL is continuously voiced (stutter proxy)
  gaps    : noise floor (RMS dBFS and dB below the active level) in table gaps >= 0.3 s (shrunk by 80/120 ms)
  flatness: spectral flatness inside voiced frames: % frames > 0.20 and count of spikes (> 0.30)
"""
import argparse, json, re, sys
import numpy as np, soundfile as sf, librosa, parselmouth

SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
CHORUS_NEW = ("hi to wa ka mi da da da da pi ko ba ra ba ba ba bi bo ba ra ba ba ba zet ta i ni sou "
              "ha re ru u ya bi do ba ra ba ba ba ni no na na na na na").split()
VERSE1_NEW = list('叮咚收到云端指令下凡蓝星观测凡人习性')
SECTIONS = [('chorusA', 0.0, 12.9, CHORUS_NEW, 'jpn'), ('verse1', 13.0, 20.4, VERSE1_NEW, 'chi')]
END = 21.0

ap = argparse.ArgumentParser()
ap.add_argument('wav')
ap.add_argument('--t0', type=float, default=0.0, help='song time of the first sample of the file')
ap.add_argument('--label', default='')
ap.add_argument('--json', default='')
ap.add_argument('--no-spk', action='store_true')
ap.add_argument('--ref-spk', default=SP + '/work/voices/V3_温柔御姐.wav')
ap.add_argument('--end', type=float, default=END)
args = ap.parse_args()

y, sr = sf.read(args.wav, dtype='float32', always_2d=True)
y = y.mean(1)
# put on the song timeline 0..END
if args.t0 > 0:
    y = np.concatenate([np.zeros(int(round(args.t0 * sr)), np.float32), y])
elif args.t0 < 0:
    y = y[int(round(-args.t0 * sr)):]
N = int(args.end * sr)
y = np.pad(y, (0, max(0, N - len(y))))[:N]
syl_all = json.load(open(SP + '/work/orig_syllables_fixed.json'))
R = {'label': args.label or args.wav, 'file': args.wav, 'sr': sr}

# ------------------------------------------------------------------ onset alignment (CTC)
import onnxruntime
import ctc_forced_aligner as cfa
from pypinyin import lazy_pinyin
sess = onnxruntime.InferenceSession(SP + '/models/ctc_aligner.onnx', providers=['CPUExecutionProvider'])
tok = cfa.Tokenizer()
y16 = librosa.resample(y, orig_sr=sr, target_sr=16000).astype(np.float32)


def align(seg16, a, units, lang):
    em, stride = cfa.generate_emissions(sess, seg16, batch_size=1)
    ts, tx = [], []
    for u in units:
        r = ' '.join(lazy_pinyin(u)) if lang == 'chi' else u
        r = re.sub(r"[^a-z' ]", '', r.lower()).replace(' ', '')
        ts += ['<star>', ' '.join(list(r)) if r else 'a']
        tx += ['<star>', u]
    seg, sc, blank = cfa.get_alignments(em, ts, tok)
    spans = cfa.get_spans(ts, seg, blank)
    res = cfa.postprocess_results(tx, spans, stride, sc)
    return [(a + r['start'], a + r['end'], r['score']) for r in res]


onset = {}
all_err = []
for name, a, b, units, lang in SECTIONS:
    syl = [s for s in syl_all if s['sec'] == name]
    assert len(syl) == len(units), (name, len(syl), len(units))
    got = align(y16[int(a * 16000):int(b * 16000)], a, units, lang)
    err = np.array([(g[0] - s['start']) * 1000 for g, s in zip(got, syl)])
    all_err += list(err)
    onset[name] = {
        'n': len(err), 'median_abs_ms': round(float(np.median(np.abs(err))), 1),
        'mean_signed_ms': round(float(np.mean(err)), 1),
        'pct_within_60ms': round(float(np.mean(np.abs(err) <= 60) * 100), 1),
        'p90_abs_ms': round(float(np.percentile(np.abs(err), 90)), 1), 'max_abs_ms': round(float(np.max(np.abs(err))), 1),
        'mean_ctc_score': round(float(np.mean([g[2] for g in got])), 2),
        'per_syllable': ' '.join(f"{u}{e:+.0f}" for u, e in zip(units, err)),
        'worst': sorted([(u, round(s['start'], 2), int(e)) for u, s, e in zip(units, syl, err)], key=lambda t: -abs(t[2]))[:6],
    }
all_err = np.array(all_err)
onset['all'] = {'n': len(all_err), 'median_abs_ms': round(float(np.median(np.abs(all_err))), 1),
                'pct_within_60ms': round(float(np.mean(np.abs(all_err) <= 60) * 100), 1)}
R['onset'] = onset

# ------------------------------------------------------------------ pitch vs original F0
to, fo = np.load(SP + '/work/f0_orig_10ms.npy')
snd = parselmouth.Sound(y.astype(np.float64), sr)
p = snd.to_pitch_ac(time_step=0.01, pitch_floor=120, pitch_ceiling=1100, voicing_threshold=0.5)
ta, fa = p.xs(), p.selected_array['frequency']
m_win = (to >= 0.0) & (to < args.end - 0.6)
tw, fw = to[m_win], fo[m_win]
fa_i = np.interp(tw, ta, fa, left=0, right=0)
# a frame is voiced in ours only if the nearest AC frame is voiced (avoid interpolating into unvoiced)
idx = np.clip(np.round((tw - ta[0]) / 0.01).astype(int), 0, len(fa) - 1)
fa_n = np.where(fa[idx] > 0, fa_i, 0)
both = (fw > 0) & (fa_n > 0)
d = 12 * np.log2(fa_n[both] / fw[both])
pitch = {'orig_voiced_frames': int((fw > 0).sum()), 'both_voiced_frames': int(both.sum()),
         'coverage_pct': round(float(both.sum() / max(1, (fw > 0).sum()) * 100), 1),
         'median_abs_st': round(float(np.median(np.abs(d))), 3), 'mean_abs_st': round(float(np.mean(np.abs(d))), 3),
         'pct_within_0.5st': round(float(np.mean(np.abs(d) <= 0.5) * 100), 1),
         'pct_octave_err': round(float(np.mean(np.abs(np.abs(d) - 12) <= 1) * 100), 1),
         'median_signed_st': round(float(np.median(d)), 3)}
for name, a, b, _, _ in SECTIONS:
    mm = both & (tw >= a) & (tw < b)
    dd = 12 * np.log2(fa_n[mm] / fw[mm])
    pitch[name] = {'median_abs_st': round(float(np.median(np.abs(dd))), 3) if mm.any() else None,
                   'pct_within_0.5st': round(float(np.mean(np.abs(dd) <= 0.5) * 100), 1) if mm.any() else None}
R['pitch'] = pitch

# ------------------------------------------------------------------ voicing breaks (stutter proxy)
vo = fw > 0
vn = fa_n > 0
breaks = []
i = 0
L = len(vn)
while i < L:
    if not vn[i] and vo[i]:
        j = i
        while j < L and not vn[j]:
            j += 1
        run = j - i
        # original continuously voiced over [i-5, j+5) and ours voiced >= 50 ms on both sides
        lo, hi = max(0, i - 5), min(L, j + 5)
        if 1 <= run <= 4 and vo[lo:hi].all() and vn[max(0, i - 5):i].all() and vn[j:min(L, j + 5)].all():
            breaks.append(round(float(tw[i]), 2))
        i = j
    else:
        i += 1
R['voicing_breaks'] = {'count': len(breaks), 'times': breaks[:30]}

# ------------------------------------------------------------------ clicks (broadband HF impulses)
from scipy.signal import butter, sosfiltfilt
hp = sosfiltfilt(butter(4, 5000, 'hp', fs=sr, output='sos'), y)
H = 64
nf = len(hp) // H
e = 10 * np.log10(np.mean(hp[:nf * H].reshape(nf, H) ** 2, axis=1) + 1e-12)
from scipy.ndimage import median_filter
med = median_filter(e, size=31, mode='nearest')  # +-22 ms
lvl = 10 * np.log10(np.mean(y ** 2) + 1e-12)
cand = np.where((e - med > 12) & (e > lvl - 45))[0]
clicks = []
for c in cand:
    w = e[max(0, c - 3):c + 4] - med[max(0, c - 3):c + 4]
    if (w > 6).sum() <= 3:  # isolated: at most ~4 ms above med+6 dB
        t = c * H / sr
        if not clicks or t - clicks[-1] > 0.01:
            clicks.append(round(t, 3))
ons = np.array([s['start'] for s in syl_all if s['sec'] in ('chorusA', 'verse1')])
def off_onset(ts):
    # plosive bursts legitimately occur right after a syllable onset; only clicks away from onsets are artifacts
    return [t for t in ts if not np.any((t >= ons - 0.03) & (t <= ons + 0.07))]
R['clicks'] = {'count': len(clicks), 'off_onset': len(off_onset(clicks)), 'off_onset_times': off_onset(clicks)[:30],
               'times': clicks[:40]}

# also a waveform-discontinuity check: sample jumps far above the local derivative scale
dy = np.diff(y)
loc = median_filter(np.abs(dy), size=441, mode='nearest') + 1e-6
jumps = np.where((np.abs(dy) > 25 * loc) & (np.abs(dy) > 0.02))[0]
jt = []
for j in jumps:
    t = j / sr
    if not jt or t - jt[-1] > 0.01:
        jt.append(round(t, 3))
R['sample_jumps'] = {'count': len(jt), 'off_onset': len(off_onset(jt)), 'off_onset_times': off_onset(jt)[:30], 'times': jt[:40]}

# ------------------------------------------------------------------ noise floor in gaps
syl_s = sorted([s for s in syl_all if s['sec'] in ('chorusA', 'verse1')], key=lambda s: s['start'])
gaps = []
for s0, s1 in zip(syl_s[:-1], syl_s[1:]):
    a, b = s0['end'] + 0.12, s1['start'] - 0.08
    if b - a >= 0.3:
        gaps.append((round(a, 2), round(b, 2)))
a, b = syl_s[-1]['end'] + 0.25, args.end - 0.05
if b - a > 0.3:
    gaps.append((round(a, 2), round(b, 2)))
fr = 1024
nfr = len(y) // fr
rms = np.sqrt(np.mean(y[:nfr * fr].reshape(nfr, fr) ** 2, axis=1) + 1e-12)
db = 20 * np.log10(rms + 1e-9)
act_thr = np.percentile(rms, 90) * 0.25
act_db = 20 * np.log10(np.sqrt(np.mean(rms[rms > act_thr] ** 2)) + 1e-9)
gap_rows = []
for a, b in gaps:
    seg = y[int(a * sr):int(b * sr)]
    g = 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9)
    gap_rows.append((a, b, round(float(g), 1)))
gdb = np.array([g[2] for g in gap_rows]) if gap_rows else np.array([np.nan])
R['gaps'] = {'active_rms_dbfs': round(float(act_db), 1), 'n_gaps': len(gap_rows),
             'median_gap_dbfs': round(float(np.median(gdb)), 1), 'max_gap_dbfs': round(float(np.max(gdb)), 1),
             'median_gap_below_active_db': round(float(act_db - np.median(gdb)), 1),
             'rows': gap_rows}

# ------------------------------------------------------------------ spectral flatness in voiced frames
S = np.abs(librosa.stft(y, n_fft=2048, hop_length=441, center=True)) ** 2
flat = librosa.feature.spectral_flatness(S=S, power=1.0)[0]
tf = np.arange(len(flat)) * 441 / sr
vi = np.interp(tf, ta, (fa > 0).astype(float), left=0, right=0) > 0.5
fv = flat[vi]
R['flatness'] = {'voiced_frames': int(vi.sum()), 'median': round(float(np.median(fv)), 4) if len(fv) else None,
                 'pct_gt_0.20': round(float(np.mean(fv > 0.2) * 100), 2) if len(fv) else None,
                 'spikes_gt_0.30': int((fv > 0.3).sum()),
                 'spike_times': [round(float(t), 2) for t in tf[vi][fv > 0.3]][:20]}

# ------------------------------------------------------------------ level / clipping
R['level'] = {'peak': round(float(np.max(np.abs(y))), 4), 'active_rms_dbfs': round(float(act_db), 1),
              'n_clipped': int((np.abs(y) >= 0.999).sum())}

# ------------------------------------------------------------------ speaker similarity (resemblyzer)
if not args.no_spk:
    from resemblyzer import VoiceEncoder, preprocess_wav
    enc = VoiceEncoder('cpu', verbose=False)

    def emb16(x16):
        return enc.embed_utterance(preprocess_wav(x16, source_sr=16000))
    r, rsr = sf.read(args.ref_spk, dtype='float32', always_2d=True)
    r16 = librosa.resample(r.mean(1), orig_sr=rsr, target_sr=16000)
    er = emb16(r16)
    spk = {'whole': round(float(np.dot(emb16(y16[:int(20.4 * 16000)]), er)), 4)}
    for name, a, b, _, _ in SECTIONS:
        spk[name] = round(float(np.dot(emb16(y16[int(a * 16000):int(b * 16000)]), er)), 4)
    R['speaker_sim_V3'] = spk

def short(R):
    o = R['onset']; p = R['pitch']
    s = (f"onset med|e| A {o['chorusA']['median_abs_ms']}ms/{o['chorusA']['pct_within_60ms']}%<=60 "
         f"V1 {o['verse1']['median_abs_ms']}ms/{o['verse1']['pct_within_60ms']}%<=60 | "
         f"pitch med|d| {p['median_abs_st']}st, {p['pct_within_0.5st']}%<=0.5st, cov {p['coverage_pct']}% | "
         f"breaks {R['voicing_breaks']['count']} clicks(off-onset) {R['clicks']['off_onset']}/{R['clicks']['count']} jumps {R['sample_jumps']['off_onset']}/{R['sample_jumps']['count']} | "
         f"gap floor {R['gaps']['median_gap_dbfs']}dBFS ({R['gaps']['median_gap_below_active_db']}dB below active) | "
         f"flat>0.2 {R['flatness']['pct_gt_0.20']}% spikes {R['flatness']['spikes_gt_0.30']}")
    if 'speaker_sim_V3' in R:
        s += f" | spk V3 {R['speaker_sim_V3']}"
    return s

R['short'] = short(R)
print(json.dumps(R, ensure_ascii=False, indent=1))
print('SHORT:', R['label'], R['short'])
if args.json:
    json.dump(R, open(args.json, 'w'), ensure_ascii=False, indent=1)
