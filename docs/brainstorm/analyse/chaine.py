import sqlite3,collections,datetime as D,math
c=sqlite3.connect('file:b.db?mode=ro',uri=True); q=lambda s,*a:c.execute(s,a).fetchall()
P=lambda s:D.date.fromisoformat(s[:10]).toordinal(); C=P('2025-12-01'); hi=P('2026-11-30')
R=q("""select i.equipement_id,i.debut_intervention,p.ref_piece,k.type,coalesce(i.intervention_origine,i.intervention_id),i.client_ref from int_idf i join pieces p using(intervention_id) join parc k using(equipement_id)
 where i.type in('depannage','revisite') and i.debut_intervention is not null order by 2""")
S=collections.defaultdict(list); base=collections.defaultdict(collections.Counter)
for e,d,r,t,o,cl in R: f=r.split('-')[0]; S[(e,t)].append((P(d),f,o)); base[t][f]+=1
def go(per,J=180):
    ob=collections.Counter(); at=collections.Counter()
    for (e,t),v in S.items():
        tot=sum(base[t].values())
        for i,(d,f,o) in enumerate(v):
            if per==1 and d>=C or per==2 and d<C: continue
            nx=[(x,g) for x,g,u in v[i+1:] if 0<x-d<=J and u!=o]
            for x,g in nx:
                ob[(f,g)]+=1
                for h,nb in base[t].items(): at[(f,h)]+=nb/tot
    return ob,at
o1,a1=go(1); o2,a2=go(2); print('poses suivies d une autre pose <=180 j, même machine, an1/an2',sum(o1.values()),sum(o2.values()))
K=sorted(set(o1)|set(o2),key=lambda k:-(o1[k]+o2[k])); [print('  ',k,'an1',o1[k],'attendu',round(a1[k],1),'| an2',o2[k],'attendu',round(a2[k],1)) for k in K[:12]]
s=lambda o:sum(n for k,n in o.items() if k[0]==k[1]); print('même famille de pièce: an1',s(o1),'attendu',round(s(a1),1),'| an2',s(o2),'attendu',round(s(a2),1))
# retour de panne de la même machine après une réparation "provisoire" vs pièce changée
E=q("select equipement_id,date_demande,compte_rendu,resultat,debut_intervention from int_idf where type='depannage' and equipement_id<>'' and debut_intervention is not null order by 2")
T=collections.defaultdict(list); [T[e].append(P(d)) for e,d,*_ in E]
pose={o for *_,o,_ in R}; G=collections.defaultdict(lambda:[0,0])
ids=dict(); 
for e,d,cr,r,b in E:
    if r!='resolu': continue
    z=P(b); 
    if z+60>hi: continue
    cr=cr or ''; k='dégivrage / réglage, "surveiller"' if cr.startswith('Dégivrage') else 'mauvaise utilisation' if cr.startswith('Problème') else 'condenseur encrassé' if cr.startswith('Réarm') else 'nettoyage/resserrage' if ('nettoyage' in cr or 'resserrage' in cr) else 'autre (pièce changée surtout)'
    G[k][1]+=1; G[k][0]+=any(z<x<=z+60 for x in T[e])
print('même machine de nouveau en panne sous 60 j après :'); [print('  ',k,round(100*a/b,1),'%',b) for k,(a,b) in G.items()]
# combien de clients rappellent pour une autre machine: une visite aurait-elle pu tout regrouper
N=q("select avg(n) from (select client_ref,count(distinct equipement_id) n from parc where agence='Gennevilliers' group by 1)"); print('machines par client IDF',N)
M=collections.defaultdict(list); [M[cl].append((P(d),e)) for cl,d,e in q("select client_ref,date_demande,equipement_id from int_idf where type='depannage' and equipement_id<>''")]
# la machine la plus souvent en panne l'année 1 chez le client: est-ce elle qui tombe ensuite ?
hit=tot=al=0
for cl,v in M.items():
    c1=collections.Counter(e for d,e in v if d<C); 
    if len(c1)<1: continue
    top=c1.most_common(1)[0]
    if top[1]<2: continue
    tot+=1; hit+=any(e==top[0] and d>=C for d,e in v)
allm=q("select count(*) from parc where agence='Gennevilliers'")[0][0]; an2=len({e for v in M.values() for d,e in v if d>=C})
print('machine avec 2+ pannes an1 (la pire du client) retombe en an2:',round(100*hit/tot,1),'%',tot,'| une machine quelconque:',round(100*an2/allm,1),'%')
