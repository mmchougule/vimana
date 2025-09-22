import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { fetchTickerPrice } from '@/lib/binance';

// Creates a new market every 5 minutes for BTCUSDT with 10-minute windows
export async function POST(_req: NextRequest) {
  const now = new Date();
  const minute = now.getUTCMinutes();
  const slot = Math.floor(minute / 5) * 5; // 0,5,10,...
  now.setUTCMinutes(slot, 0, 0);
  const opensAt = now;
  const closesAt = new Date(opensAt.getTime() + 10 * 60_000);

  const strike = await fetchTickerPrice('BTCUSDT');

  // Deduplicate by closes_at
  const exists = await supabaseAdmin
    .from('markets')
    .select('id')
    .eq('symbol', 'BTCUSDT')
    .eq('closes_at', closesAt.toISOString())
    .maybeSingle();

  if (exists.data?.id) {
    return NextResponse.json({ ok: true, created: false });
  }

  const { error } = await supabaseAdmin.from('markets').insert({
    symbol: 'BTCUSDT',
    strike,
    window_minutes: 10,
    fee_bps: 75,
    opens_at: opensAt.toISOString(),
    closes_at: closesAt.toISOString(),
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true, created: true });
}

