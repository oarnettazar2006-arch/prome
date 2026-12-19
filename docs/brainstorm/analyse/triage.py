# Visites qu'une question au téléphone aurait pu éviter (Paris, 12 derniers mois).
import sqlite3
c=sqlite3.connect('file:b.db?mode=ro',uri=True); q=lambda s,*a:c.execute(s,a).fetchall()
D="type='depannage' and statut='terminee' and debut_intervention>='2025-12-01'"
print('dépannages terminés (hors contrat, sous contrat)',q(f"select contrat_id is not null,count(*) from int_idf where {D} group by 1"))
for nom,cond in (('porte mal fermée ou surcharge',"compte_rendu like 'Probl_me d%utilisation%'"),('condenseur encrassé',"compte_rendu like 'R_armement%'")):
    print(nom,'(sous contrat ?, visites, minutes trajet + site)',q(f"select contrat_id is not null,count(*),round(avg(trajet_min+duree_sur_site_min)) from int_idf where {D} and {cond} group by 1"))
print('facturé en moyenne, hors contrat, porte ou surcharge (nb, € HT)',q("select count(*),round(avg(f.montant_ht)) from int_idf i join fac_idf f using(intervention_id) where i.type='depannage' and i.statut='terminee' and i.debut_intervention>='2025-12-01' and i.compte_rendu like 'Probl_me d%utilisation%' and i.contrat_id is null"))
print('durée mesurée d un retour, minutes (moyenne, nb)',q("select round(avg(trajet_min+duree_sur_site_min),1),count(*) from int_idf where type='revisite' and statut='terminee' and debut_intervention>='2025-12-01'"))
