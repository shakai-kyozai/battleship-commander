#!/usr/bin/env python3
"""組み立て：src/page.html と files.json の順のファイルから
  index.html            … ファイルを1つずつ読む形（GitHub・jsDelivr・GAS の入口から使う）
  dist/battleship.html  … 全部を1つにまとめた形（ファイル1つで開く・アーティファクト用。リポジトリには入れない）
を作る。使い方: python3 tools/build.py"""
import json,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd=lambda p:open(os.path.join(R,p),encoding='utf-8').read()
page=rd('src/page.html');order=json.loads(rd('files.json'))
# 版の番号（VERSION）を書きこむ。画面の左上に出す（game.js の verShow。開いた場所の VERSION が読めればそちらを使う）
try: ver=rd('VERSION').strip()
except Exception: ver=''
page=page+'<script>window.BSC_VER0='+json.dumps(ver)+'</script>\n'
tags=''.join(f'<script src="{p}"></script>\n' for p in order)
open(os.path.join(R,'index.html'),'w',encoding='utf-8').write(page+tags+'</body></html>\n')
os.makedirs(os.path.join(R,'dist'),exist_ok=True)
one=page+''.join('<script>\n'+rd(p).replace('</script','<\\/script')+'\n</script>\n' for p in order)+'</body></html>\n'
open(os.path.join(R,'dist/battleship.html'),'w',encoding='utf-8').write(one)
print('index.html',len(order),'files / dist/battleship.html',len(one))
