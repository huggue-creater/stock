"""하이먼 차트 데이터 갱신: Yahoo Finance 주봉을 받아 data.json을 다시 만든다.
사용: python3 update.py [출력경로]   (기본 data.json)
"""
import json, sys, time, urllib.request, datetime as dt

STOCKS = [
    {"id": "ss", "name": "삼전", "full": "삼성전자", "code": "005930", "yahoo": "005930.KS"},
    {"id": "hx", "name": "하닉", "full": "SK하이닉스", "code": "000660", "yahoo": "000660.KS"},
    # 비트코인은 템플릿과 모양이 달라 고점 전 사이클 최저점을 시작점으로 고정한다(hyman-core.js anchor 참고)
    {"id": "btc", "name": "비트코인", "full": "비트코인(원화)", "code": "BTC-KRW", "yahoo": "BTC-KRW", "anchor": "cycleLow"},
]
WEEK = 604800


def fetch_weekly(symbol, rng="10y", period1=None, period2=None):
    q = f"period1={period1}&period2={period2}" if period1 else f"range={rng}"
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?{q}&interval=1wk"
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            r = json.load(urllib.request.urlopen(req, timeout=30))["chart"]["result"][0]
            break
        except Exception:
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)
    ts, q = r["timestamp"], r["indicators"]["quote"][0]
    rows = []
    for i, t in enumerate(ts):
        c, h, l = q["close"][i], q["high"][i], q["low"][i]
        if c is None:
            continue
        rows.append([t, c, h if h is not None else c, l if l is not None else c])
    # 마지막 행이 실시간 시세(같은 주 중복)면 제거
    if len(rows) > 1 and rows[-1][0] - rows[-2][0] < WEEK:
        rows[-2][1:] = [rows[-1][1], max(rows[-2][2], rows[-1][2]), min(rows[-2][3], rows[-1][3])]
        rows.pop()
    # 휴장 등으로 빠진 주는 직전 값으로 채워 균일한 주 간격 유지
    out = [rows[0]]
    for row in rows[1:]:
        while row[0] - out[-1][0] >= 1.5 * WEEK:
            out.append([out[-1][0] + WEEK, out[-1][1], out[-1][1], out[-1][1]])
        out.append(row)
    return out, r["meta"]


def build(path="data.json"):
    stocks, asof = [], None
    for s in STOCKS:
        rows, meta = fetch_weekly(s["yahoo"])
        close = [round(r[1], 2) for r in rows]
        ip = close.index(max(close))
        peak_high = max(r[2] for r in rows[max(0, ip - 1): ip + 2])
        recent_low = min(r[3] for r in rows[-6:])
        t = dt.datetime.fromtimestamp(meta.get("regularMarketTime", rows[-1][0]), dt.timezone(dt.timedelta(hours=9)))
        stocks.append({**{k: s[k] for k in ("id", "name", "full", "code")},
                       **({"anchor": s["anchor"]} if "anchor" in s else {}),
                       "asOf": t.date().isoformat(),
                       "ts0": rows[0][0], "close": close,
                       "peakHigh": peak_high, "recentLow": recent_low})
        asof = max(asof or "", t.date().isoformat())
    json.dump({"asOf": asof, "stocks": stocks}, open(path, "w", encoding="utf-8"),
              ensure_ascii=False, separators=(",", ":"))
    for s in stocks:
        print(s["name"], s["asOf"], len(s["close"]), "last", s["close"][-1], "peakHigh", s["peakHigh"], "recentLow", s["recentLow"])
    print("asOf", asof, "->", path)


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else "data.json")
