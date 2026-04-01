import type { Transaction, AppSettings, Settlement } from "./types";

/**
 * Get current month's transactions.
 */
export function getCurrentMonthTransactions(transactions: Transaction[]): Transaction[] {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  return transactions.filter((t) => {
    const d = new Date(t.date);
    return d.getFullYear() === year && d.getMonth() === month;
  });
}

/**
 * Calculate total spending for the current month (all transactions by the user).
 */
export function calculateMonthlyTotal(transactions: Transaction[]): number {
  return transactions.reduce((sum, t) => sum + t.amount, 0);
}

/**
 * Calculate unsettled amount: sum of personal expenses that are not yet settled.
 */
export function calculateUnsettledAmount(transactions: Transaction[]): number {
  return transactions
    .filter((t) => t.expenseType === "personal" && !t.isSettled)
    .reduce((sum, t) => sum + t.amount, 0);
}

/**
 * Calculate alcohol spending for the current month.
 */
export function calculateAlcoholSpending(transactions: Transaction[]): number {
  return transactions
    .filter((t) => t.categoryId === "alcohol")
    .reduce((sum, t) => sum + t.amount, 0);
}

/**
 * Get unsettled personal transactions.
 */
export function getUnsettledPersonalTransactions(transactions: Transaction[]): Transaction[] {
  return transactions.filter((t) => t.expenseType === "personal" && !t.isSettled);
}

/**
 * Create a settlement record for personal transactions.
 */
export function createSettlement(
  transactions: Transaction[]
): Settlement {
  const unsettled = transactions.filter(
    (t) => t.expenseType === "personal" && !t.isSettled
  );
  const totalAmount = unsettled.reduce((sum, t) => sum + t.amount, 0);
  const now = new Date();

  return {
    id: `settlement_${Date.now()}`,
    periodMonth: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
    totalAmount,
    transactionIds: unsettled.map((t) => t.id),
    settledAt: now.toISOString(),
  };
}

/**
 * Get the next settlement date based on closing day.
 */
export function getNextSettlementDate(closingDay: number): Date {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  let settlementDate: Date;

  if (closingDay === 0) {
    settlementDate = new Date(year, month + 1, 0);
  } else {
    settlementDate = new Date(year, month, closingDay);
    if (settlementDate <= now) {
      settlementDate = new Date(year, month + 1, closingDay);
    }
  }

  return settlementDate;
}

/**
 * Format currency in Japanese Yen.
 */
export function formatCurrency(amount: number): string {
  return `¥${amount.toLocaleString("ja-JP")}`;
}

/**
 * Format date in Japanese style.
 */
export function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function formatDateFull(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}
