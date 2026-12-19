import sqlite3,collections
c=sqlite3.connect('file:b.db?mode=ro',uri=True); q=lambda s,*a:c.execute(s,a).fetchall()
sal={m:(p,n,s,o) for m,p,n,s,o in q("select matricule,poste,niveau_technique,site,date_sortie from salaries")}
L=q("""select i.debut_intervention,i.technicien,i.equipement_id,p.type,p.marque,i.resultat,i.compte_rendu,i.type from int_idf i join parc p using(equipement_id)
 where i.type in('depannage','revisite') and i.statut='terminee' and i.debut_intervention is not null and i.technicien is not null order by 1""")
COUPE='2025-12-01'; vu=set(); ex=collections.Counter(); ok=collections.Counter()
A=collections.defaultdict(lambda:[0,0]); B=collections.defaultdict(lambda:[0,0]); N=collections.defaultdict(lambda:[0,0]); M=collections.defaultdict(lambda:[0,0])
for d,t,e,ty,m,r,cr,k in L:
    if d>=COUPE and k=='depannage':
        s=int(r=='resolu'); a=A['a déjà vu la machine' if (t,e) in vu else 'jamais vue']; a[0]+=s; a[1]+=1
        n=ex[(t,ty)]; b=B['0-4' if n<5 else '5-14' if n<15 else '15-29' if n<30 else '30+']; b[0]+=s; b[1]+=1
        x=N[sal[t][1]]; x[0]+=s; x[1]+=1
        froid=ty not in('Four mixte','Lave-vaisselle à capot','Lave-vaisselle'); mm=M[(sal[t][0],ty)]; mm[0]+=s; mm[1]+=1
    vu.add((t,e)); ex[(t,ty)]+=1
f=lambda D:{k:(round(100*v[0]/v[1]),v[1]) for k,v in sorted(D.items(),key=lambda z:str(z[0])) if v[1]>=25}
print('réussite 1er passage, machine déjà vue ou non',f(A)); print('par expérience du type',f(B)); print('par niveau',f(N)); print('par métier et type',f(M))
# test: les couples (technicien, type) forts en année 1 le restent-ils en année 2 ?
niv={m:v[1] for m,v in sal.items()}
y1=collections.defaultdict(lambda:[0,0]); y2=collections.defaultdict(lambda:[0,0])
for d,t,e,ty,m,r,cr,k in L:
    if k!='depannage': continue
    z=(y1 if d<COUPE else y2)[(t,ty)]; z[0]+=r=='resolu'; z[1]+=1
tx=lambda l:round(100*sum(a for _,a,_ in l)/max(1,sum(b for *_,b in l)),1)
def tiers(groupe):
    """Tiers faible et tiers fort de l'année 1, formés DANS chaque groupe, puis jugés sur l'année 2."""
    G=collections.defaultdict(list); lo=[]; hi=[]
    for k in y1:
        if y1[k][1]>=15 and k in y2: G[groupe(k)].append((y1[k][0]/y1[k][1],*y2[k]))
    for l in G.values():
        l.sort(); h=len(l)//3
        if h: lo+=l[:h]; hi+=l[-h:]
    return tx(lo),tx(hi)
print('tous types mélangés (trompeur : les types faciles montent)',tiers(lambda k:0))
print('à type égal',tiers(lambda k:k[1])); print('à type et niveau égaux',tiers(lambda k:(k[1],niv.get(k[0]))))
X=collections.defaultdict(lambda:[0,0])
for (t,ty),(a,b) in y2.items(): x=X[(ty,niv.get(t))]; x[0]+=a; x[1]+=b
p=lambda ty,n:100*X[(ty,n)][0]/max(1,X[(ty,n)][1])
print('écart senior moins junior, par type',{ty:round(p(ty,'senior')-p(ty,'junior'),1) for ty in sorted({k[1] for k in y2})})
