"""Exploratory correlated-error replay with thresholds held fixed."""
from study import *
from scipy.signal import lfilter
d=make(400,3401)
# Serial correlation preserves marginal normality. First innovation is stationary.
reps=[]
for rho in [0,.25,.5,.75,.9,.98]:
    def serial(x):
        x=x.copy()
        x[:,1:]*=np.sqrt(1-rho**2)
        return lfilter([1],[1,-rho],x,axis=1)
    trial={**d}
    for k in ['m','w','p']:
        base=d['h']-d['loss'] if k=='m' else d['h']
        trial[k]=base*(1+serial(d[k]/base-1))
    for case in ['clean','W+5','B+5','P+5','W-5','ramp']:
        score=scores(trial,case,{},.5)
        for k,t in [('Weather6',.06),('Both6',.06),('Fixed10',.10)]:
            s,z=metrics(trial,case,k,score[k],t)
            s['rho']=rho
            s['healthy_days_only']=z.loc[z.event==0,'false'].mean()
            reps.append(s)
pd.DataFrame(reps).to_csv(D/'serial.csv',index=False)
