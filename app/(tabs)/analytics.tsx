import { FlatList, Text, View, Pressable } from "react-native";
import { useMemo, useState } from "react";
import { ScreenContainer } from "@/components/screen-container";
import { useApp } from "@/lib/app-context";
import { useColors } from "@/hooks/use-colors";
import { formatCurrency, getCurrentMonthTransactions } from "@/lib/settlement-engine";
import { getCategoryById } from "@/lib/category-classifier";

type ViewMode = "category" | "monthly";

interface CategorySummary {
  id: string;
  name: string;
  icon: string;
  total: number;
  count: number;
  percentage: number;
}

interface MonthlySummary {
  month: string;
  label: string;
  total: number;
  householdTotal: number;
  personalTotal: number;
}

export default function AnalyticsScreen() {
  const { state } = useApp();
  const colors = useColors();
  const [viewMode, setViewMode] = useState<ViewMode>("category");

  const currentMonthTransactions = useMemo(
    () => getCurrentMonthTransactions(state.transactions),
    [state.transactions]
  );

  // Category summary
  const categorySummary = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    for (const tx of currentMonthTransactions) {
      const existing = map.get(tx.categoryId) ?? { total: 0, count: 0 };
      map.set(tx.categoryId, {
        total: existing.total + tx.amount,
        count: existing.count + 1,
      });
    }

    const grandTotal = currentMonthTransactions.reduce(
      (sum, tx) => sum + tx.amount,
      0
    );

    const summaries: CategorySummary[] = [];
    for (const [catId, data] of map) {
      const cat = getCategoryById(catId, state.categories);
      summaries.push({
        id: catId,
        name: cat?.name ?? "その他",
        icon: cat?.icon ?? "📦",
        total: data.total,
        count: data.count,
        percentage: grandTotal > 0 ? (data.total / grandTotal) * 100 : 0,
      });
    }

    return summaries.sort((a, b) => b.total - a.total);
  }, [currentMonthTransactions, state.categories]);

  // Monthly summary (last 6 months)
  const monthlySummary = useMemo(() => {
    const months: MonthlySummary[] = [];
    const now = new Date();

    for (let i = 0; i < 6; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const month = d.getMonth();
      const key = `${year}-${String(month + 1).padStart(2, "0")}`;

      const monthTxs = state.transactions.filter((t) => {
        const td = new Date(t.date);
        return td.getFullYear() === year && td.getMonth() === month;
      });

      let householdTotal = 0;
      let personalTotal = 0;
      for (const tx of monthTxs) {
        if (tx.expenseType === "household") householdTotal += tx.amount;
        else personalTotal += tx.amount;
      }

      months.push({
        month: key,
        label: `${d.getMonth() + 1}月`,
        total: householdTotal + personalTotal,
        householdTotal,
        personalTotal,
      });
    }

    return months;
  }, [state.transactions]);

  const grandTotal = currentMonthTransactions.reduce(
    (sum, tx) => sum + tx.amount,
    0
  );

  const householdTotal = currentMonthTransactions
    .filter((t) => t.expenseType === "household")
    .reduce((s, t) => s + t.amount, 0);
  const personalTotal = currentMonthTransactions
    .filter((t) => t.expenseType === "personal")
    .reduce((s, t) => s + t.amount, 0);

  const maxMonthlyTotal = Math.max(...monthlySummary.map((m) => m.total), 1);

  const barColors = [
    colors.primary,
    colors.success,
    colors.warning,
    colors.error,
    "#FF6B9D",
    "#45B7D1",
    "#96CEB4",
    "#FFEAA7",
    "#DDA0DD",
    "#98D8C8",
  ];

  const renderCategoryItem = ({
    item,
    index,
  }: {
    item: CategorySummary;
    index: number;
  }) => {
    const barColor = barColors[index % barColors.length];
    return (
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 12,
          padding: 14,
          marginBottom: 8,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 10,
          }}
        >
          <Text style={{ fontSize: 22, marginRight: 10 }}>{item.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text
              className="text-foreground font-medium"
              style={{ fontSize: 15 }}
            >
              {item.name}
            </Text>
            <Text className="text-muted" style={{ fontSize: 12, marginTop: 1 }}>
              {item.count}件
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text
              className="text-foreground font-semibold"
              style={{ fontSize: 16 }}
            >
              {formatCurrency(item.total)}
            </Text>
            <Text className="text-muted" style={{ fontSize: 12, marginTop: 1 }}>
              {item.percentage.toFixed(1)}%
            </Text>
          </View>
        </View>
        <View
          style={{
            height: 6,
            backgroundColor: colors.border,
            borderRadius: 3,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              height: "100%",
              width: `${item.percentage}%`,
              backgroundColor: barColor,
              borderRadius: 3,
            }}
          />
        </View>
      </View>
    );
  };

  const renderMonthlyItem = ({ item }: { item: MonthlySummary }) => {
    const barWidth = item.total > 0 ? (item.total / maxMonthlyTotal) * 100 : 0;
    const householdWidth =
      item.total > 0 ? (item.householdTotal / item.total) * barWidth : 0;
    const personalWidth = barWidth - householdWidth;

    return (
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 12,
          padding: 14,
          marginBottom: 8,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 10,
          }}
        >
          <Text
            className="text-foreground font-semibold"
            style={{ fontSize: 15, width: 50 }}
          >
            {item.label}
          </Text>
          <View style={{ flex: 1 }} />
          <Text
            className="text-foreground font-semibold"
            style={{ fontSize: 16 }}
          >
            {formatCurrency(item.total)}
          </Text>
        </View>
        <View
          style={{
            height: 8,
            backgroundColor: colors.border,
            borderRadius: 4,
            overflow: "hidden",
            flexDirection: "row",
          }}
        >
          <View
            style={{
              height: "100%",
              width: `${householdWidth}%`,
              backgroundColor: colors.success,
            }}
          />
          <View
            style={{
              height: "100%",
              width: `${personalWidth}%`,
              backgroundColor: colors.primary,
            }}
          />
        </View>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginTop: 6,
          }}
        >
          <Text className="text-muted" style={{ fontSize: 11 }}>
            🏠 家庭: {formatCurrency(item.householdTotal)}
          </Text>
          <Text className="text-muted" style={{ fontSize: 11 }}>
            👤 個人: {formatCurrency(item.personalTotal)}
          </Text>
        </View>
      </View>
    );
  };

  const ListHeader = () => (
    <View>
      <Text
        className="text-foreground font-bold"
        style={{ fontSize: 28, marginBottom: 16, marginTop: 8 }}
      >
        分析
      </Text>

      {/* Summary Card */}
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 16,
          padding: 20,
          marginBottom: 20,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Text className="text-muted" style={{ fontSize: 13, marginBottom: 4 }}>
          今月の合計支出
        </Text>
        <Text
          className="text-foreground font-bold"
          style={{ fontSize: 32, marginBottom: 12 }}
        >
          {formatCurrency(grandTotal)}
        </Text>
        <View style={{ flexDirection: "row" }}>
          <View style={{ flex: 1 }}>
            <Text className="text-muted" style={{ fontSize: 12 }}>
              🏠 家庭用
            </Text>
            <Text
              className="font-semibold"
              style={{ fontSize: 16, marginTop: 2, color: colors.success }}
            >
              {formatCurrency(householdTotal)}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text className="text-muted" style={{ fontSize: 12 }}>
              👤 個人用
            </Text>
            <Text
              className="font-semibold"
              style={{ fontSize: 16, marginTop: 2, color: colors.primary }}
            >
              {formatCurrency(personalTotal)}
            </Text>
          </View>
        </View>
      </View>

      {/* View Mode Toggle */}
      <View
        style={{
          flexDirection: "row",
          backgroundColor: colors.surface,
          borderRadius: 10,
          padding: 3,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Pressable
          onPress={() => setViewMode("category")}
          style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 8,
            backgroundColor:
              viewMode === "category" ? colors.primary : "transparent",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: viewMode === "category" ? "#FFFFFF" : colors.foreground,
            }}
          >
            カテゴリ別
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setViewMode("monthly")}
          style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 8,
            backgroundColor:
              viewMode === "monthly" ? colors.primary : "transparent",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: viewMode === "monthly" ? "#FFFFFF" : colors.foreground,
            }}
          >
            月別推移
          </Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <ScreenContainer className="px-4 pt-2">
      <FlatList
        data={viewMode === "category" ? categorySummary : monthlySummary}
        renderItem={
          viewMode === "category"
            ? (renderCategoryItem as any)
            : (renderMonthlyItem as any)
        }
        keyExtractor={(item: any) =>
          viewMode === "category" ? item.id : item.month
        }
        ListHeaderComponent={ListHeader}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 20 }}
        ListEmptyComponent={
          <View style={{ alignItems: "center", paddingVertical: 40 }}>
            <Text style={{ fontSize: 48, marginBottom: 12 }}>📊</Text>
            <Text
              className="text-muted"
              style={{ fontSize: 15, textAlign: "center" }}
            >
              {viewMode === "category"
                ? "今月の支出データがありません"
                : "支出データがありません"}
            </Text>
          </View>
        }
      />
    </ScreenContainer>
  );
}
