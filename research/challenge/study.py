"""Paired synthetic benchmark. Run from any directory with Python 3.12."""
import os
for name in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS'):
    os.environ[name]='1'
import numpy as np, pandas as pd, json, platform, sklearn, pickle, time
from pathlib import Path
from scipy.signal import lfilter
from sklearn.ensemble import RandomForestClassifier,HistGradientBoostingClassifier,IsolationForest
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score,precision_recall_curve,auc
D=Path(__file__).resolve().parent/'results'
D.mkdir(exist_ok=True)
N=144
I=np.arange(N)[None,:]
def make(n,seed):
    rng=np.random.default_rng(seed)
    def u(l,h): return rng.uniform(l,h,(n,1))
    def noise(): return rng.standard_normal((n,N))
    # Five-minute midpoint samples. Shared synthetic irradiance ramp and transient clouds.
    sun=np.sin((I+.5)*np.pi/N)
    g=sun*u(690,1040)
    for _ in range(3):
        g=g*(1-u(.12,.52)*np.exp(-.5*((I-u(10,134))/u(1,6))**2))
    temp=u(24,34)+.025*g
    normal=9.6*(g/1000)*(1-.004*(temp-25))
    active=u(0,1)<.5
    start=rng.integers(16,111,(n,1))
    duration=rng.integers(3,25,(n,1))
    event=(I>=start)&(I<start+duration)&active
    size=u(.03,.20)
    physical=normal*(1-size*event)
    meter=physical*(1+.016*noise())
    shared=.008*noise()
    weather=normal*(1+shared+.012*noise())
    peer=normal*(1+shared+.019*noise())
    return dict(m=meter,w=weather,p=peer,e=event,h=normal,loss=normal-physical,
                start=start,depth=size,length=duration)
def perturb(d,case):
    w,p=d['w'].copy(),d['p'].copy()
    quality=np.ones(w.shape,bool)
    if case.startswith(('W','P','B')):
        a=1+int(case[1:])/100
        if case[0]!='P':w*=a
        if case[0]!='W':p*=a
    elif case=='ramp':w*=1+.10*I/(N-1)
    elif case=='opposed':w*=1.05;p*=.95
    elif case=='sharedLoss':p*=1-d['loss']/d['h']
    elif case=='cloudLag':w[:,1:]=w[:,:-1].copy()
    elif case=='correlated':p=w.copy()
    elif case in ('missing','stale','frozen','silentFreeze'):
        sl=slice(58,70)
        if case=='missing': w[:,sl]=np.nan
        if case=='stale':w[:,sl]=w[:,55:67].copy()
        if 'rozen' in case or case=='silentFreeze':w[:,sl]=w[:,57:58]
        if case!='silentFreeze':quality[:,sl]=False
    elif case!='clean':raise ValueError(case)
    return w,p,quality
def xmat(d,case):
    w,p,valid=perturb(d,case)
    good=valid&np.isfinite(w)
    w=np.where(good,w,p) # numerical placeholder, masked before joint decisions
    gw=1-d['m']/w
    gp=1-d['m']/p
    return np.stack([gw,gp,p/w-1],axis=-1).reshape(-1,3),good,w,p
def fit():
    d=make(120,1401)
    # The clean simulator provides a witness independent of target power.
    errs=np.column_stack([(d[k]/d['h']-1).ravel() for k in ('w','p')])
    cov=np.cov(errs.T)
    alpha=np.clip((cov[1,1]-cov[0,1])/(cov[0,0]+cov[1,1]-2*cov[0,1]),0,1)
    x=xmat(d,'clean')[0]; y=d['e'].ravel()
    models={'Logit':LogisticRegression(C=10,max_iter=500),
            'Forest':RandomForestClassifier(n_estimators=48,max_depth=8,min_samples_leaf=20,random_state=14,n_jobs=1),
            'Boost':HistGradientBoostingClassifier(max_iter=60,max_leaf_nodes=15,early_stopping=False,random_state=14),
            'Isolation':IsolationForest(n_estimators=64,max_samples=256,random_state=14,n_jobs=1)}
    info={'alpha_weather':float(alpha),'covariance':cov.tolist(),'models':{},'python':platform.python_version(),
          'numpy':np.__version__,'sklearn':sklearn.__version__,'pandas':pd.__version__}
    for k,m in models.items():
        if k=='Isolation':m.fit(x[~y])
        else:m.fit(x,y)
        info['models'][k]=dict(params=m.get_params(),pickle_bytes=len(pickle.dumps(m,protocol=5)))
    info['logit']=[*models['Logit'].coef_[0],models['Logit'].intercept_[0]]
    return models,alpha,info

def scores(d,case,models,a,gate=.08):
    X,ok,w,p=xmat(d,case)
    g,b,div=[x.reshape(w.shape) for x in X.T]
    valid=np.ones_like(ok)
    fused=1-d['m']/(a*w+(1-a)*p)
    comp=np.minimum(g,b)
    out={'Fixed10':(g,ok),'Weather6':(g,ok),'Both6':(comp,ok),
         'Weather':(g,ok),'Peer':(b,valid),'Residual':(w-d['m'],ok),
         'Both':(comp,ok),'Weighted':(fused,ok),
         'Gated':(fused,ok&(np.abs(div)<=gate))}
    for k,m in models.items():
        score=-m.score_samples(X) if k=='Isolation' else m.predict_proba(X)[:,1]
        out[k]=score.reshape(w.shape),ok
    return out

def decide(score,ok,thr,persist=2):
    raw=(score>=thr)&ok
    flag=raw.copy()
    for j in range(1,persist):
        flag[:,:j]=False
        flag[:,j:]&=raw[:,:-j]
    start=flag & ~np.column_stack([np.zeros(len(raw),bool),flag[:,:-1]])
    return flag,start

def calibrate():
    d=make(200,2401)
    res={'Fixed10':.1,'Weather6':.06,'Both6':.06}
    for k,(score,valid) in scores(d,'clean',models,alpha).items():
        if k in res:continue
        if k in models: grid=np.arange(1,1001)/1000
        elif k=='Residual':grid=np.arange(1,251)/100
        else:grid=np.arange(1,201)/1000
        for v in grid:
            f,s=decide(score,valid,v)
            if (s&~d['e']).sum()/len(f)<=1/7 and valid.mean()>=.95:
                res[k]=float(v);break
        if k not in res:raise ValueError(k)
    return res

def div(x,y):return x/y if y else np.nan
def metrics(d,case,k,pair,thr,persist=2,rank=False):
    score,ok=pair;f,s=decide(score,ok,thr,persist)
    e=d['e'];onset=s&e;hits=onset.any(1)
    ev=e.any(1)
    false=(s&~e).sum(1)
    delay=((onset.argmax(1)-d['start'].ravel())*5)[hits]
    tp,fp,tn,fn=[int(v.sum()) for v in [f&e,f&~e,~f&ok&~e,~f&ok&e]]
    n=len(ev)
    stat=dict(case=case,method=k,threshold=thr,persistence=persist,TP=tp,FP=fp,TN=tn,FN=fn,
              precision=div(tp,tp+fp),recall=div(tp,tp+fn),specificity=div(tn,fp+tn),F1=div(2*tp,2*tp+fp+fn),
              accuracy=div(tp+tn,tp+fp+tn+fn),events=ev.sum(),hits=hits.sum(),event_recall=div(hits.sum(),ev.sum()),
              false_day=false.mean(),coverage=ok.mean(),delay_min=delay.mean() if len(delay) else np.nan,
              occupancy=div(fp,(~e).sum()),deferred_event_samples=(~ok&e).sum(),all_hit_overlap=(f&e).any(1).sum(),
              feasible=bool(false.mean()<=1/7 and ok.mean()>=.95))
    if rank and len(np.unique(e[ok]))==2:
        pr,rc,_=precision_recall_curve(e[ok],score[ok])
        stat.update(AP=average_precision_score(e[ok],score[ok]),PR_AUC=auc(rc,pr))
        if case=='W+5':
            for j in np.linspace(0,len(pr)-1,401,dtype=int):
                curves.append([k,pr[j],rc[j]])
    daily=pd.DataFrame(dict(day=np.arange(n),event=ev.astype(int),hit=hits.astype(int),false=false,
                             depth=d['depth'].ravel(),duration=d['length'].ravel(),case=case,method=k))
    return stat,daily

def boot(x):
    return [float(x.mean()),*np.quantile(x[indices].mean(1),[.025,.975])]
def energy(d,case):
    w,p,ok=perturb(d,case)
    for method,ref in [('weather',w),('peer',p),('weighted',alpha*w+(1-alpha)*p)]:
        valid=np.isfinite(ref) if method=='peer' else np.isfinite(ref)&ok
        gap=np.where(valid,np.maximum(0,ref-d['m']),0).sum(1)/12
        loss=np.where(valid,d['loss'],0).sum(1)/12
        err=gap-loss
        z=(ref-d['h'])[valid]
        yield dict(case=case,method=method,mae_kw=np.abs(z).mean(),rmse_kw=np.mean(z*z)**.5,
                   apparent=gap.mean(),truth=loss.mean(),bias=err.mean(),mae_kwh=np.abs(err).mean(),
                   healthy_gap=gap[~d['e'].any(1)].mean(),coverage=valid.mean(),
                   low=boot(err)[1],high=boot(err)[2])
def main():
    global models,alpha,indices,curves
    models,alpha,info=fit()
    thresholds=calibrate()
    d=make(400,3401)
    indices=np.random.default_rng(4401).integers(0,400,(5000,400))
    curves=[];rows=[];days=[];gaps=[];ablate=[]
    cases=['clean']+[k+('%+d'%j) for k in 'WPB' for j in [-10,-5,-3,-1,1,3,5,10]]+['ramp','opposed','sharedLoss','cloudLag','correlated','missing','stale','frozen','silentFreeze']
    for case in cases:
        all_scores=scores(d,case,models,alpha)
        for k,v in all_scores.items():
            stat,daily=metrics(d,case,k,v,thresholds[k],rank=case in ['clean','W+5','P+5','B+5','ramp'])
            rows.append(stat);days.append(daily)
        gaps.extend(energy(d,case))
        if case in ['clean','W+5','P+5','B+5','W-5','W+10','opposed']:
            for j in (1,2,3):
                for k in ('Both6','Weather6','Weighted'):
                    ablate.append(dict(**metrics(d,case,k,all_scores[k],thresholds[k],j)[0],gate=None))
                for gate in [.02,.04,.06,.08,.10,.12,.16,.20]:
                    pair=scores(d,case,{},alpha,gate)['Gated']
                    ablate.append(dict(**metrics(d,case,'Gated',pair,thresholds['Gated'],j)[0],gate=gate))
    daily=pd.concat(days)
    daily.to_csv(D/'paired-days.csv.gz',index=False,compression={'method':'gzip','mtime':0})
    for f,data in [('metrics',rows),('energy',gaps),('ablation',ablate)]:
        pd.DataFrame(data).to_csv(D/(f+'.csv'),index=False)
    pd.DataFrame(curves,columns=['method','precision','recall']).to_csv(D/'curves.csv',index=False)
    contrasts=[]
    for case in cases:
        sub=daily[daily.case==case].set_index('method')
        a=sub.loc['Both6'].set_index('day');b=sub.loc['Weather6'].set_index('day')
        assert a.index.equals(b.index) and a.index.is_unique and len(a)==400
        diff=(a.false-b.false).to_numpy();ev=a.event.to_numpy()
        h=(a.hit-b.hit).to_numpy()
        rb=h[indices].sum(1)/ev[indices].sum(1)
        contrasts.append([case,*boot(diff),h.sum()/ev.sum(),*np.quantile(rb,[.025,.975])])
    assert np.isfinite(np.array(contrasts,dtype=object)[:,1:].astype(float)).all()
    pd.DataFrame(contrasts,columns=['case','false_diff','false_lo','false_hi','recall_diff','recall_lo','recall_hi']).to_csv(D/'contrasts.csv',index=False)
    j=int(np.where(d['e'].any(1))[0][0])
    pd.DataFrame({k:v[j] for k,v in d.items() if v.shape[1]==N}).to_csv(D/'trace.csv',index=False)
    X=xmat(d,'W+5')[0];coef=np.array(info['logit']);z=X@coef[:3]+coef[3]
    q=coef/np.abs(coef).max()*127;qs=np.rint(q)*np.abs(coef).max()/127
    flip=(z>=np.log(thresholds['Logit']/(1-thresholds['Logit'])))!=(X@qs[:3]+qs[3]>=np.log(thresholds['Logit']/(1-thresholds['Logit'])))
    info.update(n_flips=int(flip.sum()),quant=qs.tolist(),thresholds=thresholds)
    (D/'setup.json').write_text(json.dumps(info,indent=2))
    print(thresholds)
if __name__=='__main__':main()
