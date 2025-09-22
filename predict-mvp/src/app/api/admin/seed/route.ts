import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// Dev-only seeding endpoint to create a rolling market and credit a test user
export async function POST(req: NextRequest) {
  const auth = req.headers.get('authorization') || '';
  if (process.env.NODE_ENV !== 'development' && auth !== `Bearer ${process.env.SEED_TOKEN}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const email = 'test@example.com';
  await supabaseAdmin.rpc('credit_balance', { p_email: email, p_amount: 100 });

  const now = new Date();
  const closes = new Date(now.getTime() + 10 * 60_000);
  const { data: market } = await supabaseAdmin
    .from('markets')
    .insert({ symbol: 'BTCUSDT', strike: 0, window_minutes: 10, fee_bps: 75, closes_at: closes.toISOString() })
    .select('*')
    .single();

  // set strike as current price via Binance client-side later; strike=0 means use first resolve snapshot for now

  return NextResponse.json({ ok: true, market });
}

