import sqlite3,collections as C,re,math,unicodedata
c=sqlite3.connect('file:b.db?mode=ro',uri=True); q=lambda s,*a:c.execute(s,a).fetchall()
K={r[0]:(r[1],r[2]) for r in q("select ref,famille,marque from catalogue")}
E={r[0]:(r[1],r[2]) for r in q("select equipement_id,type,marque from parc")}
rx=re.compile(r'[A-Z]{3,6}-[A-Z]{3}-\d+')
P=C.defaultdict(list)
for i,r in q("select intervention_id,ref_piece from pieces"): P[i].append(r)
def tok(s): s=unicodedata.normalize('NFD',(s or '').lower()); s=''.join(x for x in s if not unicodedata.combining(x)); return [w for w in re.findall(r'[a-z]{3,}',s) if w not in{'les','des','une','est','bonjour','merci','dans','sur','pas','plus','qui','que','avec','pour'}]
V=[]
for i,d,eq,sy,res,cr,s in q("select intervention_id,substr(debut_intervention,1,10),equipement_id,symptome_client,resultat,compte_rendu,'IDF' from int_idf where type='depannage' and statut='terminee' union all select n_bon,substr(date_interv,1,10),materiel,panne_signalee,resultat,observations,'LYON' from int_lyon where type='DEP' and etat='TERMINEE'"):
    if not d: continue
    ref=None; miss=(res or '').startswith('piece')
    if miss: m=[x for x in rx.findall((cr or '').upper()) if x in K]; ref=m[0] if m else None
    elif P.get(i): ref=P[i][0]
    ty,ma=E.get(eq,(None,None)); V.append((d,i,ty,ma,tok(sy),ref,miss,s,eq,sy))
V.sort(); cut='2025-12-01'; A=[v for v in V if v[0]<cut]; B=[v for v in V if v[0]>=cut]
print('année1',len(A),'année2',len(B),'avec équipement connu',sum(v[2] is not None for v in B))
print('symptômes distincts',len({tuple(v[4]) for v in V}))
fam_p=C.Counter(); w=C.defaultdict(C.Counter); tf=C.defaultdict(C.Counter); suf=C.defaultdict(C.Counter); tot=C.Counter(); voc=set()
for d,i,ty,ma,t,ref,*_ in A:
    if not ref: continue
    f=K[ref][0]; fam_p[f]+=1; tf[ty][f]+=1; suf[f,ma][ref]+=1; suf[f,None][ref]+=1
    for x in set(t): w[f][x]+=1; voc.add(x)
def rank(ty,ma,t,n=5):
    N=sum(fam_p.values()); S={}
    T=sum(tf[ty].values())
    for f in fam_p:
        l=math.log((tf[ty][f]+.5*fam_p[f]/N)/(T+.5)) if T else math.log(fam_p[f]/N)
        for x in set(t):
            if x in voc: l+=math.log((w[f][x]+.2)/(fam_p[f]+1))
        S[f]=l
    m=max(S.values()); z=sum(math.exp(v-m) for v in S.values()); o=[]
    for f,l in S.items():
        pf=math.exp(l-m)/z; cs=suf.get((f,ma)) or suf[f,None]; ts=sum(cs.values())
        for r,k in cs.most_common(6): o.append((pf*k/ts,r))
    return sorted(o,reverse=True)[:n]
H=C.defaultdict(lambda:[0]*7); fh=[0,0]; ex=[]
for d,i,ty,ma,t,ref,miss,s,eq,sy in B:
    if not ref: continue
    o=[r for _,r in rank(ty,ma,t,10)]
    for k in ((s,'pièce manquante' if miss else 'pièce dans le camion'),('TOUT','pièce manquante' if miss else 'pièce dans le camion')):
        h=H[k]; h[0]+=1
        for j,n in enumerate((1,2,3,5,8)): h[j+1]+=ref in o[:n]
    if miss: fh[0]+=1; fh[1]+=K[ref][0]==K[o[0]][0]
    if miss and ref==o[0] and len(ex)<5: ex.append((i,ty,ma,sy,ref))
print('EXAMEN ANNÉE 2 : bonne référence dans les 1/2/3/5/8 premières')
for k,h in H.items(): print(k,h[0],[f'{round(100*x/h[0])}%' for x in h[1:6]])
print('bonne famille en 1er',round(100*fh[1]/fh[0]),'%'); print(*ex,sep='\n')
# origine des pièces des revisites = où était la pièce
print('origine pièces posées en revisite',q("select p.origine,count(*) from pieces p join int_idf i on i.intervention_id=p.intervention_id where i.type='revisite' group by 1"),q("select p.origine,count(*) from pieces p join int_lyon i on i.n_bon=p.intervention_id where i.type='RETOUR' group by 1"))
print('origine pièces dépannage',q("select p.origine,count(*) from pieces p join int_idf i on i.intervention_id=p.intervention_id where i.type='depannage' group by 1"))
# temps
print('temps revisites année 2 (h) idf',q("select count(*),round(sum(trajet_min+duree_sur_site_min)/60),round(avg(trajet_min),1),round(avg(duree_sur_site_min),1) from int_idf where type='revisite' and statut='terminee' and debut_intervention>='2025-12-01'"),'lyon',q("select count(*) from int_lyon where type='RETOUR' and etat='TERMINEE' and date_interv>='2025-12-01'"))
print('coût tech',q("select cout_annuel_charge_tranche,count(*) from salaries where poste like 'Technicien%' and date_sortie is null group by 1"))
