import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { computeFee } from '@/lib/math';

const BodySchema = z.object({
  email: z.string().email(),
  marketId: z.string().uuid(),
  quoteId: z.string().uuid(),
  size: z.number().positive().max(1000000),
});

export async function POST(req: NextRequest) {
  const json = await req.json();
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  const { email, marketId, quoteId, size } = parsed.data;

  // Fetch user by email
  const { data: users } = await supabaseAdmin.from('users').select('*').eq('email', email).limit(1);
  const user = users?.[0];
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  // Fetch market
  const { data: marketRows } = await supabaseAdmin.from('markets').select('*').eq('id', marketId).limit(1);
  const market = marketRows?.[0];
  if (!market || market.status !== 'open') return NextResponse.json({ error: 'Market not open' }, { status: 400 });

  // Fetch quote
  const { data: quoteRows } = await supabaseAdmin.from('quotes').select('*').eq('id', quoteId).limit(1);
  const quote = quoteRows?.[0];
  if (!quote || quote.market_id !== marketId) return NextResponse.json({ error: 'Quote not found' }, { status: 404 });
  if (Number(quote.max_size) < size) return NextResponse.json({ error: 'Insufficient quote size' }, { status: 400 });

  // Compute fee and total cost (stake is size)
  const fee = computeFee(size, Number(quote.price), Number(market.fee_bps));
  const totalDebit = size + fee;
  if (Number(user.balance_usdc) < totalDebit) return NextResponse.json({ error: 'Insufficient balance' }, { status: 400 });

  // Perform updates: decrement user balance, record fill, decrement quote
  const { error: updErr } = await supabaseAdmin.rpc('take_quote_and_fill', {
    p_user_id: user.id,
    p_market_id: marketId,
    p_quote_id: quoteId,
    p_side: quote.side,
    p_price: Number(quote.price),
    p_size: size,
    p_fee: fee,
  });
  if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

  return NextResponse.json({ ok: true, fee });
}

