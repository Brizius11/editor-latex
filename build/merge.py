import os,shutil,re
S=os.environ['TEXWORK']+'/'
A=S+'bt/tree/extra/texlive/texmf-dist'; B=S+'deb/x/usr/share/texlive/texmf-dist'; O=S+'dist'
shutil.rmtree(O,ignore_errors=True)
XL=set('''utfsym openmoji worldflags hwemoji twemojis tablericons customenvs euromoney lwarp vscodeicons bootstrapicons realhats figchild isosigns pronunciation lucide-icons fithesis media9 mwe pgf-spectra doclicense beamertheme-npbt texfindpkg ifmslide polyglossia ucs bxcalc pdfx luatex fontspec-dev phfcc mercatormap tikzfill-img duckuments simpleicons academicons-img nicematrix-dev coffeestains rouequestions keystroke-img fontawesome6 fontmfizz'''.split())
XG=set('pgfornament unicode-data hyph-utf8 ruhyphen enctex dratex knitting'.split())
XF=set('cm-super knitting'.split())
KEEPSF=re.compile(r'^sf(rm|bx|ti|bi|sl|bl|cc|sc|xc|ss|sx|si|so|tt|st|it|tc|rb|dh)\d+\.pfb$')
EXT=('.lua','.afm','.otf','.ttf','.tex~','.dtx','.ins','.jpg','.png','.pdf','.eps')
def put(src,rel):
    d=O+'/'+rel
    if os.path.exists(d): return
    os.makedirs(os.path.dirname(d),exist_ok=True); shutil.copyfile(src,d)
def walk(root,sub):
    for dp,_,fs in os.walk(os.path.join(root,sub)):
        for f in fs: yield os.path.join(dp,f), os.path.relpath(os.path.join(dp,f),root)
def names(root): return {f for dp,_,fs in os.walk(root) for f in fs}
have=names(A+'/tex/latex')|names(A+'/tex/generic')
havepk=set(os.listdir(A+'/tex/latex'))|set(os.listdir(A+'/tex/generic'))
for root in (A,B):
    for sub in ('tex/latex','tex/generic'):
        for s,r in walk(root,sub):
            p=r.split('/'); k=p[2]; n=p[-1]
            if sub=='tex/latex' and k in XL or sub=='tex/generic' and k in XG: continue
            if root is B and (k in havepk and k!='config' and k not in('hyph-utf8',) ): continue
            if root is B and (n in have or k=='config' or len(p)<4): continue
            if n.endswith(EXT) and k not in ('mwe','beamer','tcolorbox','standalone','minitoc'): continue
            if n.startswith('ls-R'): continue
            put(s,r)
    for sub in ('bibtex/bst','bibtex/bib','makeindex'):
        for s,r in walk(root,sub):
            if os.path.getsize(s)<400000: put(s,r)
for sub in ('fonts/tfm','fonts/vf','fonts/enc','fonts/type1'):
    for s,r in walk(A,sub):
        p=r.split('/')
        if 'cm-super' in p and sub=='fonts/type1' and not KEEPSF.match(p[-1]): continue
        if 'knitting' in p: continue
        put(s,r)
V=A+'/texmf-var/'
put(V+'fonts/map/pdftex/updmap/pdftex.map','fonts/map/pdftex/updmap/pdftex.map')
for s,r in walk(A,'fonts/map/pdftex'): put(s,r)
# formato: hyphenation
for s,r in walk(A,'tex/generic/hyph-utf8'):
    n=os.path.basename(r)
    if re.search(r'(loadhyph|hyph(-quote)?)-(it|en-gb|en-us|fr|de-19\d\d|de-1996|es|pt|la|ca)(-|\.|x)',n) or 'conversions' in r: put(s,'fmtonly/'+r)
os.makedirs(O+'/web2c',exist_ok=True)
c=open(A+'/web2c/texmf.cnf').read()
T='/texlive/texmf-dist'
for k,v in dict(TEXMFROOT='/texlive',TEXMFDIST=T,TEXMFLOCAL=T,TEXMFSYSVAR=T,TEXMFSYSCONFIG=T,TEXMFVAR='/tmp/texmf-var',TEXMFHOME='/tmp/texmf-home',TEXMFCONFIG='/tmp/texmf-config',TEXMF='{!!'+T+'}',TEXMFDBS='{!!'+T+'}').items():
    c,nn=re.subn(r'(?m)^'+k+r'\s*=.*$',lambda m:f'{k} = {v}',c); assert nn,k
c=re.sub(r'(?m)^max_print_line\s*=.*$','max_print_line = 10000',c)
open(O+'/web2c/texmf.cnf','w').write(c)
for f in ('cp227.tcx',):
    if os.path.exists(A+'/web2c/'+f): put(A+'/web2c/'+f,'web2c/'+f)
L='''english hyphen.tex
=usenglish
=USenglish
=american
dumylang dumyhyph.tex
nohyphenation zerohyph.tex
italian loadhyph-it.tex
ukenglish loadhyph-en-gb.tex
=british
=UKenglish
french loadhyph-fr.tex
=patois
=francais
german loadhyph-de-1901.tex
ngerman loadhyph-de-1996.tex
spanish loadhyph-es.tex
=espanol
portuguese loadhyph-pt.tex
=portuges
=brazil
=brazilian
latin loadhyph-la.tex
catalan loadhyph-ca.tex
'''
open(O+'/tex/generic/config/language.dat','w').write(L)
open(O+'/tex/generic/config/language.def','w').write('%% e-TeX V2.0;2\n\\addlanguage {USenglish}{hyphen}{}{2}{3}\n\\uselanguage {USenglish}\n%%% No changes may be made beyond this point.\n')
