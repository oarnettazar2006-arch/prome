import sqlite3
c=sqlite3.connect('file:b.db?mode=ro',uri=True); q=lambda s,*a:c.execute(s,a).fetchall()
print('par file',q("select file,count(*),round(100.0*sum(decroche='non')/count(*),1),round(avg(attente_s)) from appels group by 1")); print('lundi 8-10',q("select count(*),round(100.0*sum(decroche='non')/count(*),1) from appels where strftime('%w',date_heure)='1' and substr(date_heure,12,2) in('08','09')"))
print('motifs',q("select motif,count(*) from appels group by 1 order by 2 desc limit 12")); print('notes',q("select note,count(*) from appels where note is not null group by 1 order by 2 desc limit 12")); print('durée motif',q("select motif,round(avg(duree_s)) from appels where decroche='oui' group by 1"))
print('mails par boite',q("select boite,count(*) from mails group by 1")); print('objets',q("select boite,objet,count(*) n from mails group by 1,2 order by n desc limit 40"))
print('--- fluides'); P="case fluide when 'R404A' then 3922 when 'R134a' then 1430 when 'R452A' then 2140 when 'R449A' then 1397 when 'R290' then 3 when 'R744' then 1 else 0 end*charge_kg/1000.0"
print(q(f"select agence,contrat_id is not null,count(*),sum(t>5),sum(t>5 and coalesce(dernier_controle_etancheite,'')<date('2026-12-01',case when t>50 then '-6 months' else '-12 months' end)) from (select *,{P} t from parc) group by 1,2")); print('charge absente',q("select agence,count(*),sum(charge_kg is null) from parc where fluide is not null group by 1"))
print('--- clients sans contrat à 3 pannes/an et plus',q("select count(*),sum(n) from (select client_ref,count(*) n from int_idf where type='depannage' and debut_intervention>='2025-12-01' and client_ref not in(select client_ref from contrats where statut='actif') group by 1 having n>=3)"))
print('--- planif',q("select statut,type,priorite,agence,count(*) from planif group by 1,2,3,4")); 
for r in q("select * from planif where statut='en_attente_piece' limit 4")+q("select * from planif where statut='en_cours' limit 4"): print('  ',r)
print('attente pièce: stock',q("select count(*),sum(case when p.agence='Gennevilliers' then m.stock_gennevilliers>0 else m.stock_venissieux>0 end) from planif p left join mag m on m.ref=p.piece_attendue where p.statut='en_attente_piece'"))
print('--- teams',q("select canal,count(*) from teams group by 1")); 
for k in q("select distinct canal from teams"):
    for r in q("select texte from teams where canal=? order by random() limit 5",k[0]): print('  ',k[0],'·',r[0])
for b in ('sav-lyon@brevane-fc.fr','sav@brevane-fc.fr','compta@brevane-fc.fr','contrats@brevane-fc.fr','achats@brevane-fc.fr','direction@brevane-fc.fr'):
    for r in q("select objet,substr(corps,1,260) from mails where boite=? and length(corps)>20 order by random() limit 4",b): print('  @',b.split('@')[0],'·',r)
