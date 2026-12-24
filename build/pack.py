# Divide TeX Live in pacchi: "core" (file che servono quasi sempre) e gli altri, scaricati su richiesta.
import os,json,gzip,re,shutil,sys
from concurrent.futures import ProcessPoolExecutor
S=os.environ['TEXWORK']; D=S+'/dist'; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../docs/tex')
def z(a):
    n,files=a; b=b''.join(open(D+'/'+f,'rb').read() for f in files); c=gzip.compress(b,9,mtime=0); open(O+'/'+n,'wb').write(c); return len(c)
def main():
    shutil.rmtree(O,ignore_errors=True); os.makedirs(O)
    op=json.load(open(S+'/opened.json')); core=sorted({f for n in ('relazione','ec','errori','beamer','tikz') for f in op.get(n,[])}|{'web2c/pdflatex.fmt'})
    core=[f for f in core if os.path.exists(D+'/'+f)]; cs=set(core)
    units={}
    for dp,_,fs in os.walk(D):
        for f in fs:
            r=os.path.relpath(dp+'/'+f,D)
            if r in cs or f=='ls-R' or r.startswith(('tex/generic/hyph-utf8','tex/generic/unicode-data')): continue
            p=r.split('/'); size=os.path.getsize(D+'/'+r)
            if 'cm-super' in r and p[1]=='type1': k='font/cmsuper/'+re.match(r'[a-z]+',f)[0]
            elif p[0]=='fonts': k='font/'+('type1/' if p[1]=='type1' else 'misura/')+'/'.join(p[2:4])
            elif p[0]=='tex': k='tex/'+p[2]
            else: k='altro'
            units.setdefault(k,[]).append((r,size))
    packs=[('core.bin',core)]; cur=[];cz=0;pre=None;n=0
    def flush():
        nonlocal cur,cz,n
        if cur: packs.append((f'p{n:03d}.bin',cur)); n+=1
        cur=[];cz=0
    for k in sorted(units):
        s=sum(x[1] for x in units[k]); top=k.split('/')[0]
        if top!=pre or cz+s>3_600_000: flush()
        pre=top
        for r,x in sorted(units[k]):
            if cz+x>5_000_000: flush()
            cur.append(r); cz+=x
    flush()
    with ProcessPoolExecutor() as ex: sizes=list(ex.map(z,packs))
    idx={'packs':[[p[0],s] for p,s in zip(packs,sizes)],'dirs':{}}
    for i,(name,files) in enumerate(packs):
        off=0
        for r in files:
            l=os.path.getsize(D+'/'+r); d,f=os.path.split(r); idx['dirs'].setdefault(d,[]).append([f,i,off,l]); off+=l
    b=gzip.compress(json.dumps(idx,separators=(',',':')).encode(),9,mtime=0); open(O+'/index.bin','wb').write(b)
    print(len(packs),'pacchi',sum(sizes)/1e6,'MB; core',sizes[0]/1e6,'MB; index',len(b)/1e6,'max',max(sizes)/1e6)
    B=S+'/bt/a/busytex/'
    shutil.copy(B+'busytex.js',O)
    for f in ('busytex.wasm','biber.wasm','biber.data'): open(O+'/'+f.replace('.','-')+'.bin','wb').write(gzip.compress(open(B+f,'rb').read(),9,mtime=0))
    shutil.copy(B+'biber.js',O)
if __name__=='__main__': main()
