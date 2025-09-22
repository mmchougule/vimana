export type UUID = string;

export interface UserRow {
  id: UUID;
  email: string | null;
  balance_usdc: number;
  created_at: string;
}

export interface MarketRow {
  id: UUID;
  symbol: string;
  strike: number;
  window_minutes: number;
  fee_bps: number;
  status: 'open' | 'settling' | 'resolved';
  opens_at: string;
  closes_at: string;
}

export interface QuoteRow {
  id: UUID;
  market_id: UUID;
  side: 'up' | 'down';
  price: number;
  max_size: number;
  created_by: string;
  created_at: string;
}

export interface FillRow {
  id: UUID;
  user_id: UUID;
  market_id: UUID;
  side: 'up' | 'down';
  price: number;
  size: number;
  fee_usdc: number;
  created_at: string;
}

export interface SettlementRow {
  market_id: UUID;
  resolve_price: number;
  resolved_at: string;
  winner_side: 'up' | 'down';
}

