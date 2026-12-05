// 과거 버블 백테스트: 고점 이후 처음 -30% 하락한 주(고점 확인 시점)에 엔진을 돌려 예측 바닥과 실제 바닥 비교
// 고점 이후에는 맞춤이 바뀌지 않으므로(정점 이전 데이터만 사용) 버블당 한 번 평가
const H = require('./hyman-core.js'), fs = require('fs');
const cases = JSON.parse(fs.readFileSync('cache/cases.json'));
const WK = 604800, MO = 30.44 * 86400 / WK, DD = 0.30;
const iso = s => new Date(s * 1000).toISOString().slice(0, 10);
const out = [];
for (const k of cases) {
  const c = k.close, ip = c.indexOf(Math.max(...c));
  const horizon = Math.min(c.length - 1, ip + Math.round(36 * MO));
  let ib = ip; for (let i = ip; i <= horizon; i++) if (c[i] < c[ib]) ib = i;   // 고점 후 36개월 내 최저 종가
  let ia = -1; for (let i = ip; i <= ib; i++) if (c[i] <= c[ip] * (1 - DD)) { ia = i; break; }
  const base = { name: k.name, sym: k.sym, replayOnly: !!k.replayOnly, peak: iso(k.ts0 + ip * WK), bottom: iso(k.ts0 + ib * WK), peakToBottom: c[ib] / c[ip] - 1,
    ts0: k.ts0 };
  if (ia < 0) { out.push({ ...base, skip: true }); continue; }
  const sub = c.slice(0, ia + 1), peakHigh = Math.max(...k.high.slice(Math.max(0, ip - 1), ip + 2));
  const a = H.analyze({ ts0: k.ts0, close: sub, peakHigh });
  const predDate = a.target('좌절').date.getTime() / 1000, actDate = k.ts0 + ib * WK;
  out.push({ ...base, asOf: iso(k.ts0 + ia * WK), L: a.fit.L, rmse: a.fit.rmse, stage: H.STAGES[a.stage].name,
    is: a.fit.is, start: a.fit.start, span: a.fit.span, P0: a.P0, peakHigh, ia, ib,
    price: c[ia], predBottom: a.bottomP, actBottom: c[ib], priceErr: a.bottomP / c[ib] - 1,
    predDrop: a.bottomP / c[ia] - 1, actDrop: c[ib] / c[ia] - 1, naiveErr: c[ip] * 0.35 / c[ib] - 1,
    predDate: iso(predDate), actDate: iso(actDate), dateErrMo: (predDate - actDate) / (30.44 * 86400),
    yAct: (c[ib] - a.P0) / (peakHigh - a.P0), tAct: (ib - a.fit.start) / a.fit.span });
}
const ok = out.filter(o => !o.skip && !o.replayOnly);
const med = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const summary = { n: ok.length, medAbsPriceErr: med(ok.map(r => Math.abs(r.priceErr))), medAbsNaiveErr: med(ok.map(r => Math.abs(r.naiveErr))),
  medAbsDateErrMo: med(ok.map(r => Math.abs(r.dateErrMo))), medDateErrMo: med(ok.map(r => r.dateErrMo)),
  within25: ok.filter(r => Math.abs(r.priceErr) <= 0.25).length, within4mo: ok.filter(r => Math.abs(r.dateErrMo) <= 4).length,
  tooHigh: ok.filter(r => r.priceErr > 0).length, early: ok.filter(r => r.dateErrMo < 0).length,
  medYAct: med(ok.map(r => r.yAct)), medTAct: med(ok.map(r => r.tAct)), yBottom: H.Y_BOTTOM, tBottom: H.T_BOTTOM };
fs.writeFileSync('backtest.json', JSON.stringify({ summary, cases: out.filter(o => !o.replayOnly) }));
// 재현 화면용: 각 케이스의 주봉 종가 전체와 평가 시점(ia)·실제 바닥(ib)
const sig = v => +v.toPrecision(5);
fs.writeFileSync('replay.json', JSON.stringify(out.filter(o => !o.skip).map(o => {
  const k = cases.find(x => x.name === o.name);
  return { name: o.name, sym: o.sym, ts0: k.ts0, close: k.close.map(sig), peakHigh: o.peakHigh, ia: o.ia, ib: o.ib, krw: /KS$|KRW$/.test(o.sym) };
})));
const p = v => ((v * 100).toFixed(0) + '%').padStart(5);
for (const o of out) console.log(o.skip ? `${o.name} skip` : `${o.name.padEnd(9)} 고점${o.peak} 확인${o.asOf} L${String(o.L).padStart(2)} ${o.stage.padEnd(4)} 예측${p(o.predDrop)} 실제${p(o.actDrop)} 바닥가오차${p(o.priceErr)} 단순${p(o.naiveErr)} 날짜${o.dateErrMo.toFixed(1).padStart(6)}개월 y실제${o.yAct.toFixed(2)} t실제${o.tAct.toFixed(2)}`);
console.log(JSON.stringify(summary));
