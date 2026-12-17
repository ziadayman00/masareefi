import type { AppState, Transaction } from './types';
import { isoOf } from './format';
import { periodDays } from './periodStats';
import { shiftMonth, thisPeriod } from './period';
import { txsOfPeriod } from './selectors';

export interface PeriodComparison {
  current: number;
  previous: number;
  change: number;
  changePercent: number | null;
  comparedDays: number | null;
  previousPeriod: string;
}

function startOf(period: string, monthStart: number): Date {
  const [year, month] = period.split('-').map(Number);
  return new Date(year, month - 1, monthStart > 1 ? monthStart : 1);
}

function endOf(period: string, monthStart: number): Date {
  const end = startOf(shiftMonth(period, 1), monthStart);
  end.setDate(end.getDate() - 1);
  return end;
}

function dailySpend(transactions: Transaction[]): number {
  return transactions.reduce((sum, tx) =>
    tx.type === 'expense' && tx.categoryId !== 'c-tahweesh' ? sum + tx.amount : sum, 0);
}

/** Compare complete periods, or equal elapsed day counts for the current period. */
export function comparePeriodSpend(
  state: AppState,
  period: string,
  now: Date = new Date(),
): PeriodComparison | null {
  const monthStart = state.settings.monthStart;
  const currentPeriod = thisPeriod(monthStart, now);
  if (period > currentPeriod) return null;

  const previousPeriod = shiftMonth(period, -1);
  let currentTransactions = txsOfPeriod(state, period);
  let previousTransactions = txsOfPeriod(state, previousPeriod);
  let comparedDays: number | null = null;

  if (period === currentPeriod) {
    comparedDays = periodDays(period, monthStart, now).elapsed;
    const currentCutoff = isoOf(now);
    currentTransactions = currentTransactions.filter((tx) => tx.date <= currentCutoff);

    const previousStart = startOf(previousPeriod, monthStart);
    const previousCutoff = new Date(previousStart);
    previousCutoff.setDate(previousCutoff.getDate() + Math.max(0, comparedDays - 1));
    const previousEnd = endOf(previousPeriod, monthStart);
    if (previousCutoff > previousEnd) previousCutoff.setTime(previousEnd.getTime());
    const from = isoOf(previousStart);
    const through = isoOf(previousCutoff);
    previousTransactions = previousTransactions.filter((tx) => tx.date >= from && tx.date <= through);
  }

  const current = dailySpend(currentTransactions);
  const previous = dailySpend(previousTransactions);
  const change = current - previous;
  return {
    current,
    previous,
    change,
    changePercent: previous > 0 ? Math.round((change / previous) * 100) : null,
    comparedDays,
    previousPeriod,
  };
}
