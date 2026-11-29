# 하이먼 차트

삼성전자·SK하이닉스 주봉을 하이먼 민스키(Rodrigue "Stages of a Bubble") 버블 템플릿에 맞춰 현재 단계, 예상 바닥, D-day를 보여주는 페이지입니다.

- 페이지: GitHub Pages (`https://huggue-creater.github.io/stock/`)
- 갱신: GitHub Actions가 평일 16:43 KST에 Yahoo Finance 주봉을 받아 `data.json`을 갱신하고 다시 배포합니다. 수동 실행은 Actions 탭의 "Run workflow".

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
