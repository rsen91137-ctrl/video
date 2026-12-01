"""per-phrase ASR accuracy (reviewer settings). usage: asr_eval.py name=path[@offset] ..."""
import numpy as np, subprocess, sys
from faster_whisper import WhisperModel
from pypinyin import lazy_pinyin
SP='/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
T2S=str.maketrans('雲藍觀測習總類調查令雲端','云蓝观测习总类调查令云端')
def norm(h): return ''.join(ch for ch in h.translate(T2S) if '一'<=ch<='鿿')
def ed(h,r):
    d=np.arange(len(r)+1)
    for i,c in enumerate(h,1):
        nd=d.copy(); nd[0]=i
        for j,rc in enumerate(r,1): nd[j]=min(d[j]+1,nd[j-1]+1,d[j-1]+(c!=rc))
        d=nd
    return d[-1]
def seg(path,a,b):
    a=max(0,a)
    raw=subprocess.run(['ffmpeg','-v','error','-ss',str(a),'-t',str(b-a),'-i',path,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(raw,np.float32)
m=WhisperModel(SP+'/models/fw-large-v3',device='cpu',compute_type='int8',cpu_threads=4)
PH=[(13.4,14.4),(14.85,16.5),(17.05,18.2),(18.2,19.9)]
OURS=['叮咚','收到云端指令','下凡蓝星','观测凡人习性']
for arg in sys.argv[1:]:
    name,p=arg.split('=',1); off=0.0
    if '@' in p: p,o=p.rsplit('@',1); off=float(o)
    hyp=[];E=0;L=0;acc=[]
    for (a,b),r in zip(PH,OURS):
        segs,_=m.transcribe(seg(p,a-off,b-off),language='zh',beam_size=5,vad_filter=False,condition_on_previous_text=False,temperature=0.0,without_timestamps=True)
        h=norm(''.join(s.text for s in segs)); hyp.append(h); e=ed(h,r); E+=e; L+=len(r); acc.append(1-e/len(r))
    pa=[1-ed(lazy_pinyin(h),lazy_pinyin(r))/len(r) for h,r in zip(hyp,OURS)]
    print(name,'|',' / '.join(hyp),'| per-phrase',' '.join('%.2f'%x for x in acc),'| char acc %.2f'%(1-E/L),'| pinyin',' '.join('%.2f'%x for x in pa),flush=True)
