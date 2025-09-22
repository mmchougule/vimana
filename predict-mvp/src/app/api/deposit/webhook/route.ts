import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function POST(req: NextRequest) {
  const sig = req.headers.get('x-cc-webhook-signature') || '';
  const secret = process.env.COINBASE_COMMERCE_WEBHOOK_SECRET || '';
  const raw = await req.text();
  const hmac = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  if (!secret || sig !== hmac) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const event = JSON.parse(raw);
  if (event.type === 'charge:confirmed') {
    const amount = Number(event.data.pricing?.local?.amount || 0);
    const email = event.data.metadata?.email;
    if (email && amount > 0) {
      await supabaseAdmin.rpc('credit_balance', { p_email: email, p_amount: amount });
    }
  }
  return NextResponse.json({ ok: true });
}

