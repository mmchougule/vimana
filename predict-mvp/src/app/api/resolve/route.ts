import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { fetchTickerPrice } from '@/lib/binance';

export async function POST(_req: NextRequest) {
  const nowIso = new Date().toISOString();
  const { data: markets, error } = await supabaseAdmin
    .from('markets')
    .select('*')
    .lte('closes_at', nowIso)
    .eq('status', 'open');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  for (const m of markets ?? []) {
    const last = await fetchTickerPrice(m.symbol);
    const winner = Number(last) >= Number(m.strike) ? 'up' : 'down';

    // Credit winners: sum fills by user where side=winner
    const { data: fills } = await supabaseAdmin
      .from('fills')
      .select('*')
      .eq('market_id', m.id)
      .eq('side', winner);

    const updates: Record<string, number> = {};
    for (const f of fills ?? []) {
      const payout = Number(f.size) / Number(f.price); // includes stake
      updates[f.user_id] = (updates[f.user_id] || 0) + payout;
    }

    for (const [userId, amount] of Object.entries(updates)) {
      await supabaseAdmin.rpc('credit_user_by_id', { p_user_id: userId, p_amount: amount });
    }

    await supabaseAdmin.from('settlements').upsert({
      market_id: m.id,
      resolve_price: last,
      winner_side: winner,
    });
    await supabaseAdmin.from('markets').update({ status: 'resolved' }).eq('id', m.id);
  }

  return NextResponse.json({ resolved: (markets ?? []).length });
}

