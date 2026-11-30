import os
import sys, numpy as np, soundfile as sf, parselmouth
SP = os.environ.get('MV_WORK', os.path.abspath('.'))
to,fo=np.load(SP+'/work/f0_orig_10ms.npy')
y,sr=sf.read(sys.argv[1]); y=y.mean(1) if y.ndim>1 else y
p=parselmouth.Sound(y,sr).to_pitch_ac(time_step=0.01,pitch_floor=120,pitch_ceiling=1100,voicing_threshold=0.5)
ta,fa=p.xs(),p.selected_array['frequency']
fa=np.interp(to,ta,fa)
def st(f): return np.where(f>0,12*np.log2(np.maximum(f,1)/440),np.nan)
so,sa=st(fo),st(fa)
for a in range(0,134,6):
    m=(to>=a)&(to<a+6)
    best=None
    for lag in range(-30,31,2):
        x=so[m]; z=np.roll(sa,lag)[m]
        v=~np.isnan(x)&~np.isnan(z)
        if v.sum()<30: continue
        d=np.abs(x[v]-z[v]); d=np.minimum(d,np.abs(d-12)); med=np.median(d)
        if best is None or med<best[1]: best=(lag*10,med,v.sum())
    x=so[m]; z=sa[m]; v=~np.isnan(x)&~np.isnan(z)
    d=np.abs(x[v]-z[v]); d=np.minimum(d,np.abs(d-12))
    print(f"{a:3d}-{a+6:3d}s  med|dSemi|@lag0={np.median(d) if v.sum() else float('nan'):5.2f}  best lag={best[0] if best else None}ms med={best[1] if best else float('nan'):.2f}  voiced_both={v.sum()}")
