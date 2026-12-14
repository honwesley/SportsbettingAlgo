# College basketball: one row per game from hoopR play-by-play parquet -> data/raw/hoopr/cbb-games.csv (for model/features/cbb-v63.js).
# Needs Python with pyarrow + pandas (pip3 install pyarrow pandas). Run: python3 model/features/cbb-extract.py
import pyarrow.parquet as pq, sys, pandas as pd, glob, os
import os.path as P; base=P.join(P.dirname(P.abspath(__file__)),'..','..','data','raw','hoopr','cbb')
out=[]
for d in sorted(glob.glob(base+'/*/pbp.parquet')):
    y=int(d.split('/')[-2])
    cols=['game_id','season','season_type','game_date','game_date_time','home_team_id','home_team_name','away_team_id','away_team_name','home_score','away_score','home_team_spread','game_spread','home_favorite','game_spread_available','possession_number','period_number']
    sch=set(pq.read_schema(d).names); cols=[c for c in cols if c in sch]
    t=pq.read_table(d,columns=cols).to_pandas()
    g=t.groupby('game_id').agg(season=('season','first'),season_type=('season_type','first'),date=('game_date','first'),dt=('game_date_time','first'),hid=('home_team_id','first'),hn=('home_team_name','first'),aid=('away_team_id','first'),an=('away_team_name','first'),hs=('home_score','max'),as_=('away_score','max'),hsp=('home_team_spread','first'),gsp=('game_spread','first'),fav=('home_favorite','first'),avail=('game_spread_available','first'),poss=('possession_number','max'),per=('period_number','max')).reset_index()
    out.append(g); print(y,len(g),g.avail.mean(),file=sys.stderr)
df=pd.concat(out); df.to_csv(P.join(base,'..','cbb-games.csv'),index=False)
a=df[df.avail==True]; m=a.hs-a.as_
print('corr margin vs -home_team_spread',(m).corr(-a.hsp), 'vs gsp',m.corr(a.gsp))
print(a[['hsp','gsp','fav']].head(10))
