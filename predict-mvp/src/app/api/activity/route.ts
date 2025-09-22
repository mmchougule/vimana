import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest) {
  const { data: fills } = await supabaseAdmin
    .from('fills')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20);
  return new Response(JSON.stringify({ fills: fills ?? [] }), {
    headers: { 'content-type': 'application/json' },
  });
}

