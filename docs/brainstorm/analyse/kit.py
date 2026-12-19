import sqlite3,re,collections
c=sqlite3.connect('file:b.db?mode=ro',uri=True); q=lambda s,*a:c.execute(s,a).fetchall()
print('fiche catalogue',[r[1] for r in q("pragma table_info(catalogue)")],q("select * from catalogue limit 1"))
pa={r:float(p or 0) for r,p in q("select ref,prix_achat_ht from catalogue")}; lib=dict(q("select ref,libelle from catalogue"))
R=re.compile(r'\b([A-Z]+-[A-Z]+-\d{3})\b'); coupe='2025-12-01'
tech={t:(p,s) for t,p,s in q("select matricule,poste,site from salaries")}
bes=[] # besoin: (annee, ref, tech, sans piece?)
for r,t,d in q("select p.ref_piece,i.technicien,i.debut_intervention from int_idf i join pieces p using(intervention_id) where i.type='depannage' and i.debut_intervention is not null"): bes.append((d>=coupe,r,t,0))
for cr,t,d in q("select compte_rendu,technicien,debut_intervention from int_idf where type='depannage' and resultat='piece_a_commander' and debut_intervention is not null"):
    m=R.search(cr or ''); 
    if m: bes.append((d>=coupe,m.group(1),t,1))
print('besoins IDF an1/an2',sum(not b[0] for b in bes),sum(b[0] for b in bes),'dont sans pièce an2',sum(b[0] and b[3] for b in bes))
kit=collections.defaultdict(dict)
for t,r,qc in q("select technicien,ref,quantite_cible_kit from van"): kit[t][r]=kit[t].get(r,0)+float(qc or 0) # 16 couples ont deux lignes : on additionne
idf=[t for t in kit if tech.get(t,('',''))[1]=='Gennevilliers']; print('camions IDF',len(idf),'lignes',sum(len(kit[t]) for t in idf)/len(idf))
cible=collections.Counter(r for t in idf for r,n in kit[t].items() if n>0); print('refs les plus présentes',[(r,n,lib.get(r)) for r,n in cible.most_common(8)])
for met in ('Technicien frigoriste','Technicien cuisine professionnelle'):
    T=[t for t in idf if tech[t][0]==met]; 
    if not T: continue
    a1=collections.Counter(b[1] for b in bes if not b[0] and tech.get(b[2],('',))[0]==met); a2=[b for b in bes if b[0] and tech.get(b[2],('',))[0]==met]
    n=30; neuf={r for r,_ in a1.most_common(n)}; act=sum(b[2] in kit and kit[b[2]].get(b[1],0)>0 for b in a2); nv=sum(b[1] in neuf for b in a2); ev=sum(b[3] and b[1] in neuf for b in a2)
    cout=sum(pa.get(r,0) for t in T for r in neuf if kit[t].get(r,0)<=0)
    inut=sum(1 for t in T for r in kit[t] if not any(b[1]==r and b[2]==t for b in bes))/max(1,sum(len(kit[t]) for t in T))
    print(met,len(T),'camions | besoins an2',len(a2),'| couverts kit actuel',round(100*act/len(a2)),'% | kit de 30 appris an1',round(100*nv/len(a2)),'% | visites sans pièce évitables an2',ev,'| achat pour 1 de chaque manquante',round(cout),'€ | lignes du kit jamais utilisées par ce technicien en 2 ans',round(100*inut),'%')
    print('   à ajouter en tête',[(r,k,lib.get(r),pa.get(r)) for r,k in a1.most_common(40) if sum(kit[t].get(r,0)>0 for t in T)<len(T)/3][:8])
print('contrôles étanchéité: durée médiane', q("select avg(trajet_min),avg(duree_sur_site_min),count(*) from int_idf where type='controle_etancheite' and statut='terminee'"))
print('revisite durée',q("select avg(trajet_min+duree_sur_site_min) from int_idf where type='revisite' and statut='terminee'"))
pg=q("select count(*) from int_idf where resultat='piece_a_commander' and debut_intervention>=? and compte_rendu like '%POMPE-%'",coupe); print('pompes manquantes an2 IDF',pg)
