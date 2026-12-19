import sqlite3,collections,datetime as D,bisect,math
c=sqlite3.connect('file:b.db?mode=ro',uri=True); q=lambda s,*a:c.execute(s,a).fetchall()
P=lambda s:D.date.fromisoformat(s[:10]).toordinal()
E=[(cl,P(d),ty,e,m) for cl,d,ty,e,m in q("select i.client_ref,i.date_demande,p.type,i.equipement_id,p.marque from int_idf i join parc p using(equipement_id) where i.type='depannage' and i.client_ref is not null")]
lo,hi=P('2024-12-01'),P('2026-11-30'); C=P('2025-12-01')
B=collections.defaultdict(list)
for cl,d,ty,e,m in E: B[cl].append((d,ty,e))
for v in B.values(): v.sort()
def suite(F,filtre=None,per=None):
    obs=collections.Counter(); tem=collections.Counter(); n=collections.Counter()
    for cl,d,ty,e,m in E:
        if per==1 and d>=C or per==2 and d<C: continue
        # temoin: même fenêtre un an plus tôt ou plus tard, même client
        z=d+365 if d+365+F<=hi else d-365
        if d+F>hi or z<lo or z+F>hi: continue
        n[ty]+=1
        s={t for x,t,k in B[cl] if d<x<=d+F and k!=e}; w={t for x,t,k in B[cl] if z<x<=z+F and k!=e}
        for t in s: obs[(ty,t)]+=1
        for t in w: tem[(ty,t)]+=1
        obs['*']+=bool(s); tem['*']+=bool(w)
    return obs,tem,n
for F in (14,30,60):
    o,t,n=suite(F); N=sum(n.values()); print(F,'jours: autre machine du même client en panne ensuite',round(100*o['*']/N,1),'% | même fenêtre un an avant/après',round(100*t['*']/N,1),'% | n',N)
o1,t1,n1=suite(30,per=1); o2,t2,n2=suite(30,per=2)
L=[]
for k in o1:
    if k=='*' or o1[k]+t1[k]<30: continue
    a,b=o1[k],t1[k]; z=(a-b)/math.sqrt(a+b); L.append((z,k,a,b,o2[k],t2[k]))
L.sort(reverse=True); print('paires (année1 obs/témoin -> année2 obs/témoin), testées',len(L)); [print('  ',round(z,1),k,a,b,'->',x,y) for z,k,a,b,x,y in L[:10]]
# même machine: suite de causes / pièces
S=collections.defaultdict(list)
for e,d,r in q("select i.equipement_id,i.debut_intervention,p.ref_piece from int_idf i join pieces p using(intervention_id) where i.type in('depannage','revisite') and i.equipement_id<>'' and i.debut_intervention is not null order by 2"): S[e].append((P(d),r.split('-')[0]))
pr=collections.Counter(); base=collections.Counter(f for v in S.values() for _,f in v); T=sum(base.values()); ap=collections.Counter()
for v in S.values():
    for i,(d,f) in enumerate(v):
        for x,g in v[i+1:]:
            if 0<x-d<=180: pr[(f,g)]+=1; ap[f]+=1
print('même machine, pièce puis pièce <=180 j (nb, attendu)'); [print('  ',k,n,round(ap[k[0]]*base[k[1]]/T,1)) for k,n in sorted(pr.items(),key=lambda z:-(z[1]-ap[z[0][0]]*base[z[0][1]]/T)/math.sqrt(max(1,ap[z[0][0]]*base[z[0][1]]/T)))[:8]]
# préventive réduit-elle les pannes ?
pv=q("select equipement_id,client_ref,debut_intervention from int_idf where type='preventive' and statut='terminee' and debut_intervention is not null")
for F in (30,90):
    a=b=n=0
    for e,cl,d in pv:
        d=P(d)
        if d-F<lo or d+F>hi: continue
        n+=1; a+=sum(d-F<=x<d for x,_,_ in B[cl]); b+=sum(d<x<=d+F for x,_,_ in B[cl])
    print('préventive: pannes client',F,'j avant',a,'après',b,'n',n)
# encrassement non traité
print(q("select substr(compte_rendu,1,60),count(*) from int_idf where type='depannage' and resultat='resolu' group by 1 order by 2 desc limit 8"))
