import sqlite3,math,datetime as dt,collections as C,re
c=sqlite3.connect('file:b.db?mode=ro',uri=True); q=lambda s,*a:c.execute(s,a).fetchall()
print('types idf',q("select type,statut,count(*) from int_idf group by 1,2 order by 3 desc")); print('lyon',q("select type,etat,count(*) from int_lyon group by 1,2 order by 3 desc"))
CT={r[0]:r for r in q("select contrat_id,client_ref,formule,date_debut,date_fin,statut from contrats")}
byc=C.defaultdict(list)
for r in CT.values(): byc[r[1]].append(r)
PQ={r[0]:r[1] for r in q("select p.intervention_id,sum(p.quantite*k.prix_vente_ht) from pieces p join catalogue k on k.ref=p.ref_piece group by 1")}
parc={r[0]:r[1] for r in q("select equipement_id,contrat_id from parc")}
ac=lambda r,d: r and r[3]<=d and (not r[4] or r[4]>=d)
mo=lambda m,t: t*max(1,math.ceil((m or 0)/30)*.5)
def calc(typ,etat,f,dur,iid,ly):
    dep,h,ctl=(69,86,135) if ly else (79,92,145); p=PQ.get(iid,0)
    if etat=='absent': return 0 if f else dep
    if typ in('dep','rev'):
        if f=='Premium': return 0
        x=p
        if f in(None,'Essentiel') and not(typ=='rev' and f): x+=mo(dur,h)
        if f is None and typ=='dep': x+=dep
        return x
    if typ=='ctl': return 0 if f else ctl
    return 0
F={r[0]:r[1] for r in q("select intervention_id,sum(montant_ht) from fac_idf where intervention_id is not null group by 1")}
res=C.defaultdict(lambda:[0,0.]); ec=[]; 
for i,typ,st,d,tr,du,ct,cl in q("select intervention_id,type,statut,substr(debut_intervention,1,10),trajet_min,duree_sur_site_min,contrat_id,client_ref from int_idf"):
    if st=='annulee' or not d: continue
    t={'depannage':'dep','revisite':'rev','controle_etancheite':'ctl'}.get(typ)
    if not t and st!='client_absent': continue
    f=CT[ct][2] if ct in CT and ac(CT[ct],d) else None
    e=calc(t,'absent' if st=='client_absent' else '',f,du,i,False); b=F.get(i)
    k=('IDF',typ if st!='client_absent' else 'absent',f or 'hors contrat')
    if b is not None: ec.append((k,b-e))
    if e>0 and b is None:
        a='>6sem' if d<'2026-10-20' else '<6sem'; res[k+(a,)][0]+=1; res[k+(a,)][1]+=e
    if b is None and e==0 : res[k+('normal 0',)][0]+=1
g=C.defaultdict(list)
for k,x in ec: g[k].append(x)
print('\nCALIBRAGE facturé - attendu IDF'); 
for k,v in sorted(g.items()): v.sort(); print(k,len(v),'méd',round(v[len(v)//2],1),'exact%',round(100*sum(abs(x)<1 for x in v)/len(v)))
print('\nNON FACTURÉ IDF'); 
for k,v in sorted(res.items()): print(k,v[0],round(v[1]))
# Lyon
FL={r[0]:r[1] for r in q("select ref_bon,sum(total_ht) from fac_lyon where ref_bon is not null group by 1")}
print('\nlyon factures nature',q("select nature,count(*),sum(ref_bon is null),round(sum(total_ht)) from fac_lyon group by 1"))
def dur(s):
    if not s: return 60
    m=re.match(r'(\d+)h(\d+)',s); 
    if m: return int(m[1])*60+int(m[2])
    m=re.match(r'\d+',s); return int(m[0]) if m else 60
no=C.defaultdict(list)
for dd,cl,t in q("select date,code_client,total_ht from fac_lyon where nature='INTERVENTION' and ref_bon is null"): no[cl].append([dd[:10],t,0])
def rappr(cl,d,e):
    a=dt.date.fromisoformat(d[:10]); o=[x for x in no[cl] if not x[2] and 0<=(dt.date.fromisoformat(x[0])-a).days<=75]
    if not o: return False
    x=min(o,key=lambda x:abs(x[1]-e)); x[2]=1; return True
L=C.defaultdict(lambda:[0,0.]); ec=C.defaultdict(list); tort=C.defaultdict(lambda:[0,0.]); delai=[]
for n,typ,et,d,du,mat,cl,sa in q("select n_bon,type,etat,date_interv,duree,materiel,code_client,saisi_le from int_lyon"):
    if not d or 'ANNUL' in (et or ''): continue
    t={'DEP':'dep','RETOUR':'rev'}.get(typ) or ('ctl' if typ and ('CTRL' in typ or 'ETAN' in typ) else None); ab='ABS' in (et or '')
    if not t and not ab: continue
    f=None
    if mat and mat.startswith('EQ-'): r=CT.get(parc.get(mat)); f=r[2] if ac(r,d) else None
    cli=[r for r in byc[cl] if ac(r,d)]; amb=not(mat or '').startswith('EQ-') and bool(cli)
    if amb: f=cli[0][2]
    e=calc(t,'absent' if ab else '',f,dur(du),n,True); b=FL.get(n); k=(typ if not ab else 'absent',(f or 'hors contrat')+(' ?' if amb else ''))
    if b is not None:
        ec[k].append(b-e)
        if f and b-e>1: tort[k][0]+=1; tort[k][1]+=b-e
    elif e>0 and not rappr(cl,d,e): a='>6sem' if d<'2026-10-20' else '<6sem'; L[k+(a,)][0]+=1; L[k+(a,)][1]+=e
print('CALIBRAGE Lyon')
for k,v in sorted(ec.items()): v.sort(); print(k,len(v),'méd',round(v[len(v)//2],1),'exact%',round(100*sum(abs(x)<1 for x in v)/len(v)))
print('NON FACTURÉ Lyon'); 
for k,v in sorted(L.items()): print(k,v[0],round(v[1]))
print('FACTURÉ À TORT (contrat) Lyon',{k:(v[0],round(v[1])) for k,v in tort.items()})
print('délai saisie lyon (j) et jamais saisi',q("select round(avg(julianday(saisi_le)-julianday(date_interv)),1),sum(saisi_le is null),count(*) from int_lyon"))

print('idf interventions sans id',q("select count(*),round(sum(montant_ht)) from fac_idf where nature='intervention' and intervention_id is null"))
for nom,R in(('IDF',res),('LYON',L)):
    for a in('>6sem','<6sem'): print('TOTAL non facturé',nom,a,sum(v[0] for k,v in R.items() if k[-1]==a),round(sum(v[1] for k,v in R.items() if k[-1]==a)))
print('TOTAL à tort',sum(v[0] for v in tort.values()),round(sum(v[1] for v in tort.values())))
