import os
src=open(os.path.dirname(os.path.abspath(__file__))+'/budget.py',encoding='utf-8').read().split('for p in (5000')[0].replace('return round(s)','global OK; OK=ok; return round(s)')
exec(src); print(joue(10000)[:6])
for met in ('Technicien frigoriste','Technicien cuisine professionnelle'):
    print(met,sorted(f"{r} ({pa[r]:.0f} €)" for r,m in OK if m==met))
for t in ('E052','E072','E078','E056','E064','E071','E081','E089','E068','E084','E079'): print(t,tech.get(t),'POMPE-FRI-100 dans son camion:',kit[t].get('POMPE-FRI-100',0) if t in kit else 'pas de kit',end=' ; ')
print(); print('stock dépôt POMPE-FRI-100',q("select * from mag where ref='POMPE-FRI-100'"),'prix',q("select * from catalogue where ref='POMPE-FRI-100'"))
