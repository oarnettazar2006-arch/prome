import io,contextlib,os
ICI=os.path.dirname(os.path.abspath(__file__))+'/'
with contextlib.redirect_stdout(io.StringIO()): exec(open(ICI+'kit_base.py',encoding='utf-8').read())
def joue(plafond,mag_gratuit=False):
    mag=dict(q("select ref,stock_gennevilliers from mag")); opts=[]
    for met in ('Technicien frigoriste','Technicien cuisine professionnelle'):
        T=[t for t in idf if tech[t][0]==met]; a1=collections.Counter(b[1] for b in bes if not b[0] and b[3] and tech.get(b[2],('',))[0]==met)
        for r,n in a1.items():
            v=[t for t in T if kit[t].get(r,0)<=0]; p=pa.get(r,0)
            if v and p>0: opts.append((n/(p*len(v)),n,r,met,p*len(v),len(v)))
    s=0; ok=set(); lignes=0
    for g,n,r,met,co,nv in sorted(opts,reverse=True):
        if s+co<=plafond: s+=co; ok.add((r,met)); lignes+=nv
    ev=[b for b in bes if b[0] and b[3] and (b[1],tech.get(b[2],('',))[0]) in ok and kit[b[2]].get(b[1],0)<=0]
    tot=sum(1 for b in bes if b[0] and b[3]); return round(s),len(ok),lignes,len(ev),tot,round(100*len(ev)/tot),sorted({lib[r].rsplit(' ',2)[0] for r,_ in ok})
for p in (5000,10000,20000,40000): print(p,joue(p))
