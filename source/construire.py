# assemble la version en ligne a la racine du depot : python3 source/construire.py source/firebase-config.json "gbangbo.konan@hydragecinternational.com,luctresor2@gmail.com" "KONAN Gbangbo Rémis|N'DRI KOFFI LUC Trésor"
import base64,json,sys,os,shutil
R=os.path.dirname(os.path.abspath(__file__))+'/';cfg=open(sys.argv[1]).read().strip() if len(sys.argv)>1 else 'null';mails=[x.strip().lower() for x in (sys.argv[2] if len(sys.argv)>2 else '').split(',') if x.strip()];noms=(sys.argv[3] if len(sys.argv)>3 else '').split('|')
h=open(R+'site/index.html').read();img=base64.b64encode(open(R+'site/accueil.jpg','rb').read()).decode()
def f(a,b):
    global h
    assert h.count(a)==1,(a,h.count(a)); h=h.replace(a,b)
c=open(R+'enligne/cloud.js').read().replace('/*FIREBASE*/null/*FIN*/',cfg).replace('/*ADMINS*/[]/*FIN*/',json.dumps([{'mail':m,'nom':(noms[i] if i<len(noms) else '').strip()} for i,m in enumerate(mails)],ensure_ascii=False))
js=lambda p:open(R+'site/'+p).read().replace('</script','<\\/script')
import re
h=re.sub(r'<meta name="claude:search"[^>]*>\n?','',h)
f('src="accueil.jpg"','src="data:image/jpeg;base64,'+img+'"')
f('<link rel="preconnect" href="https://fonts.googleapis.com">','<meta name="robots" content="noindex,nofollow"><link rel="manifest" href="manifest.json"><meta name="theme-color" content="#0a1f4d"><link rel="icon" href="icone-192.png?v=2"><link rel="apple-touch-icon" href="icone-192.png?v=2"><meta name="apple-mobile-web-app-capable" content="yes"><link rel="preconnect" href="https://fonts.googleapis.com">')
f('<script src="exports.js"></script>',''.join(f'<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-{x}-compat.js"></script>\n' for x in('app','auth','firestore'))+'<script>'+c+'</script>\n<script>'+js('exports.js')+'</script>')
f('<script src="app.js"></script>','<script>'+js('app.js')+'</script>')
P=R+'../';os.makedirs(P,exist_ok=True);import hashlib
v=hashlib.sha256(h.encode()).hexdigest()[:12];f('/*VERSION*/',v);open(P+'index.html','w').write(h);open(P+'version.json','w').write(json.dumps({'version':v}))
for x in('ecoles.json','manifest.json','sw.js','README.md','icone-192.png','icone-512.png'):shutil.copy(R+'enligne/'+x,P)
open(P+'firestore.rules','w').write(open(R+'enligne/firestore.rules').read().replace('ADMIN_LIST',', '.join("'"+m+"'" for m in mails)));open(P+'.nojekyll','w').close()
print(len(h))
