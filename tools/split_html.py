import re,json,os,sys
SRC,OUT=sys.argv[1],sys.argv[2]
s=open(SRC,encoding='utf-8').read()
ss=[(m.start(),m.end(),s.find('</script>',m.end())) for m in re.finditer(r'<script[^>]*>',s)][:5]
assert s[ss[4][2]:]=='</script>\n</body></html>\n'
head=s[:ss[0][0]]
def w(p,t):
    p=os.path.join(OUT,p);os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'w',encoding='utf-8').write(t)
files=[]
def add(p,t):w(p,t);files.append(p)
add('src/rules_sim.js',s[ss[0][1]:ss[0][2]])
add('lib/pixi.js',s[ss[1][1]:ss[1][2]])
add('lib/three.js',s[ss[2][1]:ss[2][2]])
add('lib/matter.js',s[ss[3][1]:ss[3][2]])
t=s[ss[4][1]:ss[4][2]]
fb=open('/home/user/fbb/fbnet.js',encoding='utf-8').read();nt=open('/home/user/net/net.js',encoding='utf-8').read()
i=t.find(fb);j=t.find(nt);assert i>0 and t[i+len(fb):j].strip()==""  ,(i,j)
main=t[:i];tail=t[j+len(nt):]
lines=main.split('\n');keep=[];data=[]
for l in lines:
    m=re.match(r'^(?:const |window\.)?([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)?)=(.*);$',l,re.S)
    ok=False
    if len(l)>20000 and m and not l.startswith(' '):
        try: json.loads(m.group(2)); ok=True
        except Exception: pass
    if ok: data.append((m.group(1),l))
    else: keep.append(l)
for n,l in data: add('data/'+n.replace('.','_')+'.js',l+'\n')
add('src/game.js','\n'.join(keep))
add('lib/fbnet.js',fb); add('src/net.js',nt);add('src/b_models.js',tail.strip('\n')+'\n')
order=['src/rules_sim.js','lib/pixi.js','lib/three.js','lib/matter.js']+['data/'+n.replace('.','_')+'.js' for n,_ in data]+['src/game.js','lib/fbnet.js','src/net.js','src/b_models.js']
assert sorted(order)==sorted(files)
w('src/page.html',head)
w('files.json',json.dumps(order,indent=1,ensure_ascii=False)+'\n')
print(len(data),[n for n,_ in data])
