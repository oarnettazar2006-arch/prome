import sqlite3
c=sqlite3.connect('file:b.db?mode=ro',uri=True); q=lambda s,*a:c.execute(s,a).fetchall()
F="select substr(debut_intervention,1,4)||'' a from int_idf"
print('1er passage par site',q("select round(100.0*sum(resultat='resolu')/count(*),1) from int_idf where type='depannage' and statut='terminee'"),q("select round(100.0*sum(resultat='resolu')/count(*),1),round(100.0*sum(resultat='resolu')/sum(resultat is not null),1) from int_lyon where type='DEP' and etat='TERMINEE'"))
print('P1-P2 planifiés début déc avec symptôme ? notes',q("select notes_dispatch,count(*) from planif where type='depannage' group by 1 order by 2 desc limit 8"))
print('planif dépannage liés à un mail/appel du client dans les 5 jours',q("select count(distinct p.planif_id) from planif p join appels a on a.client_ref=p.client_ref and a.date_heure>='2026-11-26' where p.type='depannage'"))
print('attente pièce: réf en stock magasin de l’autre site ou du site',q("select p.agence,sum(m.stock_gennevilliers>0),sum(m.stock_venissieux>0),count(*) from planif p join mag m on m.ref=p.piece_attendue where p.statut='en_attente_piece' group by 1"))
print('attente pièce: dans un autre camion',q("select count(*),sum(exists(select 1 from van v where v.ref=p.piece_attendue and v.quantite>0)) from planif p where p.statut='en_attente_piece'"))
print('planif sous garantie possible / technicien ex',q("select technicien,count(*) n from planif where date_prevue='2026-12-01' group by 1 order by 2 desc limit 5"))
