// 하이먼 민스키(Rodrigue "Stages of a Bubble") 템플릿 + 피팅 엔진
// t: 0~1 정규화 시간, y: 0 = 사이클 시작가, 1 = 정점가 (가격 선형 매핑)
(function (root) {
  const KEY = [
    [0, 0], [0.10, 0.03], [0.21, 0.06], [0.31, 0.10], [0.37, 0.17], [0.40, 0.19],
    [0.44, 0.15], [0.49, 0.20], [0.53, 0.24], [0.56, 0.33], [0.59, 0.50], [0.605, 0.70],
    [0.62, 1], [0.656, 0.68], [0.693, 0.82], [0.728, 0.73], [0.78, 0.45], [0.82, 0.22],
    [0.86, 0.12], [0.90, 0.14], [0.95, 0.20], [1, 0.26]
  ];
  const T_PEAK = 0.62, T_BOTTOM = 0.86, Y_BOTTOM = 0.12, TREND_SLOPE = Y_BOTTOM / T_BOTTOM;
  const STAGES = [
    ['이륙', 0, 0.34], ['1차 현금화', 0.34, 0.42], ['1차 하락', 0.42, 0.47], ['열정', 0.47, 0.55],
    ['탐욕', 0.55, 0.585], ['환상', 0.585, 0.61], ['새 논리', 0.61, 0.635], ['2차 하락', 0.635, 0.675],
    ['현실 부정', 0.675, 0.715], ['공포', 0.715, 0.80], ['투매', 0.80, 0.835], ['좌절', 0.835, 0.885],
    ['정상화', 0.885, 1.0001]
  ].map(([name, t0, t1]) => ({ name, t0, t1 }));
  const TARGETS = { '투매': 0.80, '좌절': T_BOTTOM, '정상화': 1 };
  const WPM = 52.1775 / 12; // weeks per month

  // 단조 3차 보간(Fritsch-Carlson): 꼭짓점 사이에서 튀지 않음
  const xs = KEY.map(p => p[0]), ys = KEY.map(p => p[1]), N = KEY.length;
  const d = [], m = [];
  for (let i = 0; i < N - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[N - 1] = d[N - 2];
  for (let i = 1; i < N - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < N - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  function tplY(t) {
    t = Math.max(0, Math.min(1, t));
    let i = 0; while (i < N - 2 && t > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (t - xs[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
  }
  const stageAt = t => STAGES.findIndex(s => t >= s.t0 && t < s.t1);

  // 구간 길이 L(개월) 하나에 대한 맞춤: 정점 주를 t=0.62에 고정
  function evalWindow(c, ip, peakP, L) {
    const span = L * WPM, start = ip - T_PEAK * span, is = Math.round(start);
    if (is < 1) return null;
    const P0 = (c[is - 1] + c[is] + c[is + 1]) / 3, R = peakP - P0;
    let e = 0, w = 0;
    for (let i = is; i <= ip; i++) {
      const t = (i - start) / span, wt = 0.5 + t; // 정점에 가까울수록 가중
      e += wt * ((c[i] - P0) / R - tplY(t)) ** 2; w += wt;
    }
    return { L, span, start, is, P0, rmse: Math.sqrt(e / w) };
  }

  function analyze(stock, opts = {}) {
    const c = stock.close, n = c.length, ip = c.indexOf(Math.max(...c)), peakP = stock.peakHigh;
    // 종목별 설정: maxL(최대 분석 기간, 기본 60개월), lenPenalty(긴 기간 패널티, 기본 0.003)
    const maxL = Math.min(stock.maxL || 60, Math.floor((ip - 2) / (T_PEAK * WPM)));
    const fits = [];
    for (let L = 18; L <= maxL; L++) { const f = evalWindow(c, ip, peakP, L); if (f) fits.push(f); }
    // 긴 구간일수록 평탄부가 오차를 희석하므로 36개월 초과분에 약한 패널티
    const pen = stock.lenPenalty ?? 0.003, score = f => f.rmse * (1 + pen * Math.max(0, f.L - 36));
    const best = fits.reduce((a, b) => (score(b) < score(a) ? b : a));
    // anchor 'cycleLow': 고점 전 48개월 안의 최저점을 사이클 시작으로 보고 기간을 정함(비트코인처럼 템플릿과 모양이 다른 자산용)
    let auto = best;
    if (stock.anchor === 'cycleLow') {
      let im = Math.max(1, ip - Math.round(48 * WPM)); for (let i = im; i < ip; i++) if (c[i] < c[im]) im = i;
      auto = evalWindow(c, ip, peakP, Math.max(18, Math.round((ip - im) / WPM / T_PEAK))) || best;
    }
    const fit = (opts.L && evalWindow(c, ip, peakP, opts.L)) || auto;
    const { span, start, P0 } = fit, R = peakP - P0;
    const last = c[n - 1], yNow = (last - P0) / R, tTime = (n - 1 - start) / span;
    // 가격 기준 위치: 정점 이후 곡선에서 현재가와 같은 높이 중 시간 기준과 가장 가까운 점
    let tPrice = tTime, bestGap = Infinity;
    for (let t = T_PEAK; t <= T_BOTTOM; t += 0.0005) {
      const gap = Math.abs(tplY(t) - yNow) * 20 + Math.abs(t - tTime);
      if (gap < bestGap) { bestGap = gap; tPrice = t; }
    }
    if (yNow <= Y_BOTTOM) tPrice = Math.max(T_BOTTOM, Math.min(1, tTime));
    const toPrice = y => P0 + y * R;
    const wkTs = i => (stock.ts0 + i * 604800) * 1000;
    const tDate = t => new Date(wkTs(start + t * span));
    return {
      stock, fit, fits, best: auto, poorFit: fit.rmse > 0.2, n, ip, peakP, P0, R, last, yNow, tTime, tPrice,
      stage: stageAt(tPrice), stageTime: stageAt(Math.min(tTime, 1)),
      uncertain: Math.abs(tPrice - tTime) > 0.04,
      bottomP: toPrice(Y_BOTTOM), toBottom: toPrice(Y_BOTTOM) / last - 1,
      target: name => { const t = TARGETS[name]; return { t, price: toPrice(tplY(t)), date: tDate(t) }; },
      peakDate: new Date(wkTs(ip)), startDate: tDate(0), toPrice, tDate, wkTs
    };
  }

  const api = { KEY, STAGES, TARGETS, T_PEAK, T_BOTTOM, Y_BOTTOM, TREND_SLOPE, tplY, stageAt, analyze };
  if (typeof module !== 'undefined') module.exports = api; else root.Hyman = api;
})(this);
