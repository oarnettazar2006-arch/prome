import sqlite3,collections as C,re
c=sqlite3.connect('file:b.db?mode=ro',uri=True); q=lambda s,*a:c.execute(s,a).fetchall()
print('résultat dépannages idf',q("select resultat,count(*) from int_idf where type='depannage' and statut='terminee' group by 1 order by 2 desc"))
print('résultat dép lyon',q("select resultat,count(*) from int_lyon where type='DEP' group by 1 order by 2 desc"))
print('revisites',q("select count(*),sum(intervention_origine is null),round(avg(trajet_min+duree_sur_site_min)),round(sum(trajet_min+duree_sur_site_min)/60) from int_idf where type='revisite'"), q("select count(*) from int_lyon where type='RETOUR'"))
print('1er passage par mois idf',q("select substr(debut_intervention,1,7),round(100.0*sum(resultat='resolu')/count(*)) from int_idf where type='depannage' and statut='terminee' group by 1"))
tx=q("select compte_rendu,technicien,equipement_id from int_idf where resultat='piece_a_commander'")+q("select observations,tech,materiel from int_lyon where resultat like 'piece%'")
K={r[0]:r for r in q("select ref,libelle,famille,marque,prix_achat_ht from catalogue")}
kit={r[0] for r in q("select distinct ref from van where quantite_cible_kit>0")}
fam=C.Counter(); n=m=ik=0
for t,_,_ in tx:
    n+=1; r=[x for x in re.findall(r'[A-Z]{3,6}-[A-Z]{3}-\d+',(t or '').upper()) if x in K]
    if r: m+=1; fam[K[r[0]][2]]+=1; ik+=r[0] in kit
print('pièce manquante: total',n,'avec réf lisible',m,'dont déjà dans le kit',ik); print(fam.most_common(15))
for r in q("select compte_rendu from int_idf where resultat='piece_a_commander' order by random() limit 8"): print('  ·',r[0])
for r in q("select observations from int_lyon where resultat like 'piece%' order by random() limit 8"): print('  · LY',r[0])
print('van: cible/quantité',q("select sum(quantite_cible_kit>0),sum(quantite_cible_kit>0 and quantite=0),sum(quantite_cible_kit=0 or quantite_cible_kit is null) from van"))
top=C.Counter(r[0] for r in q("select ref_piece from pieces")); s=sum(top.values()); hk=sum(v for k,v in top.items() if k in kit)
print('pièces posées',s,'couvertes par kit%',round(100*hk/s),'réfs distinctes',len(top),'part des 40 premières%',round(100*sum(v for _,v in top.most_common(40))/s)); print(q("select origine,count(*) from pieces group by 1"))
print('délai revisite après 1er passage',q("select round(avg(julianday(r.debut_intervention)-julianday(o.debut_intervention)),1) from int_idf r join int_idf o on o.intervention_id=r.intervention_origine where r.type='revisite'"))
