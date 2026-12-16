#!/usr/bin/env python3
"""先生の音楽（Flow Music で作った BGM-1〜11。名前に番号があれば BGM-1.wav・BGM2.mp3 などでよい）を
data/bgm/bgmNN.mp3（同じ番号が2つ以上なら bgmNNa・bgmNNb …）にする。
  python3 tools/bgm_pack.py <曲のフォルダ>
・前とうしろの無音を切り、終わりを1秒でしぼる（くり返すとき、つなぎ目が急に切れないように）。
・ステレオ・44.1kHz・96kbps の mp3。1曲ずつ別のファイルにして、鳴らす曲だけを読む（src/bgm.js）。元の曲はリポジトリに入れない。"""
import subprocess,os,sys,glob,re,collections
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));O=os.path.join(R,'data/bgm');os.makedirs(O,exist_ok=True)
G=collections.defaultdict(list)
for f in sorted(glob.glob(os.path.join(sys.argv[1],'*'))):
    m=re.search(r'(\d+)',os.path.basename(f))
    if m and f.lower().endswith(('.wav','.mp3','.m4a','.ogg','.flac')):G[int(m.group(1))].append(f)
for n,L in sorted(G.items()):
    for i,f in enumerate(L):
        nm='bgm%02d%s'%(n,'' if len(L)==1 else 'abcdefgh'[i])
        d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
        af='silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,afade=t=in:d=1,areverse,afade=t=in:d=0.03'
        subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-vn','-map_metadata','-1','-af',af,'-ar','44100','-ac','2','-c:a','libmp3lame','-b:a','96k',os.path.join(O,nm+'.mp3')],check=True)
        print(nm,os.path.basename(f),round(d,1),'s',os.path.getsize(os.path.join(O,nm+'.mp3'))//1024,'KB')
