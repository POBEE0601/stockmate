-- StockMate 장부 테이블을 폐기하고, 종목 전망 조회 이력만 남긴다.

DROP TABLE IF EXISTS
  news_checks,
  briefing_logs,
  ai_messages,
  ai_threads,
  calendar_events,
  disclosures,
  market_briefs,
  theme_triggers,
  theme_members,
  themes,
  watchlist_items,
  watchlists,
  orders,
  positions,
  cash_balances,
  account_links,
  accounts,
  investment_profiles,
  users
CASCADE;

DROP TABLE IF EXISTS instruments CASCADE;

DROP TYPE IF EXISTS news_impact CASCADE;
DROP TYPE IF EXISTS briefing_kind CASCADE;
DROP TYPE IF EXISTS calendar_kind CASCADE;
DROP TYPE IF EXISTS theme_role CASCADE;
DROP TYPE IF EXISTS account_kind CASCADE;
DROP TYPE IF EXISTS market_code CASCADE;
DROP TYPE IF EXISTS persona_kind CASCADE;

CREATE TABLE analyses (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query       text NOT NULL,
  symbol      text NOT NULL,
  name        text NOT NULL,
  as_of       date,
  price       numeric,
  currency    text,
  coverage    numeric,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX analyses_created_idx ON analyses (created_at DESC);

ALTER TABLE analyses ENABLE ROW LEVEL SECURITY;
