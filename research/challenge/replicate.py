"""Exploratory fixed-policy replication across new IID batches and correlated errors."""
from study import *
def run():
    rows=[]
    for seed in range(5401,5421):
        d=make(400,seed)
        for rho in (0.,.75):
            inputs={**d}
            if rho:
                for k in ['m','w','p']:
                    base=d['h']-d['loss'] if k=='m' else d['h']
                    x=d[k]/base-1
                    x[:,1:]*=np.sqrt(1-rho*rho)
                    inputs[k]=base*(1+lfilter([1],[1,-rho],x,axis=1))
            for case in ['clean','W+5','ramp','sharedLoss','B+5']:
                panel=scores(inputs,case,{},.5)
                for k,t in [('Weather6',.06),('Both6',.06),('Fixed10',.10)]:
                    stat,z=metrics(inputs,case,k,panel[k],t)
                    rows.append(dict(seed=seed,rho=rho,**stat))
    v=pd.DataFrame(rows)
    v.to_csv(D/'replication.csv',index=False)
    z=v[v.case=='W+5']
    print(z.groupby(['rho','method']).agg({'false_day':['min','median','max'],'event_recall':['min','median','max'],'feasible':'sum'}).to_string())
    diff=z[z.rho==0].pivot(index='seed',columns='method',values='event_recall')
    print('Both6 minus Fixed10 recall', (diff.Both6-diff.Fixed10).describe())
if __name__=='__main__':run()
