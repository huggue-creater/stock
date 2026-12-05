# 하이먼 차트

삼성전자·SK하이닉스·비트코인(원화) 주봉을 하이먼 민스키(Rodrigue "Stages of a Bubble") 버블 템플릿에 맞춰 현재 단계, 예상 바닥, D-day를 보여주는 페이지입니다.

- 페이지: GitHub Pages (`https://huggue-creater.github.io/stock/`)
- 갱신: GitHub Actions가 매일 16:43 KST(평일은 18:17, 21:37에 재시도)에 Yahoo Finance 주봉을 받아 `data.json`을 갱신하고 다시 배포합니다. 수동 실행은 Actions 탭의 "Run workflow".

## 파일

| 파일 | 역할 |
|---|---|
| `index.html` | 화면 |
| `hyman-core.js` | 템플릿과 피팅 엔진 (브라우저·Node 공용) |
| `update.py` | Yahoo 주봉 → `data.json` (표준 라이브러리만 사용) |
| `fetch_cases.py`, `backtest.js` | 과거 버블 13건 백테스트 → `backtest.json` |

백테스트 다시 돌리기: `python3 fetch_cases.py && node backtest.js`

## 검증 요약

바닥 가격 중앙 오차 ±22%, 바닥 날짜 중앙 오차 ±7.6개월(13건 중 9건이 이르게 예측). 가격은 참고할 만하지만 날짜는 신뢰하기 어렵습니다. 투자 조언이 아닙니다.

## 비트코인

비트코인은 템플릿과 모양이 잘 맞지 않습니다(맞춤 오차 약 0.35, 주식은 0.06~0.11). 자동 맞춤이 엉뚱한 기간을 고르지 않도록 고점 전 48개월 안의 최저점을 사이클 시작으로 고정합니다(`update.py`의 `anchor: cycleLow`). 화면에 '맞춤 낮음' 경고가 붙습니다.
