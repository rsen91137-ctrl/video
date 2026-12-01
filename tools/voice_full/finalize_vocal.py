"""Final dry V3 vocal on the song timeline (44.1 kHz mono float, exactly the instrumental's length).
  0-13.635 s  : the approved sample vocal (work/sample/vocal_v3_0_21.wav); its 'na' tail 13.42-13.635 (zeroed by the
                sample's 叮咚 paste) is restored from the same approved RVC run (rvc4_al)
  13.635-14.35: 叮咚 from the new run (RVC of the TTS-sung 叮咚; 10 ms crossfade in the na->叮 dip)
  14.35-19.95 : the approved sample vocal
  19.95-end   : the new run (rvc5_al); alternates from the appended section replace song spans when selected
usage: finalize_vocal.py RVC_AL.wav OUT.wav [--alt name,name] [--alt-map alt_map.json] [--extra SRC.wav:a-b ...]"""
import sys, json, argparse, numpy as np, soundfile as sf
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
V = SP + '/work/full/voice'
ap = argparse.ArgumentParser(); ap.add_argument('rvc'); ap.add_argument('out'); ap.add_argument('--alt', default='')
ap.add_argument('--alt-map', default=V + '/alt_map.json')
ap.add_argument('--ding-from', default='', help='take 13.635-14.35 from this aligned RVC file instead')
ap.add_argument('--ding-alt', default='', help='alt name whose 叮咚 to use (e.g. ding_old)')
ap.add_argument('--gain', action='append', default=[], help='a-b:dB post gain on a span (15 ms ramps)')
args = ap.parse_args()
SR = 44100; N = sf.info(SP + '/work/stems/instrumental.wav').frames
S = lambda t: int(round(t * SR))
def rd(p):
    y, sr = sf.read(p, dtype='float64', always_2d=True); assert sr == SR, p; return y.mean(1)
smp = rd(SP + '/work/sample/vocal_v3_0_21.wav'); r4 = rd(SP + '/work/sample/fix/rvc4/rvc4_al.wav'); r5 = rd(args.rvc)
amap = json.load(open(args.alt_map))['alts']
def pad(y): return np.pad(y, (0, max(0, N - len(y))))[:N]
smp, r4, r5s = pad(smp), pad(r4), pad(r5)
def ramp_w(a, b, fa, fb):
    w = np.zeros(N); ia, ib, Fa, Fb = S(a), S(b), max(1, S(fa)), max(1, S(fb))
    w[ia - Fa // 2:ia - Fa // 2 + Fa] = np.sin(np.linspace(0, np.pi / 2, Fa)) ** 2
    w[ia - Fa // 2 + Fa:ib - Fb // 2] = 1
    w[ib - Fb // 2:ib - Fb // 2 + Fb] = np.cos(np.linspace(0, np.pi / 2, Fb)) ** 2
    return w
def alt_sig(name):
    m = amap[name]; a, b, fa = m['song_a'], m['song_b'], m['file_a']
    y = np.zeros(N); seg = r5[S(fa):S(fa) + S(b - a)]; y[S(a):S(a) + len(seg)] = seg; return y, a, b
ding = r5s
if args.ding_from: ding = pad(rd(args.ding_from))
if args.ding_alt: ding = alt_sig(args.ding_alt)[0]
out = smp * ramp_w(0.0, 13.40, 0.0, 0.0)
out += r4 * ramp_w(13.40, 13.635, 0.0, 0.01)
out += ding * ramp_w(13.635, 14.35, 0.01, 0.02)
out += smp * ramp_w(14.35, 19.95, 0.02, 0.02)
# the RVC file holds alternates after the song part (from 132.0 s): the song part ends with the last outro tag
# ('絶対にそう', ~129.5 s) -> nothing after 130.5 s
out += r5s * ramp_w(19.95, 130.5, 0.02, 0.2)
SPL = {'p1b_tts': (35.95, 38.40), 'shuobaile_tts': (58.40, 59.245), 'bridge2_hybrid': (65.85, 72.25), 'bridge2_tts': (65.85, 72.78)}
for name in [x for x in args.alt.split(',') if x]:
    y, a, b = alt_sig(name); a2, b2 = SPL.get(name, (a + 0.05, b - 0.05))
    w = ramp_w(a2, b2, 0.02, 0.02)
    out = out * (1 - w) + y * w
for g in args.gain:
    span, db = g.split(':'); a, b = map(float, span.split('-'))
    e = np.ones(N); ia, ib, F = S(a), S(b), S(0.015); k = 10 ** (float(db) / 20)
    e[ia:ib] = k; e[ia - F:ia] = np.linspace(1, k, F); e[ib:ib + F] = np.linspace(k, 1, F); out *= e
sf.write(args.out, out.astype(np.float32), SR, subtype='FLOAT')
print(json.dumps({'out': args.out, 'frames': N, 'alts': args.alt, 'peak': round(float(np.abs(out).max()), 3)}))
