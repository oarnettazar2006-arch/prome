import sqlite3,collections,datetime as D
c=sqlite3.connect('file:b.db?mode=ro',uri=True); q=lambda s,*a:c.execute(s,a).fetchall()
P=lambda s:D.datetime.strptime(s[:10],'%Y-%m-%d')
v=collections.defaultdict(list)
for e,d,t,r in q("select i.equipement_id,i.debut_intervention,i.technicien,p.ref_piece from int_idf i join pieces p using(intervention_id) where i.equipement_id<>'' and i.type in('depannage','revisite') and i.debut_intervention is not null order by 2"): v[(e,r.split('-')[0])].append((d,t,r))
rep=0; m=set(); an=0; m2=set(); tech=0
for (e,f),l in v.items():
    for a,b in zip(l,l[1:]):
        j=(P(b[0])-P(a[0])).days
        if 0<j<=365:
            rep+=1; m.add(e)
            if a[1] and b[1]: an+=1; tech+=a[1]!=b[1]
print('même famille de pièce reposée sur la même machine en moins de 12 mois :',rep,'fois,',len(m),'machines; technicien différent',tech,'/',an,'| poses totales',sum(map(len,v.values())))
d=collections.defaultdict(list)
for e,t,k in q("select equipement_id,date_demande,technicien from int_idf where type='depannage' and equipement_id<>'' order by 2"): d[e].append((t,k))
n=sum(map(len,d.values())); r90=sum(1 for l in d.values() for a,b in zip(l,l[1:]) if (P(b[0])-P(a[0])).days<=90); r365=sum(1 for l in d.values() for a,b in zip(l,l[1:]) if (P(b[0])-P(a[0])).days<=365)
print('pannes',n,'| suivies d une nouvelle panne de la même machine <=90 j',r90,'| <=365 j',r365)
print('appels',q("select count(*),sum(decroche='oui'),sum(note is null or note='') from appels"),'mails',q("select count(*) from mails"),'teams',q("select count(*) from teams"))
print('pannes où le compte rendu dit problème d utilisation',q("select count(*) from int_idf where type='depannage' and compte_rendu like 'Probl_me d%utilisation%'"), 'nettoyage condenseur/réarmement',q("select count(*) from int_idf where type='depannage' and (compte_rendu like '%nettoyage condenseur%' or compte_rendu like '%condenseur encrass%')"), 'total',q("select count(*) from int_idf where type='depannage' and statut='terminee'"))
