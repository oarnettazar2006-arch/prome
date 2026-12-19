import os
src=open(os.path.dirname(os.path.abspath(__file__))+'/budget.py',encoding='utf-8').read().split('for p in (5000')[0].replace('return round(s)','global OK; OK=ok; return round(s)')
exec(src); r=joue(10000); print(r[:6],'références distinctes',len({x for x,_ in OK}))
v={}
for t,x,n,qc in q("select technicien,ref,quantite,quantite_cible_kit from van"): y=v.setdefault((t,x),[0,0]); y[0]+=float(n or 0); y[1]+=float(qc or 0)
P=[y for (t,x),y in v.items() if y[1]>0 and t in idf]; z=sum(y[0]<=0 for y in P)/len(P)
pr=[b for b in bes if b[0] and b[2] in kit and kit[b[2]].get(b[1],0)>0]; m=sum(b[3] for b in pr)/len(pr); a2=[b for b in bes if b[0]]
print('pièce vraiment à bord en année 2',sum(not b[3] for b in a2),'sur',len(a2))
print('retours évités avec ruptures: inventaire',round(100*z,1),'% ->',round(r[3]*(1-z)),'| vécues en année 2',round(100*m,1),'% ->',round(r[3]*(1-m)))
for met in ('Technicien frigoriste','Technicien cuisine professionnelle'):
    print(met,sorted(f"{r} ({pa[r]:.0f} €)" for r,m in OK if m==met))
for t in ('E052','E072','E078','E056','E064','E071','E081','E089','E068','E084','E079'): print(t,tech.get(t),'POMPE-FRI-100 dans son camion:',kit[t].get('POMPE-FRI-100',0) if t in kit else 'pas de kit',end=' ; ')
print(); print('stock dépôt POMPE-FRI-100',q("select * from mag where ref='POMPE-FRI-100'"),'prix',q("select * from catalogue where ref='POMPE-FRI-100'"))
