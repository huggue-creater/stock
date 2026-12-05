import json, datetime as dt
from update import fetch_weekly
CASES=[("나스닥 2000","^IXIC","1994-01-01","2004-06-30"),("시스코 2000","CSCO","1995-01-01","2004-06-30"),
("닛케이 1989","^N225","1984-01-01","1995-12-31"),("상하이 2007","000001.SS","2004-01-01","2010-12-31"),
("상하이 2015","000001.SS","2012-01-01","2018-12-31"),("비트코인 2017","BTC-USD","2014-09-15","2020-06-30"),
("비트코인 2021","BTC-USD","2018-06-01","2024-01-31"),("엔비디아 2021","NVDA","2017-01-01","2023-03-31"),
("ARKK 2021","ARKK","2016-01-01","2024-06-30"),("삼전 2018","005930.KS","2013-01-01","2019-11-30"),
("하닉 2018","000660.KS","2013-01-01","2019-11-30"),("삼전 2021","005930.KS","2017-01-01","2023-12-31"),
("하닉 2021","000660.KS","2017-01-01","2023-12-31"),
("비트코인 2017 (원화)","BTC-KRW","2014-09-15","2020-06-30","replayOnly")]  # 재현 화면용, 통계에는 넣지 않음(달러 케이스와 같은 버블)
ep=lambda s:int(dt.datetime.fromisoformat(s).replace(tzinfo=dt.timezone.utc).timestamp())
out=[]
for name,sym,a,b,*flag in CASES:
    rows,_=fetch_weekly(sym,period1=ep(a),period2=ep(b))
    out.append({"name":name,"sym":sym,"ts0":rows[0][0],"close":[r[1] for r in rows],"high":[r[2] for r in rows],"replayOnly":bool(flag)})
    print(name,len(rows),dt.date.fromtimestamp(rows[0][0]),dt.date.fromtimestamp(rows[-1][0]))
json.dump(out,open("cache/cases.json","w"),ensure_ascii=False)
