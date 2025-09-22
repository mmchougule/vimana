import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get('email');
  if (!email) return NextResponse.json({ error: 'email required' }, { status: 400 });
  const { data } = await supabaseAdmin.from('users').select('balance_usdc').eq('email', email).limit(1);
  const bal = data?.[0]?.balance_usdc ?? 0;
  return NextResponse.json({ balance: Number(bal) });
}

