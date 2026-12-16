#!/usr/bin/env python3
"""先生の効果音（Firefly で作った SE1.wav〜SE50.wav、SE4_1 のような番号_n は同じ場面の別の音）を
data/SND2.js（window.SND_B64 に足す mp3 の base64）にする。
  python3 tools/snd_pack.py <wav のフォルダ>
・1チャンネル・44.1kHz・64kbps の mp3。いちばん大きい所を −1dB にそろえる（場面ごとの大きさは src/snd2.js の SND2CFG）。
・くり返す音（LOOPS）は、おわりと はじめを 0.25〜0.5秒 かさねて、つなぎ目が聞こえないようにする。
・ほかの音は、前とうしろの無音を切る。元の wav はリポジトリに入れない。"""
import subprocess,numpy as np,os,sys,glob,base64,re,json
SR=44100;LOOPS={6,10,11,12,15,29,36,37,39,49}
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def load(f):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(b,dtype=np.float32).copy()
def mp3(x):
    return subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k','-f','mp3','-'],input=x.astype(np.float32).tobytes(),capture_output=True,check=True).stdout
out={}
for f in sorted(glob.glob(os.path.join(sys.argv[1],'SE*.wav')),key=lambda p:[int(v) for v in re.findall(r'\d+',os.path.basename(p))]):
    nm=os.path.basename(f)[:-4].lower();n=int(re.match(r'se(\d+)',nm).group(1));x=load(f)
    if n in LOOPS:
        F=int(.5*SR) if len(x)>4*SR else int(.25*SR);body=x[F:].copy();t=np.linspace(0,np.pi/2,F)
        body[-F:]=x[-F:]*np.cos(t)+x[:F]*np.sin(t);x=body
    else:
        idx=np.where(np.abs(x)>10**(-50/20))[0]
        if len(idx):x=x[max(0,idx[0]-int(.005*SR)):min(len(x),idx[-1]+int(.03*SR))]
        fo=min(len(x)//4,int(.06*SR));x[-fo:]*=np.linspace(1,0,fo)
    x=x/(np.max(np.abs(x))+1e-9)*10**(-1/20);out[nm]=base64.b64encode(mp3(x)).decode()
open(os.path.join(R,'data/SND2.js'),'w').write('Object.assign(window.SND_B64=window.SND_B64||{},'+json.dumps(out,separators=(',',':'))+');\n')
print(len(out),'sounds',sum(len(v) for v in out.values()),'base64 bytes')
