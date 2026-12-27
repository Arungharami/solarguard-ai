"""Illustrative PVWatts reference for a 24-module system. Inputs are hourly or subhourly weather, not inverter data."""
import argparse
import pandas as pd
import pvlib


def reference(data, latitude, longitude, tilt, azimuth, coefficient, mismatch, wiring):
    if not (0 <= mismatch < 1 and 0 <= wiring < 1 and -0.01 <= coefficient <= 0):
        raise ValueError("Invalid fractional loss or power coefficient")
    if data.time.astype(str).str.contains(r'(Z|[+-]\d{2}:?\d{2})$').eq(False).any():
        raise ValueError("Use ISO 8601 timestamps with a zone")
    data=data.set_index(pd.to_datetime(data.time,utc=True))
    if data.index.has_duplicates or not data.index.is_monotonic_increasing:
        raise ValueError("Use unique increasing timestamps")
    sun=pvlib.solarposition.get_solarposition(data.index,latitude,longitude)
    poa=pvlib.irradiance.get_total_irradiance(tilt,azimuth,sun.apparent_zenith,sun.azimuth,
            data.dni_Wm2,data.ghi_Wm2,data.dhi_Wm2)['poa_global'].clip(lower=0)
    params=pvlib.temperature.TEMPERATURE_MODEL_PARAMETERS['sapm']['open_rack_glass_polymer']
    temp=pvlib.temperature.sapm_cell(poa,data.ambient_C,data.wind_ms,**params)
    dc=pvlib.pvsystem.pvwatts_dc(poa,temp,9600,coefficient)*(1-mismatch)*(1-wiring)
    ac=pvlib.inverter.pvwatts(dc,8500/.96,eta_inv_nom=.96)
    return pd.DataFrame(dict(elevation_deg=sun.apparent_elevation,poa_Wm2=poa,cell_C=temp,dc_W=dc,ac_W=ac))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("weather")
    for name,value in [('latitude',26.37),('longitude',-80.1),('tilt',25),('azimuth',180),
                       ('coefficient',-.004),('mismatch',.02),('wiring',.01)]:
        parser.add_argument('--'+name,default=value,type=float)
    args=vars(parser.parse_args())
    print(reference(pd.read_csv(args.pop("weather")),**args).to_csv(index_label='utc'),end='')
