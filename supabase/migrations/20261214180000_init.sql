-- StockMate V1. 시세 원본은 Redis/외부 API에 두고, 여기에는 남겨야 하는 장부와 브리핑만 둔다.
-- V2 증권사 계좌는 accounts.kind = 'broker' 와 account_links 로 같은 보유 테이블을 쓴다.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE persona_kind AS ENUM ('stable', 'growth', 'swing');
CREATE TYPE market_code AS ENUM ('KR', 'US');
CREATE TYPE account_kind AS ENUM ('manual', 'broker');
CREATE TYPE briefing_kind AS ENUM ('market', 'portfolio', 'calendar', 'news', 'chat');
CREATE TYPE theme_role AS ENUM ('leader', 'beneficiary');
CREATE TYPE calendar_kind AS ENUM ('fomc', 'cpi', 'earnings', 'ex_dividend', 'other');
CREATE TYPE news_impact AS ENUM ('positive', 'negative', 'neutral', 'unclear');

CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text UNIQUE,
  display_name  text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE investment_profiles (
  user_id      uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  persona      persona_kind NOT NULL,
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE instruments (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  market          market_code NOT NULL,
  exchange        text NOT NULL,
  symbol          text NOT NULL,
  name            text NOT NULL,
  currency        text NOT NULL,
  sector          text,
  yahoo_symbol    text,
  kis_code        text,
  dart_corp_code  text,
  UNIQUE (market, symbol)
);

CREATE TABLE accounts (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind           account_kind NOT NULL,
  name           text NOT NULL,
  base_currency  text NOT NULL,
  status         text NOT NULL DEFAULT 'active',
  created_at     timestamptz NOT NULL DEFAULT now()
);

-- V1에서는 비어 있다. V2에서 증권사 계좌 식별자와 토큰 저장 위치만 채운다.
CREATE TABLE account_links (
  account_id      uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  provider        text NOT NULL,
  external_id     text,
  token_ref       text,
  linked_at       timestamptz
);

CREATE TABLE cash_balances (
  account_id  uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  currency    text NOT NULL,
  amount      numeric(20, 4) NOT NULL,
  PRIMARY KEY (account_id, currency)
);

CREATE TABLE positions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id    uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  instrument_id uuid NOT NULL REFERENCES instruments(id),
  quantity      numeric(20, 6) NOT NULL CHECK (quantity > 0),
  avg_price     numeric(20, 6) NOT NULL CHECK (avg_price >= 0),
  currency      text NOT NULL,
  UNIQUE (account_id, instrument_id)
);

CREATE TABLE orders (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id    uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  instrument_id uuid NOT NULL REFERENCES instruments(id),
  side          text NOT NULL CHECK (side IN ('buy', 'sell')),
  order_type    text NOT NULL CHECK (order_type IN ('market', 'limit')),
  quantity      numeric(20, 6) NOT NULL,
  limit_price   numeric(20, 6),
  fill_price    numeric(20, 6),
  status        text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE watchlists (
  id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name     text NOT NULL
);

CREATE TABLE watchlist_items (
  watchlist_id  uuid NOT NULL REFERENCES watchlists(id) ON DELETE CASCADE,
  instrument_id uuid NOT NULL REFERENCES instruments(id),
  position      int NOT NULL DEFAULT 0,
  PRIMARY KEY (watchlist_id, instrument_id)
);

CREATE TABLE themes (
  id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug    text UNIQUE NOT NULL,
  name    text NOT NULL,
  market  market_code NOT NULL,
  summary text NOT NULL
);

CREATE TABLE theme_members (
  theme_id      uuid NOT NULL REFERENCES themes(id) ON DELETE CASCADE,
  instrument_id uuid NOT NULL REFERENCES instruments(id),
  role          theme_role NOT NULL,
  rank          int NOT NULL,
  PRIMARY KEY (theme_id, instrument_id)
);

CREATE TABLE theme_triggers (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  theme_id   uuid NOT NULL REFERENCES themes(id) ON DELETE CASCADE,
  as_of      date NOT NULL,
  body       text NOT NULL,
  UNIQUE (theme_id, as_of)
);

CREATE TABLE market_briefs (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  region    market_code NOT NULL,
  as_of     date NOT NULL,
  payload   jsonb NOT NULL,
  UNIQUE (region, as_of)
);

CREATE TABLE disclosures (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instrument_id uuid REFERENCES instruments(id),
  rcept_no      text UNIQUE NOT NULL,
  title         text NOT NULL,
  summary       text NOT NULL,
  filed_at      timestamptz NOT NULL
);

CREATE TABLE calendar_events (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind          calendar_kind NOT NULL,
  title         text NOT NULL,
  starts_at     timestamptz NOT NULL,
  instrument_id uuid REFERENCES instruments(id),
  watch_note    text NOT NULL
);

CREATE TABLE ai_threads (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  persona    persona_kind NOT NULL,
  title      text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ai_messages (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id   uuid NOT NULL REFERENCES ai_threads(id) ON DELETE CASCADE,
  role        text NOT NULL CHECK (role IN ('user', 'assistant', 'tool')),
  persona     persona_kind NOT NULL,
  content     text NOT NULL,
  tool_calls  jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE briefing_logs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        briefing_kind NOT NULL,
  persona     persona_kind NOT NULL,
  input_hash  text NOT NULL,
  output      text NOT NULL,
  model       text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX briefing_logs_user_kind_idx ON briefing_logs (user_id, kind, created_at DESC);

CREATE TABLE news_checks (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  persona     persona_kind NOT NULL,
  source_url  text,
  raw_text    text NOT NULL,
  impact      news_impact NOT NULL,
  rationale   text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE investment_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE account_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE cash_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE briefing_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE news_checks ENABLE ROW LEVEL SECURITY;
