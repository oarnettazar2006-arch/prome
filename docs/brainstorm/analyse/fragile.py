import sqlite3,collections
c=sqlite3.connect('file:b.db?mode=ro',uri=True); q=lambda s,*a:c.execute(s,a).fetchall()
parc={e:(cl,ty,(d or '')[:4]) for e,cl,ty,d in q("select equipement_id,client_ref,type,date_mise_en_service from parc where agence='Gennevilliers'")}
a=collections.Counter(); b=collections.Counter()
for e,d in q("select equipement_id,date_demande from int_idf where type='depannage' and equipement_id<>''"): (a if d<'2025-12-01' else b)[e]+=1
g=collections.defaultdict(lambda:[0,0,0])
for e in parc: k=min(a[e],4); g[k][0]+=b[e]>0; g[k][1]+=1; g[k][2]+=b[e]
print('pannes an1 -> % en panne an2'); [print('  ',k,'+' if k==4 else '',round(100*x/n,1),'%',n,'machines, pannes par machine',round(p/n,2)) for k,(x,n,p) in sorted(g.items())]
g=collections.defaultdict(lambda:[0,0])
for e,(cl,ty,y) in parc.items():
    if y.isdigit() and 1990<int(y)<2026: k=('avant 2010' if int(y)<2010 else '2010-2015' if int(y)<2016 else '2016-2020' if int(y)<2021 else '2021+'); g[k][0]+=b[e]>0; g[k][1]+=1
print('âge'); [print('  ',k,round(100*x/n,1),'%',n) for k,(x,n) in sorted(g.items())]
g=collections.defaultdict(lambda:[0,0])
for e,(cl,ty,y) in parc.items(): g[ty][0]+=b[e]>0; g[ty][1]+=1
print('type'); [print('  ',k,round(100*x/n,1),'%',n) for k,(x,n) in sorted(g.items(),key=lambda z:-z[1][0]/z[1][1])]
cl=[k for k,v in parc.items() if v[0]=='CLI-21741']; print('machines Crêpes & Co',[(e,parc[e][1],parc[e][2],a[e],b[e]) for e in cl])
