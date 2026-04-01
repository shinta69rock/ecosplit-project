import { describe, it, expect } from "vitest";
import {
  getCurrentMonthTransactions,
  calculateMonthlyTotal,
  calculateUnsettledAmount,
  calculateAlcoholSpending,
  getUnsettledPersonalTransactions,
  createSettlement,
  getNextSettlementDate,
  formatCurrency,
  formatDate,
  formatDateFull,
} from "../settlement-engine";
import type { Transaction } from "../types";

function makeTx(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    amount: 1000,
    storeName: "テスト店",
    itemName: "テスト商品",
    categoryId: "food",
    expenseType: "household",
    isSettled: false,
    date: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

describe("getCurrentMonthTransactions", () => {
  it("should filter transactions for the current month", () => {
    const now = new Date();
    const thisMonth = makeTx({ date: now.toISOString() });
    const lastMonth = makeTx({
      date: new Date(now.getFullYear(), now.getMonth() - 1, 15).toISOString(),
    });
    const result = getCurrentMonthTransactions([thisMonth, lastMonth]);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(thisMonth.id);
  });
});

describe("calculateMonthlyTotal", () => {
  it("should sum all transaction amounts", () => {
    const txs = [makeTx({ amount: 500 }), makeTx({ amount: 1500 })];
    expect(calculateMonthlyTotal(txs)).toBe(2000);
  });

  it("should return 0 for empty array", () => {
    expect(calculateMonthlyTotal([])).toBe(0);
  });
});

describe("calculateUnsettledAmount", () => {
  it("should sum only personal unsettled transactions", () => {
    const txs = [
      makeTx({ amount: 1000, expenseType: "personal", isSettled: false }),
      makeTx({ amount: 2000, expenseType: "personal", isSettled: true }),
      makeTx({ amount: 3000, expenseType: "household", isSettled: false }),
    ];
    expect(calculateUnsettledAmount(txs)).toBe(1000);
  });

  it("should return 0 when all personal are settled", () => {
    const txs = [
      makeTx({ amount: 1000, expenseType: "personal", isSettled: true }),
      makeTx({ amount: 2000, expenseType: "household", isSettled: false }),
    ];
    expect(calculateUnsettledAmount(txs)).toBe(0);
  });
});

describe("calculateAlcoholSpending", () => {
  it("should sum only alcohol category transactions", () => {
    const txs = [
      makeTx({ amount: 500, categoryId: "alcohol" }),
      makeTx({ amount: 1000, categoryId: "food" }),
      makeTx({ amount: 800, categoryId: "alcohol" }),
    ];
    expect(calculateAlcoholSpending(txs)).toBe(1300);
  });
});

describe("getUnsettledPersonalTransactions", () => {
  it("should return only personal unsettled transactions", () => {
    const txs = [
      makeTx({ expenseType: "personal", isSettled: false }),
      makeTx({ expenseType: "personal", isSettled: true }),
      makeTx({ expenseType: "household", isSettled: false }),
    ];
    const result = getUnsettledPersonalTransactions(txs);
    expect(result).toHaveLength(1);
    expect(result[0].expenseType).toBe("personal");
    expect(result[0].isSettled).toBe(false);
  });
});

describe("createSettlement", () => {
  it("should create settlement from unsettled personal transactions", () => {
    const txs = [
      makeTx({ id: "tx1", amount: 1000, expenseType: "personal", isSettled: false }),
      makeTx({ id: "tx2", amount: 2000, expenseType: "personal", isSettled: false }),
      makeTx({ id: "tx3", amount: 3000, expenseType: "household", isSettled: false }),
      makeTx({ id: "tx4", amount: 500, expenseType: "personal", isSettled: true }),
    ];
    const settlement = createSettlement(txs);
    expect(settlement.totalAmount).toBe(3000);
    expect(settlement.transactionIds).toEqual(["tx1", "tx2"]);
    expect(settlement.id).toMatch(/^settlement_/);
  });
});

describe("getNextSettlementDate", () => {
  it("should return last day of month for closingDay 0", () => {
    const result = getNextSettlementDate(0);
    const nextMonth = new Date(
      result.getFullYear(),
      result.getMonth() + 1,
      0
    );
    expect(result.getDate()).toBe(nextMonth.getDate());
  });

  it("should return the correct day for a specific closing day", () => {
    const result = getNextSettlementDate(15);
    expect(result.getDate()).toBe(15);
  });
});

describe("formatCurrency", () => {
  it("should format as Japanese Yen", () => {
    const result = formatCurrency(1000);
    expect(result).toContain("1,000");
    expect(result).toContain("¥");
  });

  it("should format zero", () => {
    const result = formatCurrency(0);
    expect(result).toContain("¥");
    expect(result).toContain("0");
  });
});

describe("formatDate", () => {
  it("should format date as M/D", () => {
    const result = formatDate("2026-03-15T12:00:00.000Z");
    expect(result).toBe("3/15");
  });
});

describe("formatDateFull", () => {
  it("should format date as YYYY/M/D", () => {
    const result = formatDateFull("2026-03-15T12:00:00.000Z");
    expect(result).toBe("2026/3/15");
  });
});
