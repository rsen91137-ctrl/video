import sys, numpy as np, soundfile as sf, pyworld as pw
p=sys.argv[1]; a,b=float(sys.argv[2]),float(sys.argv[3]); step=float(sys.argv[4]) if len(sys.argv)>4 else 0.04
i=sf.info(p); sr=i.samplerate
y,_=sf.read(p,start=int(a*sr),stop=int(b*sr),dtype='float64',always_2d=True); y=y.mean(1)
f0,t=pw.harvest(y,sr,f0_floor=120,f0_ceil=900,frame_period=step*1000)
f=int(step*sr); n=len(y)//f; r=20*np.log10(np.sqrt((y[:n*f].reshape(n,f)**2).mean(1))+1e-7)
print(' '.join(f'{a+k*step:.2f}:{int(f0[k])}/{int(r[k])}' for k in range(min(n,len(f0)))))
