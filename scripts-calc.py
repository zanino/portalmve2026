import pandas as pd, json, sys
df=pd.read_excel(sys.argv[1],'POL')
df.columns=['status','razao','cnpj','cidade','assoc','tipo','produto','desc','desc1','tp','dt_cria','dt_aceite','dt_cad','dt_receb','dt_colab','dt_oper','dt_canc','rowid']
df=df[df.dt_cria.notna()].copy()
df['ano']=df.dt_cria.dt.year
order=['Proposta enviada','Proposta aceita','Cliente cadastrado','Colaborador Cadastrado','Recebido','Entregue','Cliente operante']
rank={s:i for i,s in enumerate(order)}
df['rank']=df.status.map(rank)  # cancelada -> NaN
df['canc']=df.status=='Cancelada'
onb=order[1:6]
def summary(d):
    env=len(d); ace=int((d['rank']>=1).sum()); ope=int((d['rank']==6).sum())
    return dict(enviadas=env, aceitas=ace, onboarding=int(d.status.isin(onb).sum()), operantes=ope,
        pendentes=int((d.status=='Proposta enviada').sum()), canceladas=int(d.canc.sum()),
        convAceite=round(ace/env*100,1), convOperante=round(ope/env*100,1), aceiteParaOperante=round(ope/ace*100,1) if ace else 0)
out={}
out['total']=summary(df); out['y2025']=summary(df[df.ano==2025]); out['y2026']=summary(df[df.ano==2026])
m25=df[df.ano==2025].dt_cria.dt.month.nunique(); m26=df[df.ano==2026].dt_cria.dt.month.nunique()
out['meses']={'y2025':m25,'y2026':m26}
# funnel 2026 + total
def funnel(d):
    labels=['Enviadas','Aceitas','Cliente cadastrado','Colaboradores cadastrados','Cartões recebidos','Cartões entregues','Operante']
    res=[]
    for i,l in enumerate(labels):
        n=len(d) if i==0 else int((d['rank']>=i).sum())
        parados=int((d.status==order[i]).sum())
        res.append(dict(etapa=l,alcancou=n,parados=parados))
    return res
out['funil2026']=funnel(df[df.ano==2026]); out['funilTotal']=funnel(df)
# monthly
df['mes']=df.dt_cria.dt.to_period('M').astype(str)
mm=df.groupby('mes').apply(lambda g: pd.Series(dict(enviadas=len(g),aceitas=int((g['rank']>=1).sum()),operantes=int((g['rank']==6).sum()),canceladas=int(g.canc.sum())))).reset_index()
out['mensal']=mm.to_dict('records')
# aging of onboarding stuck
ref=pd.Timestamp('2026-12-10')
o=df[df.status.isin(onb)].copy()
o['ult']=o[['dt_aceite','dt_cad','dt_receb','dt_colab']].max(axis=1)
o['dias']=(ref-o.ult).dt.days
bins=[-1,15,30,60,9999]; lab=['até 15 dias','16–30 dias','31–60 dias','+60 dias']
o['faixa']=pd.cut(o.dias,bins,labels=lab)
out['aging']=[dict(faixa=l,n=int((o.faixa==l).sum())) for l in lab]
out['agingPorEtapa']=[dict(etapa=s, n=int((o.status==s).sum()), mediana=int(o[o.status==s].dias.median()) if (o.status==s).any() else 0, risco=int(((o.status==s)&(o.dias>30)).sum())) for s in onb]
# pending proposals aging
p=df[df.status=='Proposta enviada']; pd_=(ref-p.dt_cria).dt.days
out['propostasParadas']=dict(total=len(p), mais30=int((pd_>30).sum()), mais90=int((pd_>90).sum()))
# cancel
c=df[df.canc]
out['cancel']=dict(total=len(c), diasMedianos=float((c.dt_canc-c.dt_cria).dt.days.median()), ate7=int(((c.dt_canc-c.dt_cria).dt.days<=7).sum()), comData=int(c.dt_canc.notna().sum()), comDesconto=int(c.desc.notna().sum()))
# times
def med(a,b):
    x=(df[b]-df[a]).dt.total_seconds()/86400; x=x[x>=0]; return round(float(x.median()),1)
out['tempos']=[dict(etapa='Envio → Aceite',dias=med('dt_cria','dt_aceite')),dict(etapa='Aceite → Cadastro',dias=med('dt_aceite','dt_cad')),dict(etapa='Cadastro → Colaboradores',dias=med('dt_cad','dt_colab')),dict(etapa='Colaboradores → Operante',dias=med('dt_colab','dt_oper')),dict(etapa='Envio → Operante',dias=med('dt_cria','dt_oper'))]
# associations
df['ac']=df.assoc.fillna('Sem associação')
def ac(g):
    return pd.Series(dict(enviadas=len(g),aceitas=int((g['rank']>=1).sum()),operantes=int((g['rank']==6).sum()),canceladas=int(g.canc.sum()),
      e2025=int((g.ano==2025).sum()),e2026=int((g.ano==2026).sum()),o2026=int(((g.ano==2026)&(g['rank']==6)).sum()), cidade=g.cidade.mode().iat[0] if g.cidade.notna().any() else ''))
a=df.groupby('ac').apply(ac).reset_index()
a['conv']=(a.operantes/a.enviadas*100).round(1)
a=a.sort_values(['operantes','enviadas'],ascending=False)
named=a[a.ac!='Sem associação']
out['assocTop']=named.head(10).to_dict('records')
out['assocResumo']=dict(total=int(len(named)), ativas2026=int((named.e2026>0).sum()), ativas2025=int((named.e2025>0).sum()), novas2026=int(((named.e2025==0)&(named.e2026>0)).sum()),
   comOperante=int((named.operantes>0).sum()), top10share=round(named.head(10).operantes.sum()/named.operantes.sum()*100,1), semAssoc=a[a.ac=='Sem associação'].to_dict('records')[0],
   cidades=int(df.cidade.nunique()))
q=named[named.enviadas>=10].sort_values('conv',ascending=False)
out['assocConvTop']=q.head(6)[['ac','enviadas','operantes','conv']].to_dict('records')
out['assocConvBottom']=q.tail(4)[['ac','enviadas','operantes','conv']].to_dict('records')
# products & contract
prods=df.produto.dropna().str.split(',').explode().str.strip().replace({'Livre':'Livre / Premiação'})
out['produtos']=[dict(nome=k,n=int(v)) for k,v in prods.value_counts().items()]
out['contrato']=[dict(nome=k,n=int(v)) for k,v in df.tipo.value_counts().items()]
out['descontos']=[dict(nome=k,n=int(v)) for k,v in df.desc.value_counts().sort_index().items()]
out['geradoEm']='2026-12-10'
json.dump(out,open(sys.argv[2],'w',encoding='utf-8'),ensure_ascii=False,indent=1,default=str)
print(json.dumps({k:out[k] for k in ['total','y2025','y2026','meses','funil2026','aging','agingPorEtapa','propostasParadas','cancel','tempos','assocResumo','assocConvTop','assocConvBottom']},ensure_ascii=False,default=str))
print(pd.DataFrame(out['assocTop'])[['ac','enviadas','operantes','conv','e2025','e2026']])
