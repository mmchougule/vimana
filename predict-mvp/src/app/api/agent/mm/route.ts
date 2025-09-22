import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { fetchTickerPrice } from '@/lib/binance';
import { clamp } from '@/lib/math';

export async function POST(_req: NextRequest) {
  // For all open markets that close within next 15 minutes, post quotes
  const soonIso = new Date(Date.now() + 15 * 60_000).toISOString();
  const { data: markets, error } = await supabaseAdmin
    .from('markets')
    .select('*')
    .eq('status', 'open')
    .lte('closes_at', soonIso)
    .order('closes_at', { ascending: true })
    .limit(5);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  for (const m of markets ?? []) {
    const last = await fetchTickerPrice(m.symbol);
    const midProb = 0.5 + clamp((last - Number(m.strike)) / Math.max(1, Number(m.strike)) * 5, -0.2, 0.2);
    const up = clamp(midProb, 0.05, 0.95);
    const down = clamp(1 - midProb, 0.05, 0.95);

    // Replace existing quotes from mm-bot
    await supabaseAdmin.from('quotes').delete().eq('market_id', m.id).eq('created_by', 'mm-bot');
    await supabaseAdmin.from('quotes').insert([
      { market_id: m.id, side: 'up', price: up, max_size: 50, created_by: 'mm-bot' },
      { market_id: m.id, side: 'down', price: down, max_size: 50, created_by: 'mm-bot' },
    ]);
  }

  return NextResponse.json({ ok: true, markets: (markets ?? []).length });
}

