"""A singer made of the free speaking voice Kokoro 82M v1.1-zh (Apache 2.0): its own encoder and decoder, but how long every sound lasts, the pitch and the loudness come from a score.
The voice is a blend of four of its speakers, so it is nobody's own. No recording and no song goes in.
Needs: pip install torch (cpu) transformers loguru attrs huggingface_hub soundfile scipy pyworld; pip install --no-deps kokoro==0.9.4; and the model in the folder KOKORO:
  huggingface-cli download hexgrad/Kokoro-82M-v1.1-zh config.json kokoro-v1_1-zh.pth --include "voices/zf*" --local-dir KOKORO
  python3 art/sky/snow/song_voice.py --cues     writes MOUTH in web/sky/echo/snow/cues.js (needs nothing but python)
  sung(syllables, score, pack(BLEND), tr, bpm, up) -> sound at 24000, what was meant     syllables [(initial, final, tone)]   score [(beat, beats, midi)]
Learnt on the way: the model lets a long vowel die away to nothing, so its loudness is written from the score; notes above b4 break, so they are sung `up` half tones lower and played faster."""
import sys, os, re
from pathlib import Path
# ---------------------------------------------------------------- the song: words, sounds, notes. T (seconds) -> words, "initial final tone" of each, [beats rest or (note, beats)]
N={'D4':62,'E4':64,'F4':66,'A4':69,'B4':71,'D5':74}  # F4 stands for F sharp
def L(words,sounds,notes):
    s=[tuple(x.split('.')) for x in sounds.split()]; b=0; q=[]
    for x in notes.split():
        n,l=x.split(':'); l=float(l)
        if n!='r': q.append((b,l,N[n]))
        b+=l
    assert len(s)==len(q)==len(words),(words,len(s),len(q)); return dict(words=words,syl=[(a,f,int(t)) for a,f,t in s],score=q,beats=b)
SONG={
 12:L('风里有谁在叫我','f.eng.1 l.i.3 .iou.3 sh.ei.2 z.ai.4 j.iao.4 .uo.3','D4:1 E4:1 F4:1 A4:1 F4:1 E4:1 D4:2'),
 18:L('脚下的雪还记得','j.iao.3 x.ia.4 d.e.5 x.ve.3 h.ai.2 j.i.4 d.e.5','E4:1 F4:1 A4:1 B4:1 A4:1 F4:1 E4:2'),
 24:L('我走过好长的路','.uo.3 z.ou.3 g.uo.4 h.ao.3 ch.ang.2 d.e.5 l.u.4','r:.5 F4:.5 A4:1 B4:.5 A4:1.5 F4:1 E4:.5 F4:2.5'),
 30:L('原来家一直等我','.van.2 l.ai.2 j.ia.1 .i.4 zh.iii.2 d.eng.3 .uo.3','A4:1 F4:1 E4:1 D4:1 E4:1 F4:1 E4:2'),
 36:L('手心里有一点光','sh.ou.3 x.in.1 l.i.3 .iou.3 .i.4 d.ian.3 g.uang.1','r:.5 E4:.5 F4:.5 A4:.5 F4:1 A4:.5 B4:.5 A4:3 r:1'),
 42:L('你陪我把它点亮','n.i.3 p.ei.2 .uo.3 b.a.3 t.a.1 d.ian.3 l.iang.4','F4:.5 F4:.5 A4:1 A4:1 B4:1 A4:.5 B4:1.5 r:2'),
 48:L('我回来了我的雪','.uo.3 h.uei.2 l.ai.2 l.e.5 .uo.3 d.e.5 x.ve.3','F4:.5 B4:.5 A4:1 D5:2 B4:1 A4:1 F4:2'),
 54:L('一片一片搭成家','.i.2 p.ian.4 .i.2 p.ian.4 d.a.1 ch.eng.2 j.ia.1','E4:.5 A4:.5 F4:1 B4:2 A4:1 F4:1 E4:2'),
 60:L('我是谁我知道了','.uo.3 sh.iii.4 sh.ei.2 .uo.3 zh.iii.1 d.ao.4 l.e.5','F4:1 B4:1 A4:2 B4:.5 D5:.5 B4:1 A4:2'),
 66:L('我回来了门开着','.uo.3 h.uei.2 l.ai.2 l.e.5 m.en.2 k.ai.1 zh.e.5','F4:.5 B4:.5 A4:1 D5:2 B4:1 D5:1 A4:2'),
 78:L('我回来了我的雪','.uo.3 h.uei.2 l.ai.2 l.e.5 .uo.3 d.e.5 x.ve.3','F4:.5 B4:.5 A4:1 D5:2 B4:1 A4:1 F4:2'),
 84:L('有你们就是家','.iou.3 n.i.3 m.en.5 j.iou.4 sh.iii.4 j.ia.1','A4:1 B4:1 D5:2 B4:1 A4:1 D5:6'),
}
HUM=[(0,2,69),(2,1,66),(3,1,64),(4,2,66),(6,2,69)]  # at 72
OPEN={'a':1,'ia':.95,'ua':.95,'ai':.9,'ao':.85,'iao':.8,'ang':.9,'iang':.85,'uang':.85,'an':.8,'ian':.65,'van':.6,'e':.55,'o':.6,'uo':.6,'ve':.5,'ei':.5,'uei':.45,'ou':.55,'iou':.5,'eng':.5,'en':.45,'in':.3,'i':.25,'iii':.25,'u':.2}
def mouth():
    o=[]
    for T,l in SONG.items():
        for i,((c,f,_),(b,n,_)) in enumerate(zip(l['syl'],l['score'])):
            a=T+b*.75; e=a+n*.75; k=OPEN[f]; shut=.0 if c in ('b','p','m','f') else .12 if c else k*.6
            o+=[(a-.09,shut),(a+.07,k)]; last=i+1==len(l['syl']) or l['score'][i+1][0]>b+n+.01
            if n*.75>.6: o.append((e-.22,k*.85))
            if last: o.append((e-.12,0))
    return o
def cues(path=Path(__file__).resolve().parents[3]/'web/sky/echo/snow/cues.js'):
    s=path.read_text(); i=s.index('export const MOUTH'); r=lambda v:re.sub(r'\.?0+$','',f'{v:.2f}') or '0'
    m=[f'[{r(a)}, {r(k)}]' for a,k in mouth()]; path.write_text(s[:i]+'export const MOUTH = [\n'+''.join('  '+', '.join(m[j:j+12])+',\n' for j in range(0,len(m),12))+'];\n'); return len(m)
if __name__=='__main__' and '--cues' in sys.argv: print('mouth:',cues(),'moments'); sys.exit()
# ---------------------------------------------------------------- the singer
import types, numpy as np, torch, soundfile as sf
for n in ('misaki','misaki.en','misaki.espeak'): sys.modules.setdefault(n, types.ModuleType(n))
D=os.path.join(os.path.dirname(torch.__file__),'..','kokoro'); pk=types.ModuleType('kokoro'); pk.__path__=[D]; sys.modules['kokoro']=pk
from kokoro.model import KModel
K=os.environ.get('KOKORO','KOKORO'); SR=24000; FR=600; HOLD=4.; LONG=22
ZH={"b":"ㄅ","p":"ㄆ","m":"ㄇ","f":"ㄈ","d":"ㄉ","t":"ㄊ","n":"ㄋ","l":"ㄌ","g":"ㄍ","k":"ㄎ","h":"ㄏ","j":"ㄐ","q":"ㄑ","x":"ㄒ","zh":"ㄓ","ch":"ㄔ","sh":"ㄕ","r":"ㄖ","z":"ㄗ","c":"ㄘ","s":"ㄙ","a":"ㄚ","o":"ㄛ","e":"ㄜ","ie":"ㄝ","ai":"ㄞ","ei":"ㄟ","ao":"ㄠ","ou":"ㄡ","an":"ㄢ","en":"ㄣ","ang":"ㄤ","eng":"ㄥ","er":"ㄦ","i":"ㄧ","u":"ㄨ","v":"ㄩ","ii":"ㄭ","iii":"十","ve":"月","ia":"压","ian":"言","iang":"阳","iao":"要","in":"阴","ing":"应","iong":"用","iou":"又","ong":"中","ua":"穵","uai":"外","uan":"万","uang":"王","uei":"为","uen":"文","ueng":"瓮","uo":"我","van":"元","vn":"云"}
m=KModel(repo_id='x',config=K + '/config.json',model=K + '/kokoro-v1_1-zh.pth').eval()
hz=lambda n:440*2**((n-69)/12)
def pack(names,w=None):
    v=[torch.load(f'{K}/voices/{n}.pt',weights_only=True) for n in names]; w=w or [1/len(v)]*len(v); return sum(a*b for a,b in zip(v,w))
# how a long note is formed: (glide in, frames), the vowel that is held, (close, frames)
FORM={'ua':(('u',3),'a',None),'uo':(('u',3),'o',None),'ia':(('i',3),'a',None),'iang':(('i',3),'ang',None),'uang':(('u',3),'ang',None),'ian':(('i',3),'an',None),'ie':(('i',2),'ie',None),'uai':(('u',3),'ai',None),'iao':(('i',3),'ao',None)}
USE={'iao'}
def tokens(syl,long=()):  # [(initial, final, tone)] -> ids and which syllable, which part
    ids,tag=[0],[(-1,'s')]
    for i,(c,f,t) in enumerate(syl):
        if c: ids.append(m.vocab[ZH[c]]); tag.append((i,'c'))
        if i in long and f in USE:
            A,B,Z=FORM[f]
            if A: ids.append(m.vocab[ZH[A[0]]]); tag.append((i,'g%d'%A[1]))
            ids.append(m.vocab[ZH[B]]); tag.append((i,'v'))
            if Z: ids.append(m.vocab[ZH[Z[0]]]); tag.append((i,'z%d'%Z[1]))
        else: ids.append(m.vocab[ZH[f]]); tag.append((i,'v'))
        ids.append(m.vocab[str(t)]); tag.append((i,'t'))
    ids+= [m.vocab['.'],0]; tag+=[(-1,'e'),(-1,'e')]; return torch.LongTensor([ids]),tag
@torch.no_grad()
def encode(ids,ref):
    L=torch.LongTensor([ids.shape[1]]); mask=torch.zeros(1,ids.shape[1],dtype=torch.bool); b=m.bert(ids,attention_mask=(~mask).int()); d_en=m.bert_encoder(b).transpose(-1,-2); s=ref[:,128:]
    d=m.predictor.text_encoder(d_en,s,L,mask); x,_=m.predictor.lstm(d); dur=torch.sigmoid(m.predictor.duration_proj(x)).sum(-1).squeeze(0); return d,dur,m.text_encoder(ids,L,mask),s
def curve(notes,T,t0,sec=.0125,vib=.35,rng=None):  # notes: (start s, end s, midi). Slides, a small dip before a note, vibrato that comes late, a little human drift
    t=t0+np.arange(T)*sec; c=np.full(T,notes[0][2],float)
    for k,(a,b,n) in enumerate(notes):
        if k:
            p=notes[k-1][2]; w=.045 if abs(n-p)<3 else .06; g=1/(1+np.exp(-(t-a+.02)/(w/3.2))); c=c+(n-p)*g
            c+= (.45 if n>p else -.3)*np.exp(-((t-a-.085)/.035)**2)*min(1,abs(n-p)/3)*.5
    for a,b,n in notes:
        if b-a>.55: on=np.clip((t-a-.28)/.35,0,1)*np.clip((b-t)/.12,0,1); c+=vib*on*np.sin(2*np.pi*5.4*(t-a-.28))
    r=rng or np.random.default_rng(3); dr=np.cumsum(r.standard_normal(T)); dr=np.convolve(dr-np.convolve(dr,np.ones(81)/81,'same'),np.ones(9)/9,'same'); c+=.06*dr/(dr.std()+1e-9); return c
@torch.no_grad()
def line(syl,score,voice,bpm=80,tr=0,lead=.35,tail=.5,tones=None,energy=1.,vib=.35,speed=1.,seed=3,pred=False,air=0.):
    """score: [(beat, beats, midi or [(part of the length, midi), ...])]. The vowel starts on the beat, the consonant just before it."""
    syl=[(c,f,tones if tones else t) for c,f,t in syl]; q=60/bpm/.025; ids,tag=tokens(syl,[i for i,x in enumerate(score) if x[1]*q>=LONG]); ref=voice[min(len(tag)-3,509)]; ref=ref.reshape(1,-1); d,nat,t_en,s=encode(ids,ref)
    on=[int(round(lead/.025+b*q)) for b,_,_ in score]; end=[int(round(lead/.025+(b+l)*q)) for b,l,_ in score]; dur=[0]*len(tag); cl=[0]*len(syl)
    for j,(i,k) in enumerate(tag):
        if k=='c': cl[i]=int(np.clip(round(float(nat[j])*speed),2,8))
    for i in range(1,len(syl)): cl[i]=min(cl[i],max(1,(on[i]-on[i-1])//2))
    for j,(i,k) in enumerate(tag):
        if k=='c': dur[j]=cl[i]
        elif k=='v':
            stop=end[i]; stop=min(stop,on[i+1]-cl[i+1]) if i+1<len(syl) else stop; n=max(2,stop-on[i]); tl=min(2,n//3); dur[j]=n-tl-sum(int(g[1:]) for ii,g in tag if ii==i and g[0] in 'gz')
        elif k[0] in 'gz': dur[j]=int(k[1:])
        elif k=='t': dur[j]=min(2,max(0,(max(2,(min(end[i],on[i+1]-cl[i+1]) if i+1<len(syl) else end[i])-on[i])))//3)
    dur[0]=on[0]-cl[0]; gaps={}
    out=[];
    for j,(i,k) in enumerate(tag):
        out+=[j]*dur[j]
        if k=='t' and i+1<len(syl):
            gap=on[i+1]-cl[i+1]-len(out); out+=[-1]*max(0,gap)
    T0=len(out); out+=[len(tag)-2]*4+[len(tag)-1]*int(tail/.025); idx=torch.tensor([o if o>=0 else len(tag)-1 for o in out]); T=len(out)
    al=torch.zeros(ids.shape[1],T); al[idx,torch.arange(T)]=1; al=al[None]; en=d.transpose(-1,-2)@al; F0,N=m.predictor.F0Ntrain(en,s); asr=t_en@al
    notes=[]; 
    for i,(b,l,n) in enumerate(score):
        a,e=on[i]*.025,end[i]*.025
        if isinstance(n,(int,float)): notes.append((a,e,n+tr))
        else:
            u=a
            for part,nn in n: notes.append((u,u+(e-a)*part,nn+tr)); u+=(e-a)*part
    c=curve(notes,2*T,0,vib=vib,rng=np.random.default_rng(seed)); f=torch.tensor(hz(c),dtype=torch.float32)[None]; f0p=F0.reshape(1,-1)
    if not pred: F=torch.where(f0p<20,f0p*0,f)
    else: F=f0p
    vo=np.zeros(2*T); par=np.array([(tag[o][1] if tag[o][1][0] not in 'gz' else 'v') if o>=0 else 'p' for o in out]).repeat(2)
    # every vowel is voiced from its first moment to its last, whatever the speaker would have done
    F=torch.where(torch.tensor(np.isin(par,['v','t']))[None],f,F) if not pred else F
    N=N.clone()
    if not pred:  # hold the breath: loudness of a vowel from the score, its first moments and its end as the speaker does them
        nn=N[0].numpy().copy(); tt=np.arange(2*T)*.0125
        for i in range(len(syl)):
            a0,e0=on[i]*2,min(end[i],on[i+1]-cl[i+1] if i+1<len(syl) else end[i])*2; L_=e0-a0; pk=np.clip(nn[a0:a0+min(L_,16)].max(),4.6,HOLD+.8); u=np.arange(L_)/max(1,L_); w=pk+(HOLD-pk)*np.clip(np.arange(L_)/24,0,1); w=w-(1.6*np.clip((u-.82)/.18,0,1) if L_>56 else 0); at=np.clip((np.arange(L_)+1)/7,0,1); nn[a0:e0]=np.where(np.arange(L_)<7,nn[a0:e0]*(1-at)+w*at,w)
        N=torch.tensor(nn,dtype=torch.float32)[None]
    torch.manual_seed(seed); audio=m.decoder(asr,F,N*energy,ref[:,:128]).squeeze().numpy(); return audio.astype(float),dict(F=F.numpy()[0],f0p=f0p.numpy()[0],N=N.numpy().reshape(-1),notes=notes,par=par,curve=c,lead=lead,dur=dur,nat=nat.numpy())
import pyworld as pw
from scipy.signal import resample_poly, butter, sosfiltfilt
from scipy.ndimage import gaussian_filter1d
BLEND=['zf_092','zf_038','zf_077','zf_042']
def sung(syl,score,v,tr=-3,bpm=80,up=0,level=True,sm=.8,**k):
    """up: sing this many half tones lower and slower, then play it faster: high notes stay whole and the voice gets a little lighter."""
    r=2**(up/12); a,q=line(syl,score,v,tr=tr-up,bpm=bpm/r,lead=.35*r,tail=.6*r,**k)
    if up: n=int(len(a)/r); X=np.fft.rfft(a); a=np.interp(np.arange(n)*r,np.arange(len(a)),a) if r<1.03 else resample_poly(a,1000,int(round(1000*r)))
    q['notes']=[(s/r,e/r,n+up) for s,e,n in q['notes']]
    if level:  # one breath carries a phrase: the vowels lie on one gentle bow instead of dying away one by one
        w=int(.02*SR); e=np.sqrt(np.convolve(a**2,np.hanning(2*w)/w,'same'))+1e-6; L=20*np.log10(e); ref=np.percentile(L,85); t=np.arange(len(a))/SR; want=np.full(len(a),-99.)
        for s,f,n in q['notes']:
            z=(t>=s+.05)&(t<f-.05); u=(t[z]-s)/(f-s); d=f-s; want[z]=ref+(n-(66+tr))*.18+(1.5*np.sin(np.pi*np.clip(u*1.1,0,1)) if d>.7 else 0)-(4*np.clip((u-.8)/.2,0,1) if d>1 else 0)
        g=np.where(want>-90,np.clip((want-L)*sm,-7,11),0); g=gaussian_filter1d(g,.025*SR); a=a*10**(g/20)
    return a,q
