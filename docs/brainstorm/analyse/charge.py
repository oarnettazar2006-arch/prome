import csv,json,sqlite3,re,os,sys,datetime as dt
D=os.environ.get('DATA') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','data','')
db=sys.argv[1]
if os.path.exists(db): os.remove(db)
c=sqlite3.connect(db); c.execute('pragma journal_mode=off'); c.execute('pragma synchronous=off')
csv.field_size_limit(10**9)
def slug(h):
    for a,b in zip('éèêëàâîïôûùçÉÈÀ°','eeeeaaiiouucEEA '): h=h.replace(a,b)
    return re.sub(r'\W+','_',h.strip().lower()).strip('_')
def num(v):
    v=(v or '').replace('\u00a0','').replace('\u202f','').replace(' ','').replace(',','.')
    try: return float(v)
    except: return None
def dfr(v):
    v=(v or '').strip()
    m=re.match(r'(\d\d)/(\d\d)/(\d{2,4})(.*)',v)
    if not m: return v or None
    y=m[3]; y='20'+y if len(y)==2 else y
    return f'{y}-{m[2]}-{m[1]}'+(m[4] or '')
T={'devis':'commerce/devis.csv','contrats':'contrats/contrats_maintenance.csv','cli_idf':'crm/clients_idf_sellsy.csv','cli_lyon':'crm/clients_lyon_ebp.csv','fac_idf':'finance/factures_idf_sage.csv','fac_lyon':'finance/factures_lyon_ebp.csv','int_idf':'interventions/interventions_idf.csv','int_lyon':'interventions/interventions_lyon.csv','planif':'interventions/interventions_planifiees.csv','pieces':'interventions/pieces_utilisees.csv','parc':'parc/parc_equipements.csv','planning':'rh/planning_techniciens.csv','salaries':'rh/salaries.csv','catalogue':'stock/catalogue_pieces.csv','garanties':'stock/garanties_constructeur.csv','mag':'stock/stock_magasins.csv','van':'stock/stock_vehicules.csv','appels':'telephonie/appels_aircall.csv'}
for t,f in T.items():
    ly='lyon' in t
    with open(D+f,encoding='utf-8-sig',newline='') as h:
        r=csv.reader(h,delimiter=';' if ly else ','); H=[slug(x) for x in next(r)]
        rows=[]
        for x in r:
            if len(x)!=len(H): x=(x+['']*len(H))[:len(H)]
            o=[]
            for k,v in zip(H,x):
                v=v.strip()
                if ly and (k.startswith('date') or k in('echeance','reglee_le','saisi_le')): v=dfr(v)
                elif re.search(r'montant|prix|total_|tva|_min$|^quantite|^stock_|seuil|_ht$|_ttc$|_s$|^nb_|relances|charge_kg|encours',k): v=num(v)
                o.append(v if v!='' else None)
            rows.append(o)
    if t=='int_idf': # 326 visites en double dans l'export
        n=len(rows); rows=list({x[0]:x for x in reversed(rows)}.values())[::-1]; print('doublons retirés',n-len(rows))
    c.execute(f'create table {t}('+','.join(f'"{k}"' for k in H)+')'); c.executemany(f'insert into {t} values({",".join("?"*len(H))})',rows)
for t,f in (('mails','messagerie/courriels.jsonl'),('teams','messagerie/teams.jsonl')):
    R=[json.loads(l) for l in open(D+f,encoding='utf-8')]; K=list(R[0])
    c.execute(f'create table {t}('+','.join(f'"{k}"' for k in K)+')'); c.executemany(f'insert into {t} values({",".join("?"*len(K))})',[[json.dumps(x.get(k),ensure_ascii=False) if isinstance(x.get(k),(list,dict)) else x.get(k) for k in K] for x in R])
for i in ('int_idf(intervention_id)','int_lyon(n_bon)','fac_idf(intervention_id)','fac_lyon(ref_bon)','pieces(intervention_id)','parc(equipement_id)','contrats(contrat_id)','contrats(client_ref)','catalogue(ref)','int_idf(client_ref)','mails(thread)','parc(client_ref)','int_idf(intervention_origine)'):
    c.execute('create index ix_'+re.sub(r'\W','_',i)+' on '+i)
c.commit()
for t in list(T)+['mails','teams']:
    cols=[r[1] for r in c.execute(f'pragma table_info({t})')]
    print(t,c.execute(f'select count(*) from {t}').fetchone()[0],'|',', '.join(cols)); print('   ex:',str(c.execute(f'select * from {t} limit 1 offset 50').fetchone())[:420])
