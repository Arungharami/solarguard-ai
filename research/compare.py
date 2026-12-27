"""Fit Normal-reference estimators on complete dates. Score measured and perturbed holdouts separately."""
import argparse
from pathlib import Path
import json
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor, HistGradientBoostingRegressor, IsolationForest
from sklearn.linear_model import LinearRegression
from sklearn.metrics import confusion_matrix, mean_absolute_error


def features(d):
    return d[['GTI_Wm2','peer_W']].to_numpy()


def compare(folder):
    frames = []
    for path in sorted(folder.glob('????-??-??.csv')):
        frame = pd.read_csv(path)
        frame['date'] = path.stem
        frames.append(frame)
    if not frames:
        raise ValueError('Prepare day files first')
    raw = pd.concat(frames, ignore_index=True)
    usable = raw.dropna(subset=['GTI_Wm2','peer_W','Pg_W','fault'])
    usable = usable[(usable.GTI_Wm2 >= 100) & (usable.peer_W >= 100)]
    train = usable[(usable.split == 'train') & (usable.fault == 0)]
    cal = usable[(usable.split == 'calibration') & (usable.fault == 0)]
    test = usable[usable.split == 'test']
    if min(len(train), len(cal), len(test)) < 20 or test.fault.eq(0).nunique() < 2:
        raise ValueError('Require 20+ rows per split and both classes on held-out dates')
    fit = train.sample(min(80000,len(train)), random_state=70)
    results = {'rows':len(raw), 'eligible':len(usable),'holdout_rows':len(test),
               'holdout_dates':sorted(test.date.unique().tolist()),'metrics':[]}
    methods = {
        'peer_linear': LinearRegression(),
        'weather_linear': LinearRegression(),
        'joint_forest': RandomForestRegressor(n_estimators=40,min_samples_leaf=30,max_depth=12,random_state=70),
        'joint_boosting': HistGradientBoostingRegressor(max_iter=60,early_stopping=False,random_state=70),
        'joint_isolation': IsolationForest(n_estimators=60,random_state=70)
    }
    for name, model in methods.items():
        def inputs(df):
            x=features(df)
            if name.startswith('peer'): return x[:,1:]
            if name.startswith('weather'): return x[:,:1]
            if name.endswith('isolation'): return np.column_stack([x,df.Pg_W])
            return x

        def score(df):
            if name.endswith('isolation'):
                return -model.score_samples(inputs(df)), None
            predicted=np.maximum(1,model.predict(inputs(df)))
            ok=df.fault.eq(0)
            return 1-df.Pg_W.to_numpy()/predicted,float(mean_absolute_error(df.Pg_W[ok],predicted[ok]))

        model.fit(inputs(fit),fit.Pg_W)
        threshold=float(np.quantile(score(cal)[0],.99))
        for channel,offset in [('clean',0)]+[(k,b) for k in ['GTI_Wm2','peer_W'] for b in [-10,-5,-3,-1,1,3,5,10]]:
            perturbed = test if offset==0 else test.assign(**{channel:test[channel]*(1+offset/100)})
            values,mae=score(perturbed)
            tn,fp,fn,tp=confusion_matrix(test.fault.ne(0),values>threshold,labels=[False,True]).ravel().tolist()
            results['metrics'].append(dict(method=name,channel=channel,bias_pct=offset,threshold=threshold,
                healthy_mae_W=mae,tn=tn,fp=fp,fn=fn,tp=tp,recall=tp/(tp+fn),fpr=fp/(fp+tn)))
    return results


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    print(json.dumps(compare(parser.parse_args().folder),indent=2,allow_nan=False))
