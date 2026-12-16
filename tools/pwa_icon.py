#!/usr/bin/env python3
"""PWA のアイコン（pwa/*.png）を作る。使い方: python3 tools/pwa_icon.py pwa"""
from PIL import Image, ImageDraw
import sys,os
out=sys.argv[1];os.makedirs(out,exist_ok=True)
N=1024
def draw(safe):
    im=Image.new('RGB',(N,N),(13,22,32));d=ImageDraw.Draw(im)
    s=0.78 if safe else 0.92; c=N/2
    def P(x,y): return (c+(x-.5)*N*s, c+(y-.5)*N*s)
    # 金の輪
    r=N*s*0.48; d.ellipse([c-r,c-r,c+r,c+r],fill=(22,40,58))
    sea=Image.new('RGB',(N,N),(16,54,86));mk=Image.new('L',(N,N),0);md=ImageDraw.Draw(mk);md.ellipse([c-r,c-r,c+r,c+r],fill=255);md.rectangle([0,0,N,P(0,.62)[1]],fill=0)
    im.paste(sea,(0,0),mk);d=ImageDraw.Draw(im)
    # 船体（横から）
    hull=[P(.10,.52),P(.90,.52),P(.84,.66),P(.20,.66)]
    d.polygon(hull,fill=(200,210,220))
    d.polygon([P(.10,.52),P(.90,.52),P(.885,.56),P(.12,.56)],fill=(232,238,244))
    # 上部構造
    d.rectangle([P(.40,.40),P(.58,.52)],fill=(200,210,220))
    d.rectangle([P(.44,.30),P(.54,.40)],fill=(200,210,220))
    d.rectangle([P(.47,.20),P(.50,.30)],fill=(200,210,220))  # マスト
    d.rectangle([P(.60,.36),P(.67,.52)],fill=(170,180,192))   # 煙突
    # 主砲塔と砲身
    for x0,dirn in ((.20,1),(.70,-1)):
        d.rectangle([P(x0,.45),P(x0+.11,.52)],fill=(200,210,220))
        if dirn>0: d.rectangle([P(x0-.10,.465),P(x0,.485)],fill=(200,210,220))
        else: d.rectangle([P(x0+.11,.465),P(x0+.21,.485)],fill=(200,210,220))
    # 喫水線の金
    d.rectangle([P(.20,.645),P(.84,.66)],fill=(242,193,78))
    # 波
    for i in range(5):
        x=.14+i*.16; d.arc([P(x,.70),P(x+.14,.78)],200,340,fill=(120,170,210),width=int(N*.012))
    d.ellipse([c-r,c-r,c+r,c+r],outline=(242,193,78),width=int(N*0.022))
    return im
a=draw(False);m=draw(True)
for sz in (192,512): a.resize((sz,sz),Image.LANCZOS).save(f'{out}/icon-{sz}.png',optimize=True)
m.resize((512,512),Image.LANCZOS).save(f'{out}/icon-maskable-512.png',optimize=True)
a.resize((180,180),Image.LANCZOS).save(f'{out}/apple-touch-icon.png',optimize=True)
