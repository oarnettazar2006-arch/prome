# La pièce qui manquait était-elle dans le camion d'un collègue, ou au magasin ?
# Limite : l'inventaire des camions est celui de novembre 2026, pas celui du jour de la panne.
import sqlite3,re,collections
c=sqlite3.connect('file:b.db?mode=ro',uri=True); q=lambda s,*a:c.execute(s,a).fetchall()
site=dict(q("select matricule,site from salaries")); van=collections.defaultdict(set)
for t,r,n in q("select technicien,ref,quantite from van"):
    if n and float(n)>0: van[r].add(t)
mag=dict(q("select ref,stock_gennevilliers from mag"))
for deb in ('2025-12-01','2026-09-01'):
    tot=au=sm=0
    for cr,te in q("select compte_rendu,technicien from int_idf where type='depannage' and resultat='piece_a_commander' and debut_intervention>=?",deb):
        m=re.search(r'([A-Z]+-[A-Z]+-\d{3})',cr or '')
        if not m: continue
        tot+=1; r=m.group(1); s={t for t in van[r] if site.get(t)=='Gennevilliers' and t!=te}
        au+=bool(s); sm+=(not s and (mag.get(r) or 0)>0)
    print('depuis',deb,'| visites sans la pièce',tot,'| pièce dans un autre camion de Paris',au,f'({round(100*au/tot)} %)','| sinon au magasin de Gennevilliers',sm,f'({round(100*sm/tot)} %)')
