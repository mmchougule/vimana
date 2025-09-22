-- Core tables
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  created_at timestamptz default now(),
  balance_usdc numeric(18,6) not null default 0
);

create table if not exists markets (
  id uuid primary key default gen_random_uuid(),
  symbol text not null,
  strike numeric(18,6) not null,
  window_minutes int not null,
  fee_bps int not null default 75,
  status text not null default 'open', -- open|settling|resolved
  opens_at timestamptz not null default now(),
  closes_at timestamptz not null
);

create table if not exists quotes (
  id uuid primary key default gen_random_uuid(),
  market_id uuid references markets(id) on delete cascade,
  side text not null, -- up|down
  price decimal(6,4) not null, -- implied prob (0-1)
  max_size numeric(18,6) not null,
  created_by text not null, -- 'mm-bot' or 'momentum-bot'
  created_at timestamptz default now()
);

create table if not exists fills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  market_id uuid references markets(id) on delete cascade,
  side text not null,
  price decimal(6,4) not null,
  size numeric(18,6) not null,
  fee_usdc numeric(18,6) not null,
  created_at timestamptz default now()
);

create table if not exists settlements (
  market_id uuid primary key references markets(id) on delete cascade,
  resolve_price numeric(18,6) not null,
  resolved_at timestamptz not null default now(),
  winner_side text not null -- up|down
);

-- Credit function
create or replace function credit_balance(p_email text, p_amount numeric)
returns void language plpgsql as $$
begin
  insert into users(email, balance_usdc) values (p_email, p_amount)
  on conflict (email) do update set balance_usdc = users.balance_usdc + p_amount;
end; $$;

-- Atomic take: debit user balance, insert fill, reduce quote size
create or replace function take_quote_and_fill(
  p_user_id uuid,
  p_market_id uuid,
  p_quote_id uuid,
  p_side text,
  p_price numeric,
  p_size numeric,
  p_fee numeric
)
returns void language plpgsql as $$
begin
  -- Ensure quote has capacity
  update quotes set max_size = max_size - p_size
  where id = p_quote_id and market_id = p_market_id and max_size >= p_size;

  if not found then
    raise exception 'insufficient quote size';
  end if;

  -- Debit user
  update users set balance_usdc = balance_usdc - (p_size + p_fee)
  where id = p_user_id and balance_usdc >= (p_size + p_fee);

  if not found then
    -- rollback quote decrement
    update quotes set max_size = max_size + p_size where id = p_quote_id;
    raise exception 'insufficient balance';
  end if;

  -- Record fill
  insert into fills(user_id, market_id, side, price, size, fee_usdc)
  values (p_user_id, p_market_id, p_side, p_price, p_size, p_fee);
end; $$;

-- Credit by user id helper
create or replace function credit_user_by_id(p_user_id uuid, p_amount numeric)
returns void language plpgsql as $$
begin
  update users set balance_usdc = balance_usdc + p_amount where id = p_user_id;
end; $$;

