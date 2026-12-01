import sys, numpy as np, soundfile as sf, librosa
from resemblyzer import VoiceEncoder, preprocess_wav
SP='/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
enc=VoiceEncoder(device='cpu',verbose=False)
def E(p,a,b):
    x,sr=sf.read(p,dtype='float32'); x=x.mean(1) if x.ndim>1 else x; x=x[int(a*sr):int(b*sr)]
    return enc.embed_utterance(preprocess_wav(librosa.resample(x,orig_sr=sr,target_sr=16000),source_sr=16000))
cos=lambda a,b: float(np.dot(a,b)/np.linalg.norm(a)/np.linalg.norm(b))
W=SP+'/work/sample/'; O=SP+'/work/stems/vocals.wav'; V3=SP+'/work/voices/V3_温柔御姐.wav'
ref=E(V3,0,999)
items={'final':W+'vocal_v3_0_21.wav','orig':O,'guide3':W+'guide_0_21.wav','guide4':W+'fix/guide_v4.wav','rvc3':W+'rvc/rvc3.wav','rvc4':W+'fix/rvc4/rvc4_al.wav'}
emb={k:(E(p,0.2,12.6),E(p,13.5,19.9)) for k,p in items.items()}
print('vs V3      chorus  verse')
for k,(c,v) in emb.items(): print(f'{k:8s} {cos(c,ref):.3f}  {cos(v,ref):.3f}')
print('final verse ~ orig verse', round(cos(emb['final'][1],emb['orig'][1]),3), '| final chorus ~ orig chorus', round(cos(emb['final'][0],emb['orig'][0]),3))
print('rvc3 verse ~ rvc4 verse', round(cos(emb['rvc3'][1],emb['rvc4'][1]),3), '| guide4 chorus ~ rvc4 chorus', round(cos(emb['guide4'][0],emb['rvc4'][0]),3), '| guide4 verse ~ rvc4 verse', round(cos(emb['guide4'][1],emb['rvc4'][1]),3))
import pyworld as pw
for k in ('orig','final'):
    x,sr=sf.read(items[k],dtype='float64'); x=x.mean(1) if x.ndim>1 else x
    f,_=pw.harvest(x,sr,f0_floor=90,f0_ceil=1100,frame_period=10)
    for a,b in ((0.2,12.6),(13.5,19.9)):
        g=f[int(a*100):int(b*100)]; g=g[g>0]; print(k,a,b,'F0 median %.0f Hz p10 %.0f p90 %.0f'%(np.median(g),np.percentile(g,10),np.percentile(g,90)))
    s=x[int(5.75*sr):int(6.6*sr)]; print(k,'5.75-6.6 RMS dB %.1f'%(20*np.log10(np.sqrt((s**2).mean())+1e-9)))
x,sr=sf.read(V3,dtype='float64'); x=x.mean(1) if x.ndim>1 else x; f,_=pw.harvest(x,sr,f0_floor=70,f0_ceil=800,frame_period=10); g=f[f>0]
print('V3 speech F0 median %.0f p10 %.0f p90 %.0f'%(np.median(g),np.percentile(g,10),np.percentile(g,90)))
