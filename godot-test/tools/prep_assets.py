# capture_ship.js が書き出した絵（/tmp/port/cap）から、Godot 用の assets を作る
# 使い方：python3 prep_assets.py <cap のフォルダ> <port-project/assets> <battleship-commander のフォルダ>
import json, base64, sys
from PIL import Image, ImageDraw
cap, A, repo = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/', sys.argv[3].rstrip('/') + '/'
d = json.load(open(cap + 'ship.json'))
base = Image.open(cap + 'base.png').convert('RGBA')
col = base.getpixel((2300, 1030))
ImageDraw.Draw(base).rectangle([2380, 995, 2732, 1075], fill=col)   # ズームのボタンを消す
base.save(A + 'base.png', optimize=True)
keys = list(d['spr'].keys()); poses = ['st', 'w1', 'wm', 'w2', 'wn', 'k1', 'k2', 'r1', 'r2', 'c1', 'c2']
COLS = 22; per = len(poses); n = len(keys) * per; rows = (n + COLS - 1) // COLS
at = Image.new('RGBA', (COLS * 100, rows * 120)); idx = {}
for ki, k in enumerate(keys):
    for pi, ps in enumerate(poses):
        i = ki * per + pi
        at.paste(Image.open(cap + d['spr'][k][ps]).convert('RGBA'), ((i % COLS) * 100, (i // COLS) * 120))
    idx[k] = ki
at.save(A + 'crew.png', optimize=True)
for src, name in [('FIREV', 'fire'), ('HITV', 'hit')]:
    s = open(repo + 'data/%s.js' % src).read(); j = json.loads(s[s.index('{'):s.rindex('}') + 1])
    if src == 'HITV':
        v = j['v'][0]; b64 = v['src'].split(',')[1]; meta = {'w': j['w'], 'h': j['h'], 'cols': j['cols'], 'n': v['n'], 'ts': v['ts']}
    else:
        b64 = j['src'].split(',')[1]; meta = {k: j[k] for k in ['w', 'h', 'cols', 'n', 'fps']}
    open(A + name + '.webp', 'wb').write(base64.b64decode(b64)); json.dump(meta, open(A + name + '.json', 'w'))
json.dump({'o': d['o'], 'rooms': d['rooms'], 'edges': d['edges'], 'crew': [{**c, 'k': idx[c['key']]} for c in d['crew']],
           'pp': d['pp'], 'poses': poses, 'cols': COLS, 'seaY': d['seaY']}, open(A + 'ship.json', 'w'), ensure_ascii=False)
