import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest) {
  const { data: markets, error } = await supabaseAdmin
    .from('markets')
    .select('*')
    .eq('status', 'open')
    .order('closes_at', { ascending: true })
    .limit(10);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const marketIds = (markets ?? []).map((m) => m.id);
  const { data: quotes } = await supabaseAdmin
    .from('quotes')
    .select('*')
    .in('market_id', marketIds);

  return NextResponse.json({ markets: markets ?? [], quotes: quotes ?? [] });
}

