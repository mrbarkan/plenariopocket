"""Porta a v2 (artifact) para o pacote Firebase.
Uso: python3 -I tools/port_v2.py prototipos/v2/index.html public/
- tira Google Fonts e usa fonts/fonts.css
- move os <script> inline para arquivos (CSP sem 'unsafe-inline')
- troca as reações do banco do artifact pelas do Firestore (reacoes.js)
"""
import re, sys, pathlib
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
s = src.read_text()
s = re.sub(r'<link rel="preconnect" href="https://fonts.googleapis.com">\n?', '', s)
s = re.sub(r'<link href="https://fonts.googleapis.com/[^>]+>\n?', '<link rel="stylesheet" href="fonts/fonts.css">\n', s)
assert 'googleapis' not in s

OLD_START = 'document.getElementById("feed").addEventListener("click",async e=>{const b=e.target.closest(".react button")'
OLD_END = '  renderFeed()}catch(e){}})();\n'
a = s.index(OLD_START); b = s.index(OLD_END, a) + len(OLD_END)
assert 'claude.use' in s[a:b]
NEW = r'''/* reações do site no Firestore (reacoes.js). Ler as contagens não pede login
   nem reCAPTCHA; o id anônimo e o reCAPTCHA só entram na primeira reação. */
const EMOKEY={"👍":"joinha","❤️":"coracao","👀":"olhos","👎":"deslike","🔥":"fogo","💤":"sono"};
const KEYEMO=Object.fromEntries(Object.entries(EMOKEY).map(([e,k])=>[k,e]));
let rxMod=null,rxBusy=false;
const MYRX_KEY="pdb.minhasReacoes";
myRx=store.get(MYRX_KEY,{});
function rxMsg(t){const h=document.querySelectorAll(".react .hint");h.forEach(x=>x.textContent=t);setTimeout(renderFeed,2500)}
document.getElementById("feed").addEventListener("click",async e=>{const b=e.target.closest(".react button");if(!b||!rxOn||rxBusy)return;
  const k=b.closest(".react").dataset.k,em=b.dataset.e;rxBusy=true;
  const prev=myRx[k];
  try{const r=await rxMod.reagir(k,EMOKEY[em]);
    const c=RX[k]=RX[k]||{};if(prev)c[prev]=Math.max(0,(c[prev]||1)-1);
    if(r){myRx[k]=KEYEMO[r];c[KEYEMO[r]]=(c[KEYEMO[r]]||0)+1}else delete myRx[k];
    store.set(MYRX_KEY,myRx);renderFeed()}
  catch(err){rxMsg(String(err&&err.code||"").includes("permission")?"devagar: uma reação a cada 3 segundos":"não deu para reagir agora")}
  finally{rxBusy=false}});
(async()=>{try{rxMod=await import("./reacoes.js");const all=await rxMod.todasContagens();
  const agg={};for(const[k,c]of Object.entries(all)){agg[k]={};for(const[n,v]of Object.entries(c))if(KEYEMO[n]&&v>0)agg[k][KEYEMO[n]]=v}
  RX=agg;rxOn=true;renderFeed()}catch(e){rxOn=false;renderFeed()}})();
'''
s = s[:a] + NEW + s[b:]

scripts = list(re.finditer(r'<script>\n?(.*?)</script>', s, re.S))
assert len(scripts) == 2, len(scripts)
names = ['cena.js', 'app.js']
for m, n in reversed(list(zip(scripts, names))):
    (out / n).write_text(m.group(1))
    s = s[:m.start()] + f'<script src="{n}"></script>' + s[m.end():]
assert '<script>' not in s
(out / 'index.html').write_text(s)
print('ok', {n: (out / n).stat().st_size for n in names + ['index.html']})
