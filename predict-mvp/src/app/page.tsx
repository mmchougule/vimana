"use client";
import { useEffect, useMemo, useState } from "react";

type Market = {
  id: string;
  symbol: string;
  strike: number;
  window_minutes: number;
  fee_bps: number;
  closes_at: string;
};
type Quote = { id: string; market_id: string; side: "up" | "down"; price: number; max_size: number };
type Fill = { id: string; side: "up" | "down"; size: number; price: number; created_at: string };

export default function Home() {
  const [email, setEmail] = useState("");
  const [balance, setBalance] = useState<number>(0);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [fills, setFills] = useState<Fill[]>([]);
  const active = markets[0];
  const up = useMemo(() => quotes.find((q) => q.market_id === active?.id && q.side === "up"), [quotes, active]);
  const down = useMemo(() => quotes.find((q) => q.market_id === active?.id && q.side === "down"), [quotes, active]);
  const [size, setSize] = useState<number>(5);

  useEffect(() => {
    fetch("/api/markets").then((r) => r.json()).then((d) => {
      setMarkets(d.markets || []);
      setQuotes(d.quotes || []);
    });
    fetch("/api/activity").then((r) => r.json()).then((d) => setFills(d.fills || []));
  }, []);

  const refreshBalance = async () => {
    if (!email) return;
    const res = await fetch(`/api/user?email=${encodeURIComponent(email)}`);
    if (res.ok) {
      const d = await res.json();
      setBalance(d.balance || 0);
    }
  };

  const take = async (quote?: Quote) => {
    if (!quote || !email) return;
    const res = await fetch("/api/order/take", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, marketId: quote.market_id, quoteId: quote.id, size }),
    });
    const j = await res.json();
    if (res.ok) {
      alert(`Order filled. Fee: ${j.fee.toFixed(4)} USDC`);
      await refreshBalance();
      const m = await fetch("/api/markets").then((r) => r.json());
      setMarkets(m.markets || []);
      setQuotes(m.quotes || []);
    } else {
      alert(j.error || "Order failed");
    }
  };

  const devCredit = async () => {
    await fetch("/api/admin/seed", { method: "POST" });
    alert("Seeded test user and market");
  };

  return (
    <div className="min-h-screen p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Agentic Prediction Perps (MVP)</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="p-4 rounded border">
          <div className="font-semibold mb-2">Account</div>
          <input className="border rounded w-full px-2 py-1 mb-2" placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <div className="text-sm">Balance: {balance.toFixed(2)} USDC</div>
          <div className="flex gap-2 mt-2">
            <button className="px-3 py-1 border rounded" onClick={refreshBalance}>Refresh</button>
            <button className="px-3 py-1 border rounded" onClick={devCredit}>Dev seed</button>
          </div>
        </div>
        <div className="p-4 rounded border md:col-span-2">
          <div className="font-semibold mb-2">Active Market</div>
          {active ? (
            <div>
              <div className="text-sm">{active.symbol} closes at {new Date(active.closes_at).toLocaleTimeString()}</div>
              <div className="flex items-end gap-4 mt-3">
                <div className="flex-1 p-3 rounded border">
                  <div className="text-xs">Size (USDC)</div>
                  <input type="number" className="border rounded w-full px-2 py-1" value={size} onChange={(e) => setSize(Number(e.target.value))} />
                </div>
                <button className="bg-green-600 text-white px-4 py-3 rounded disabled:opacity-50" disabled={!up} onClick={() => take(up!)}>
                  Go Up {up ? `@ ${(up.price * 100).toFixed(1)}%` : "..."}
                </button>
                <button className="bg-red-600 text-white px-4 py-3 rounded disabled:opacity-50" disabled={!down} onClick={() => take(down!)}>
                  Go Down {down ? `@ ${(down.price * 100).toFixed(1)}%` : "..."}
                </button>
              </div>
            </div>
          ) : (
            <div>No active market</div>
          )}
        </div>
      </div>

      <div className="p-4 rounded border">
        <div className="font-semibold mb-2">Recent Activity</div>
        <div className="text-sm grid grid-cols-4 gap-2">
          <div className="font-medium">Time</div>
          <div className="font-medium">Side</div>
          <div className="font-medium">Size</div>
          <div className="font-medium">Price</div>
          {fills.map((f) => (
            <>
              <div>{new Date(f.created_at).toLocaleTimeString()}</div>
              <div className={f.side === "up" ? "text-green-700" : "text-red-700"}>{f.side}</div>
              <div>{f.size.toFixed(2)}</div>
              <div>{(f.price * 100).toFixed(1)}%</div>
            </>
          ))}
        </div>
      </div>
    </div>
  );
}
