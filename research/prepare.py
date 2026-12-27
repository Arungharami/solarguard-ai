"""Stream La Réunion v3 CSVs into aligned local-day files. Never modify source rows."""
import argparse
import csv
import json
import math
from collections import Counter
from datetime import datetime, timedelta, timezone
from itertools import groupby
from pathlib import Path

LOCAL = timezone(timedelta(hours=4))
FAULTS = {0, 1, 2.1, 2.2, 2.3, 3.1, 3.2, 4}
COLUMNS = ['time', 'Pg_W', 'peer_W', 'GTI_Wm2', 'fault', 'age_s', 'split']


def numeric(text):
    try:
        value = float(text.strip().replace(',', '.'))
        return value if math.isfinite(value) else None
    except (AttributeError, ValueError):
        return None


def samples(path, fields, stamp, zone, audit):
    with path.open(encoding="utf-8-sig", newline="") as fh:
        dialect = csv.Sniffer().sniff(fh.read(8192), delimiters=',;\t')
        fh.seek(0)
        source = csv.DictReader(fh, dialect=dialect)
        names = {c.lower().strip(): c for c in source.fieldnames}
        if not all(f.lower() in names for f in [stamp, *fields]):
            raise ValueError(f"{path} requires {stamp} and {fields}, found {source.fieldnames}")
        previous = None
        for row in source:
            raw = row[names[stamp.lower()]].strip()
            try:
                t = datetime.fromisoformat(raw.replace('Z', '+00:00'))
            except ValueError as exc:
                raise ValueError(f"Use ISO 8601 timestamps. Check {path} row {source.line_num}") from exc
            if t.tzinfo is None:
                t = t.replace(tzinfo=zone)
            t = t.astimezone(LOCAL)
            if previous is not None and t <= previous:
                raise ValueError(f"Duplicate or unordered timestamps at {path} row {source.line_num}")
            previous = t
            values = [numeric(row[names[f.lower()]]) for f in fields]
            if values[0] is not None and not -100 <= values[0] <= (2000 if fields[0]=='GTI' else 4000):
                audit['range_flags'] += 1
                values[0] = None
            yield t, values


def align(target, peer, weather, audit):
    nxt = next(peer, None)
    met = next(weather, None)
    last = None
    for t, (power, fault) in target:
        while nxt and nxt[0] < t:
            nxt = next(peer, None)
        while met and met[0] <= t:
            last, met = met, next(weather, None)
        age = (t-last[0]).total_seconds() if last else None
        g = last[1][0] if age is not None and age <= 2 else None
        control = nxt[1][0] if nxt and nxt[0] == t else None
        audit['rows'] += 1
        audit['missing_target'] += power is None
        audit['missing_weather'] += g is None
        audit['missing_peer'] += control is None
        audit['unknown_labels'] += fault not in FAULTS
        yield t, power, control, g, fault if fault in FAULTS else None, age


def prepare(folder, out, stamp, zone, train_end, cal_end):
    if not train_end < cal_end:
        raise ValueError("Use strictly increasing partition boundaries")
    out.mkdir(parents=True, exist_ok=False)
    audit = Counter({k:0 for k in ['rows','missing_weather','missing_peer','missing_target',
                                    'unknown_labels','range_flags','train_days','calibration_days','test_days']})
    def stream(prefix, fields):
        paths = list(folder.glob(prefix+'*.csv'))
        if len(paths)!=1:
            raise ValueError(f"Expected one {prefix} CSV")
        return samples(paths[0], fields, stamp, zone, audit)
    records = align(stream('dt2', ['Pg','Fault']),stream('dt3', ['Pg']),stream('dt1', ['GTI']),audit)
    prev, prev_fault, prev_split = None, None, None
    for day, group in groupby(records, key=lambda row:row[0].date()):
        split = 'train' if day <= train_end else 'calibration' if day <= cal_end else 'test'
        audit[split+'_days'] += 1
        with (out/(day.isoformat()+'.csv')).open('w', newline='') as fh:
            dest = csv.writer(fh)
            dest.writerow(COLUMNS)
            for t, p, peer, g, fault, age in group:
                if prev and (t-prev).total_seconds()>5:
                    audit['target_gaps'] += 1
                if prev_fault and fault and split != prev_split:
                    raise ValueError("Possible event straddles split. Move boundary and use a fresh folder.")
                audit[split+'_positive_rows'] += bool(fault)
                dest.writerow([t.isoformat(),p,peer,g,fault,age,split])
                prev,prev_fault,prev_split = t,fault,split
    if not all(audit[s+'_days'] for s in ['train','calibration','test']):
        raise ValueError("Each split requires at least one complete date group")
    result = dict(audit, timezone="UTC+04", train_end=str(train_end), calibration_end=str(cal_end))
    (out/'audit.json').write_text(json.dumps(result,indent=2))
    return result


if __name__=='__main__':
    from datetime import date
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('folder', type=Path)
    ap.add_argument('out', type=Path)
    ap.add_argument('--stamp', required=True, help="Timestamp column shared by the three files")
    ap.add_argument('--naive', required=True, choices=['UTC','local'])
    ap.add_argument('--units', required=True, choices=['W,W/m2'], help='Specify after checking raw units')
    ap.add_argument('--train-end', required=True, type=date.fromisoformat)
    ap.add_argument('--cal-end', required=True, type=date.fromisoformat)
    args=ap.parse_args()
    print(prepare(args.folder,args.out,args.stamp,LOCAL if args.naive=='local' else timezone.utc,
                  args.train_end,args.cal_end))
