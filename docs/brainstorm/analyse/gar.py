import sqlite3,collections as C
c=sqlite3.connect('file:b.db?mode=ro',uri=True); q=lambda s,*a:c.execute(s,a).fetchall()
G={'Polarys':24,'Glacéo':24,'Vulcane':24,'Frigonord':12,'Thermaline':12,'Inoxa':12,'Kalda':12}
conso={'FLUID','FILTR','JOINT','SONDE','THERM','CONTA','CONDO'}
print('demandes',q("select fabricant,statut,count(*),round(sum(montant_reclame_ht)),round(sum(avoir_ht)) from garanties group by 1,2"))
print('familles',q("select distinct famille from catalogue"))
dem={(r[0],r[1]) for r in q("select intervention_id,ref_piece from garanties")}
R=q("""select p.intervention_id,p.ref_piece,p.quantite,k.famille,k.prix_achat_ht,k.marque,e.marque,e.date_mise_en_service,substr(i.debut_intervention,1,10),'IDF' from pieces p join catalogue k on k.ref=p.ref_piece join int_idf i on i.intervention_id=p.intervention_id join parc e on e.equipement_id=i.equipement_id
union all select p.intervention_id,p.ref_piece,p.quantite,k.famille,k.prix_achat_ht,k.marque,e.marque,e.date_mise_en_service,substr(i.date_interv,1,10),'LYON' from pieces p join catalogue k on k.ref=p.ref_piece join int_lyon i on i.n_bon=p.intervention_id join parc e on e.equipement_id=i.materiel""")
import datetime as dt
iso=lambda v:(lambda p:f"{p[2]}-{p[1]}-{p[0]}")(v.split("/")) if "/" in v else (v+"-01-01")[:10]
def mois(a,b): a=dt.date.fromisoformat(iso(a)); b=dt.date.fromisoformat(b); return (b.year-a.year)*12+b.month-a.month-(b.day<a.day)
el=C.defaultdict(lambda:[0,0.,0,0.]); now=[0,0.]; ex=[]
for i,ref,qt,fam,pa,km,m,ms,d,s in R:
    if fam in conso or not ms or not d or m not in G: continue
    try: ok=0<=mois(ms[:10],d)<G[m]
    except ValueError: ill=globals().get('ill',0)+1; continue
    if ok:
        v=qt*pa+65; e=el[s,m]; e[0]+=1; e[1]+=v
        if (i,ref) in dem: e[2]+=1; e[3]+=v
        elif d>='2026-10-03': now[0]+=1; now[1]+=v; ex.append((i,ref,m,d,round(v)))
print('éligibles (n,€,réclamés n,€)'); 
for k,v in sorted(el.items()): print(k,v[0],round(v[1]),v[2],round(v[3]))
print('TOTAL',sum(v[0] for v in el.values()),round(sum(v[1] for v in el.values())),'réclamés',sum(v[2] for v in el.values())); print('ENCORE RÉCLAMABLES AU 1/12/2026 (60 j)',now[0],round(now[1]),ex[:4])

print('dates de mise en service illisibles ignorées',globals().get('ill',0))
