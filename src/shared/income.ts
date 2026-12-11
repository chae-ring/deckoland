// Coins arrive slowly and steadily: one every minute spent at home. Skill-tree upgrades will raise the rate later.
export const INCOME_MINUTE_MS = 60_000;
export const BASE_INCOME = 1;

export const incomeRate = (): number => BASE_INCOME;

export interface IncomeWallet {
  coins: number;
}

/** Returns the last settled minute boundary, leaving any partial minute intact. */
export function settleIncome(wallet: IncomeWallet, since: number, now: number): number {
  if (!since) return 0;
  const minutes = Math.max(0, Math.floor((now - since) / INCOME_MINUTE_MS));
  wallet.coins += minutes * incomeRate();
  return since + minutes * INCOME_MINUTE_MS;
}
