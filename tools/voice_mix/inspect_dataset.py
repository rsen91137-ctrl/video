"""Inspect an RVC dataset zip (dataset/<name>/split_<i>.wav): counts, durations, sample rates, levels, noise floor,
HF content, clipping, a few spectrograms, and resemblyzer similarity of a sample of clips to the V3 reference.
usage: inspect_dataset.py DATASET.zip OUT_DIR"""
import sys, os, io, json, zipfile, re
import numpy as np, soundfile as sf, librosa

SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
zp, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
z = zipfile.ZipFile(zp)
names = [n for n in z.namelist() if n.lower().endswith('.wav')]
bad_layout = [n for n in names if not re.match(r'^dataset/[^/]+/split_\d+\.wav$', n)]
spk_dirs = sorted(set(n.split('/')[1] for n in names if n.count('/') >= 2))
rows = []
clips = {}
for n in names:
    data = z.read(n)
    y, sr = sf.read(io.BytesIO(data), dtype='float32', always_2d=True)
    info = sf.info(io.BytesIO(data))
    m = y.mean(1)
    dur = len(m) / sr
    fr = int(0.02 * sr)
    k = len(m) // fr
    r = np.sqrt(np.mean(m[:k * fr].reshape(k, fr) ** 2, 1) + 1e-12)
    db = 20 * np.log10(r)
    floor = float(np.percentile(db, 5))
    act = float(20 * np.log10(np.sqrt(np.mean(r[db > np.max(db) - 30] ** 2))))
    S = np.abs(librosa.stft(m, n_fft=2048, hop_length=512)) ** 2
    f = np.fft.rfftfreq(2048, 1 / sr)
    hf = float(10 * np.log10(S[f > 8000].sum() / (S.sum() + 1e-12) + 1e-12))
    flat = librosa.feature.spectral_flatness(S=S, power=1.0)[0]
    rows.append(dict(name=n, sr=sr, ch=info.channels, subtype=info.subtype, dur=round(dur, 2), peak=round(float(np.abs(m).max()), 3),
                     clipped=int((np.abs(m) >= 0.999).sum()), active_dbfs=round(act, 1), floor_db=round(floor, 1),
                     snr_db=round(act - floor, 1), hf_ratio_db=round(hf, 1), flat_med=round(float(np.median(flat)), 4)))
    clips[n] = (m, sr)
d = np.array([r['dur'] for r in rows])
summ = dict(zip=zp, zip_mb=round(os.path.getsize(zp) / 1e6, 1), n_wav=len(names), speakers=spk_dirs, bad_layout=bad_layout[:5],
            sample_rates=sorted(set(r['sr'] for r in rows)), channels=sorted(set(r['ch'] for r in rows)),
            subtypes=sorted(set(r['subtype'] for r in rows)),
            total_min=round(float(d.sum() / 60), 2), dur_min=round(float(d.min()), 2), dur_med=round(float(np.median(d)), 2),
            dur_max=round(float(d.max()), 2), n_lt_2s=int((d < 2).sum()), n_gt_10s=int((d > 10).sum()),
            peak_max=max(r['peak'] for r in rows), n_clipped_files=sum(1 for r in rows if r['clipped'] > 0),
            active_dbfs_med=float(np.median([r['active_dbfs'] for r in rows])),
            floor_db_med=float(np.median([r['floor_db'] for r in rows])), floor_db_max=float(max(r['floor_db'] for r in rows)),
            snr_db_min=float(min(r['snr_db'] for r in rows)), hf_ratio_db_med=float(np.median([r['hf_ratio_db'] for r in rows])),
            flat_med=float(np.median([r['flat_med'] for r in rows])))
# outliers
summ['noisiest'] = sorted(rows, key=lambda r: -r['floor_db'])[:3]
summ['lowest_snr'] = sorted(rows, key=lambda r: r['snr_db'])[:3]
# F0 range of the dataset (speech register) vs the song's F0
try:
    import parselmouth
    f0s = []
    for n in names[::max(1, len(names) // 25)]:
        m, sr = clips[n]
        p = parselmouth.Sound(m.astype(np.float64), sr).to_pitch_ac(time_step=0.01, pitch_floor=70, pitch_ceiling=800)
        fa = p.selected_array['frequency']
        f0s += list(fa[fa > 0])
    f0s = np.array(f0s)
    summ['f0_hz_p5_p50_p95'] = [round(float(np.percentile(f0s, q)), 1) for q in (5, 50, 95)]
except Exception as e:
    summ['f0_err'] = str(e)
# speaker similarity to the V3 reference for a sample of clips
try:
    from resemblyzer import VoiceEncoder, preprocess_wav
    enc = VoiceEncoder('cpu', verbose=False)
    r, rsr = sf.read(SP + '/work/voices/V3_温柔御姐.wav', dtype='float32', always_2d=True)
    er = enc.embed_utterance(preprocess_wav(librosa.resample(r.mean(1), orig_sr=rsr, target_sr=16000), source_sr=16000))
    sims = []
    for n in names[::max(1, len(names) // 20)]:
        m, sr = clips[n]
        e = enc.embed_utterance(preprocess_wav(librosa.resample(m, orig_sr=sr, target_sr=16000), source_sr=16000))
        sims.append(float(np.dot(e, er)))
    summ['spk_sim_V3_sample'] = dict(n=len(sims), min=round(min(sims), 3), med=round(float(np.median(sims)), 3), max=round(max(sims), 3))
except Exception as e:
    summ['spk_err'] = str(e)
# spectrogram montage of 4 clips
try:
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    pick = [names[i] for i in np.linspace(0, len(names) - 1, 4).astype(int)]
    fig, ax = plt.subplots(4, 1, figsize=(12, 10))
    for a, n in zip(ax, pick):
        m, sr = clips[n]
        S = librosa.amplitude_to_db(np.abs(librosa.stft(m, n_fft=2048, hop_length=256)), ref=np.max)
        a.imshow(S, origin='lower', aspect='auto', extent=[0, len(m) / sr, 0, sr / 2], vmin=-80, vmax=0, cmap='magma')
        a.set_ylim(0, 16000)
        a.set_title(n, fontsize=8)
    plt.tight_layout()
    plt.savefig(os.path.join(out, 'dataset_specs.png'), dpi=60)
except Exception as e:
    summ['plot_err'] = str(e)
json.dump(dict(summary=summ, rows=rows), open(os.path.join(out, 'dataset_inspect.json'), 'w'), ensure_ascii=False, indent=1)
print(json.dumps(summ, ensure_ascii=False, indent=1))
