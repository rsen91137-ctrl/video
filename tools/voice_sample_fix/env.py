import sys, numpy as np, soundfile as sf
SP='/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
F={'ours':SP+'/work/sample/vocal_v3_0_21.wav','prev':SP+'/work/sample/vocal_v3_0_21_prev.wav','orig':SP+'/work/stems/vocals.wav'}
def env(p,a,b,w=0.02):
    i=sf.info(p); sr=i.samplerate
    y,_=sf.read(p,start=int(a*sr),stop=int(b*sr),dtype='float64',always_2d=True); y=y.mean(1)
    f=int(w*sr); n=len(y)//f
    return 20*np.log10(np.sqrt((y[:n*f].reshape(n,f)**2).mean(1))+1e-7)
for a,b in [tuple(map(float,x.split('-'))) for x in sys.argv[1:]]:
    print(f'--- {a}-{b} (20ms dBFS)')
    for k,p in F.items(): print(f'{k:5s}',' '.join('%4.0f'%v for v in env(p,a,b)))
