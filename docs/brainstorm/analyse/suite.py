import sqlite3,collections as C,re,math,datetime as dt
c=sqlite3.connect('file:b.db?mode=ro',uri=True); q=lambda s,*a:c.execute(s,a).fetchall()
# factures Lyon sans ref : rapprochement client + date <= 60 j
no=C.defaultdict(list)
for n,d,cl,t in q("select n_piece,date,code_client,total_ht from fac_lyon where nature='INTERVENTION' and ref_bon is null"): no[cl].append([n,d,t,0])
ref={r[0] for r in q("select ref_bon from fac_lyon where ref_bon is not null")}
U=[r for r in q("select n_bon,code_client,substr(date_interv,1,10),type,etat from int_lyon where type in('DEP','RETOUR','CTRL FLUIDE') and etat!='ANNULEE' and date_interv is not null order by date_interv") if r[0] not in ref]
m=0; left=C.Counter()
for n,cl,d,ty,et in U:
    o=[x for x in no[cl] if not x[3] and 0<=(dt.date.fromisoformat(x[1][:10])-dt.date.fromisoformat(d)).days<=60]
    if o: o[0][3]=1; m+=1
    else: left[ty,et,'>6sem' if d<'2026-10-20' else '<6sem']+=1
print('bons Lyon sans facture liée',len(U),'rapprochés à une facture sans réf',m,'restants',dict(left),'factures sans réf non rapprochées',sum(1 for v in no.values() for x in v if not x[3]))
ob={r[0] for r in q("select distinct substr(objet,instr(objet,'CT-')) from mails where boite like 'contrats%' and objet like '%CT-%'")}
X=q("select contrat_id,client_ref,prix_annuel_ht,date_fin,formule from contrats where statut like 'échu%'")
z=[x for x in X if x[0] not in ob]; print('contrats échus',len(X),'sans AUCUNE proposition envoyée',len(z),round(sum(x[2] for x in z)))
a=q("select contrat_id,prix_annuel_ht from contrats where statut='actif' and reconduction='expresse' and date(coalesce(dernier_renouvellement,date_debut),'+1 year') between '2026-12-01' and '2027-03-01'"); z=[x for x in a if x[0] not in ob]; print('expresse expirant sous 90 j',len(a),'sans proposition',len(z),round(sum(x[1] for x in z)))
print('contrats dates ex',q("select contrat_id,date_debut,dernier_renouvellement,date_fin,statut from contrats where reconduction='expresse' limit 4"))
print('devis à envoyer ex',q("select devis_id,client_ref,date_demande,objet,montant_ht,origine from devis where statut='a_envoyer' order by montant_ht desc limit 5"))
print('rappels: appels suivi/relance', q("select count(*) from mails where boite like 'sav%' and (objet like '%relance%' or objet like '%Toujours personne%' or objet like '%technicien%')"))
print('taux horaire ref: garantie via notes technicien', q("select count(*) from int_idf where compte_rendu like '%garantie%'"), q("select compte_rendu from int_idf where compte_rendu like '%garantie%' limit 3"))
for s in q("select compte_rendu from int_idf where resultat='devis_a_faire' order by random() limit 3")+q("select compte_rendu from int_idf where type='preventive' order by random() limit 3")+q("select observations from int_lyon where type='RETOUR' order by random() limit 4"): print('  ·',s[0])
