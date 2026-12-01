import numpy as np, soundfile as sf, librosa, re, json, sys, parselmouth
from faster_whisper import WhisperModel
import onnxruntime, ctc_forced_aligner as cfa
from pypinyin import lazy_pinyin
SP='/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
m=WhisperModel(SP+'/models/fw-large-v3',device='cpu',compute_type='int8',cpu_threads=4)
sess=onnxruntime.InferenceSession(SP+'/models/ctc_aligner.onnx',providers=['CPUExecutionProvider']); tok=cfa.Tokenizer()
def align(y16,a,b,units):
    em,stride=cfa.generate_emissions(sess,y16[int(a*16000):int(b*16000)],batch_size=1); ts,tx=[],[]
    for u in units:
        r=re.sub(r"[^a-z]",'',' '.join(lazy_pinyin(u)).lower()); ts+=['<star>',' '.join(list(r))]; tx+=['<star>',u]
    sg,sc,blank=cfa.get_alignments(em,ts,tok); spans=cfa.get_spans(ts,sg,blank)
    return [(a+r['start'],a+r['end'],r['score']) for r in cfa.postprocess_results(tx,spans,stride,sc)]
T2S=str.maketrans('雲藍觀測習總類調查令端','云蓝观测习总类调查令端')
norm=lambda h: ''.join(ch for ch in h.translate(T2S) if '一'<=ch<='鿿')
def ed(h,r):
    d=np.arange(len(r)+1)
    for i,c in enumerate(h,1):
        nd=d.copy(); nd[0]=i
        for j,rc in enumerate(r,1): nd[j]=min(d[j]+1,nd[j-1]+1,d[j-1]+(c!=rc))
        d=nd
    return int(d[-1])
ot,of0=np.load(SP+'/work/orig_f0.npy')
TAB={'叮咚':[13.64,13.86],'收到云端指令':[15.02,15.26,15.46,15.66,15.84,16.08],'下凡蓝星':[17.24,17.50,17.68,17.88],'观测凡人习性':[18.30,18.50,18.72,18.92,19.10,19.30]}
W=json.loads(sys.argv[1]); res={}
for t,ws in W.items():
    y,sr=sf.read('sep_%s/vocals.wav'%t,dtype='float32',always_2d=True); y=y.mean(1); y16=librosa.resample(y,orig_sr=sr,target_sr=16000)
    p=parselmouth.Sound(y.astype(np.float64),sr).to_pitch_ac(0.01,100,1000); pt=p.xs(); pf=p.selected_array['frequency']
    for ref,a,b in ws:
        segs,_=m.transcribe(y16[int(a*16000):int(b*16000)],language='zh',beam_size=5,vad_filter=False,condition_on_previous_text=False,temperature=0.0,without_timestamps=True)
        h=norm(''.join(s.text for s in segs)); acc=max(0,1-ed(h,ref)/len(ref)); pacc=max(0,1-ed(lazy_pinyin(h),lazy_pinyin(ref))/len(ref))
        on=[g[0] for g in align(y16,a,b,list(ref))]
        devs=[]
        for k in range(len(ref)):
            s0=on[k]+0.03; s1=(on[k+1] if k+1<len(on) else on[k]+0.25)-0.02
            m1=(pt>=s0)&(pt<s1)&(pf>0); tk=np.median(12*np.log2(pf[m1]/440)+69) if m1.sum()>2 else np.nan
            tt=TAB[ref][k]; tn=(TAB[ref][k+1] if k+1<len(ref) else tt+0.25)
            m2=(ot>=tt+0.03)&(ot<tn-0.02)&(of0>0); oo=np.median(12*np.log2(of0[m2]/440)+69) if m2.sum()>2 else np.nan
            d=tk-oo; devs.append(None if d!=d else round(float(d-12*np.round(d/12)),1))
        dur_t=on[-1]-on[0]; dur_o=TAB[ref][-1]-TAB[ref][0]
        res[f'{t}:{ref}']={'take':t,'text':ref,'win':[a,b],'hyp':h,'acc':round(acc,2),'pacc':round(pacc,2),'on':[round(x,3) for x in on],'pitch_dev':devs,'stretch':round(dur_o/max(1e-3,dur_t),2)}
        print(t,ref,'->',h,'acc %.2f pin %.2f'%(acc,pacc),'| on',[round(x,2) for x in on],'| stretch %.2f'%(dur_o/max(1e-3,dur_t)),'| pitch dev',devs,flush=True)
json.dump(res,open('v1_phr.json','w'),ensure_ascii=False,indent=1)
