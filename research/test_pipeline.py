import unittest
from datetime import date, datetime, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory

from prepare import prepare, LOCAL
from compare import compare


class DataChecks(unittest.TestCase):
    def test_align_and_replay(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp)
            a,b,c=['time,GTI'],['time,Pg,Fault'],['time,Pg']
            for i in range(3):
                for j in range(40):
                    t=datetime(2022,1,1+i,10)+timedelta(seconds=j*5)
                    label=int(i==2 and 10<=j<20)
                    b.append(f"{t},{(600+j)*(1-.4*label)},{label}")
                    if j!=4: c.append(f"{t},{590+j}")
                    # Next record is in the future. Respect the 2 s tolerance.
                    a.append(f"{t+timedelta(seconds=int(j==6))},{510+j}")
            for k,lines in enumerate([a,b,c],1):
                (root/f'dt{k}.csv').write_text('\n'.join(lines))
            out=root/'audit'
            info=prepare(root,out,'time',LOCAL,date(2022,1,1),date(2022,1,2))
            self.assertEqual((info['rows'],info['missing_peer'],info['missing_weather']),(120,3,3))
            results=compare(out)
            self.assertEqual(results['holdout_rows'],38)
            self.assertEqual(len(results['metrics']),85)
            self.assertTrue(all(sum(x[k] for k in ('tp','tn','fp','fn'))==38 for x in results['metrics']))

    def test_physics(self):
        try:
            from physics import reference
        except ModuleNotFoundError as exc:
            if exc.name=='pvlib': self.skipTest('Install research requirements for pvlib')
            raise
        import pandas as pd
        weather=pd.DataFrame(dict(time=['2026-12-12T17:00:00Z'],dni_Wm2=[800],ghi_Wm2=[750],
                                  dhi_Wm2=[140],ambient_C=[25],wind_ms=[2]))
        result=reference(weather,26.37,-80.1,25,180,-.004,.02,.01)
        self.assertTrue(0<result.ac_W.iloc[0]<=8500)


if __name__=='__main__':
    unittest.main()
