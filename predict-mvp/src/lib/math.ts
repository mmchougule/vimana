export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

// Convert fee basis points to decimal
export function bpsToDecimal(bps: number): number {
  return bps / 10000;
}

// Given probability price (0-1), size in USDC, compute winner payout in USDC.
// Payout includes returning stake plus profit such that expected value is fair pre-fee.
export function computePayoutForWin(sizeUsdc: number, probPrice: number): number {
  if (probPrice <= 0 || probPrice >= 1) return 0;
  return sizeUsdc / probPrice; // includes stake
}

export function computeFee(sizeUsdc: number, probPrice: number, feeBps: number): number {
  const feeRate = bpsToDecimal(feeBps);
  return sizeUsdc * probPrice * feeRate;
}

