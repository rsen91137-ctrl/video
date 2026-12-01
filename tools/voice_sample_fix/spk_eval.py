import sys, numpy as np, soundfile as sf, librosa
from resemblyzer import VoiceEncoder, preprocess_wav
SP='/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
enc=VoiceEncoder(device='cpu',verbose=False)
def load(p,a=None,b=None):
    x,sr=sf.read(p,dtype='float32'); x=x.mean(1) if x.ndim>1 else x
    if a is not None: x=x[int(a*sr):int(b*sr)]
    return preprocess_wav(librosa.resample(x,orig_sr=sr,target_sr=16000),source_sr=16000)
E=lambda w: enc.embed_utterance(w)
cos=lambda a,b: float(np.dot(a,b)/np.linalg.norm(a)/np.linalg.norm(b))
ref=E(load(SP+'/work/voices/V3_温柔御姐.wav')); O=SP+'/work/stems/vocals.wav'; oc=E(load(O,0,12.6))
for arg in sys.argv[1:]:
    name,p=arg.split('=',1)
    c=E(load(p,0,12.6)); v=E(load(p,13.5,19.9)); w=E(load(p,0,19.9))
    segs=[cos(E(load(p,a,b)),ref) for a,b in ((0,3),(3,6.2),(6.6,9.5),(9.5,12.6))]
    print(f'{name}: chorus~V3 {cos(c,ref):.3f} verse~V3 {cos(v,ref):.3f} whole~V3 {cos(w,ref):.3f} chorus~verse {cos(c,v):.3f} chorus~origchorus {cos(c,oc):.3f} | 3s segs~V3 '+' '.join(f'{s:.3f}' for s in segs))
