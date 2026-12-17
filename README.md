# 종목 전망

종목 하나를 입력하면 Yahoo Finance 시세·재무·거시 지표를 모아, 같은 사실을 보수·중립·공격 모드로 보여 줍니다. 없는 데이터는 점수로 채우지 않습니다. 재무가 없거나 근거 비중이 60% 미만이면 보수 모드를 포함한 해당 모드는 방향을 말하지 않습니다.

가격 경로는 과거 일간 수익률을 다시 뽑은 분포입니다. 종합 점수를 경로에 더하지 않습니다.

실행: `npm install && npm run dev` → http://localhost:3000

조회 이력은 기존 StockMate Supabase 프로젝트의 `analyses` 테이블에 남깁니다. `.env.example`의 값을 `.env.local`에 넣으세요. 키가 없으면 분석은 되고 이력만 빠집니다.

배포 주소: https://stockmate-two-mu.vercel.app
저장소: https://github.com/POBEE0601/stockmate
