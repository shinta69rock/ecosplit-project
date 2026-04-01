import {
  FlatList,
  Text,
  View,
  ActivityIndicator,
  Pressable,
} from "react-native";
import { useMemo } from "react";
import { ScreenContainer } from "@/components/screen-container";
import { useApp } from "@/lib/app-context";
import { useColors } from "@/hooks/use-colors";
import {
  getCurrentMonthTransactions,
  calculateMonthlyTotal,
  calculateUnsettledAmount,
  calculateAlcoholSpending,
  formatCurrency,
  formatDate,
} from "@/lib/settlement-engine";
import { getCategoryById } from "@/lib/category-classifier";
import type { Transaction } from "@/lib/types";

export default function HomeScreen() {
  const { state, isLoading } = useApp();
  const colors = useColors();

  const monthlyTx = useMemo(
    () => getCurrentMonthTransactions(state.transactions),
    [state.transactions]
  );

  const monthlyTotal = useMemo(() => calculateMonthlyTotal(monthlyTx), [monthlyTx]);
  const unsettledAmount = useMemo(
    () => calculateUnsettledAmount(monthlyTx),
    [monthlyTx]
  );
  const alcoholSpending = useMemo(
    () => calculateAlcoholSpending(monthlyTx),
    [monthlyTx]
  );

  const { alcoholBudget, userName, cardName } = state.settings;
  const alcoholRemaining = Math.max(0, alcoholBudget.monthlyLimit - alcoholSpending);

  const recentTransactions = useMemo(
    () => state.transactions.slice(0, 10),
    [state.transactions]
  );

  const now = new Date();
  const monthLabel = `${now.getMonth() + 1}月`;

  if (isLoading) {
    return (
      <ScreenContainer className="px-4 pt-2">
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  const renderItem = ({ item }: { item: Transaction }) => {
    const category = getCategoryById(item.categoryId, state.categories);
    const isHousehold = item.expenseType === "household";
    const isSettled = item.isSettled;

    return (
      <Pressable
        style={({ pressed }) => [
          {
            flexDirection: "row",
            alignItems: "center",
            paddingVertical: 12,
            paddingHorizontal: 14,
            backgroundColor: colors.surface,
            borderRadius: 12,
            marginBottom: 6,
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: isHousehold
              ? colors.success + "20"
              : colors.primary + "20",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 17 }}>{category?.icon ?? "📦"}</Text>
        </View>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text
            className="text-foreground font-medium"
            style={{ fontSize: 14 }}
            numberOfLines={1}
          >
            {item.itemName || item.storeName || "支出"}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 2 }}>
            <Text className="text-muted" style={{ fontSize: 11 }}>
              {item.storeName ? `${item.storeName} · ` : ""}{formatDate(item.date)}
            </Text>
            <View
              style={{
                marginLeft: 6,
                paddingHorizontal: 5,
                paddingVertical: 1,
                borderRadius: 4,
                backgroundColor: isHousehold
                  ? colors.success + "15"
                  : isSettled
                  ? colors.muted + "15"
                  : colors.warning + "15",
              }}
            >
              <Text
                style={{
                  fontSize: 9,
                  fontWeight: "600",
                  color: isHousehold
                    ? colors.success
                    : isSettled
                    ? colors.muted
                    : colors.warning,
                }}
              >
                {isHousehold ? "家庭" : isSettled ? "精算済" : "未精算"}
              </Text>
            </View>
          </View>
        </View>
        <Text
          className="font-semibold"
          style={{ fontSize: 15, color: colors.foreground }}
        >
          {formatCurrency(item.amount)}
        </Text>
      </Pressable>
    );
  };

  const ListHeader = () => (
    <View>
      {/* Card Name */}
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 16, marginTop: 8 }}>
        <Text className="text-foreground font-bold" style={{ fontSize: 24, flex: 1 }}>
          {userName}
        </Text>
        <View
          style={{
            backgroundColor: colors.primary + "12",
            borderRadius: 8,
            paddingHorizontal: 10,
            paddingVertical: 5,
          }}
        >
          <Text style={{ fontSize: 11, color: colors.primary, fontWeight: "600" }}>
            💳 {cardName}
          </Text>
        </View>
      </View>

      {/* Monthly Total Card */}
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 16,
          padding: 20,
          marginBottom: 12,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Text className="text-muted" style={{ fontSize: 13, marginBottom: 4 }}>
          {monthLabel}の総支出
        </Text>
        <Text
          className="text-foreground font-bold"
          style={{ fontSize: 34, marginBottom: 16 }}
        >
          {formatCurrency(monthlyTotal)}
        </Text>

        {/* Unsettled Amount */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: 14,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          <View>
            <Text className="text-muted" style={{ fontSize: 12 }}>未精算額</Text>
            <Text
              className="font-bold"
              style={{
                fontSize: 22,
                color: unsettledAmount > 0 ? colors.warning : colors.success,
                marginTop: 2,
              }}
            >
              {formatCurrency(unsettledAmount)}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text className="text-muted" style={{ fontSize: 12 }}>家庭用支出</Text>
            <Text
              className="text-foreground font-semibold"
              style={{ fontSize: 18, marginTop: 2 }}
            >
              {formatCurrency(
                monthlyTx
                  .filter((t) => t.expenseType === "household")
                  .reduce((s, t) => s + t.amount, 0)
              )}
            </Text>
          </View>
        </View>
      </View>

      {/* Alcohol Budget Card */}
      {alcoholBudget.enabled && (
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 14,
            padding: 16,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 10,
            }}
          >
            <Text className="text-foreground font-semibold" style={{ fontSize: 14 }}>
              🍺 今月のお酒代
            </Text>
            <Text className="text-muted" style={{ fontSize: 12 }}>
              上限 {formatCurrency(alcoholBudget.monthlyLimit)}
            </Text>
          </View>

          {/* Progress Bar */}
          <View
            style={{
              height: 8,
              backgroundColor: colors.border,
              borderRadius: 4,
              overflow: "hidden",
              marginBottom: 8,
            }}
          >
            <View
              style={{
                height: "100%",
                width: `${Math.min(100, (alcoholSpending / alcoholBudget.monthlyLimit) * 100)}%`,
                backgroundColor:
                  alcoholRemaining <= 0
                    ? colors.error
                    : alcoholRemaining <= 1000
                    ? colors.warning
                    : colors.success,
                borderRadius: 4,
              }}
            />
          </View>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
            }}
          >
            <Text className="text-muted" style={{ fontSize: 12 }}>
              使用: {formatCurrency(alcoholSpending)}
            </Text>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "700",
                color:
                  alcoholRemaining <= 0
                    ? colors.error
                    : alcoholRemaining <= 1000
                    ? colors.warning
                    : colors.success,
              }}
            >
              残り {formatCurrency(alcoholRemaining)}
            </Text>
          </View>
        </View>
      )}

      {/* Recent Transactions Header */}
      <Text
        className="text-muted font-semibold"
        style={{
          fontSize: 13,
          marginBottom: 8,
          marginLeft: 4,
          textTransform: "uppercase",
          letterSpacing: 1,
        }}
      >
        直近の支出
      </Text>
    </View>
  );

  return (
    <ScreenContainer className="px-4 pt-2">
      <FlatList
        data={recentTransactions}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={ListHeader}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 20 }}
        ListEmptyComponent={
          <View style={{ alignItems: "center", paddingVertical: 40 }}>
            <Text style={{ fontSize: 48, marginBottom: 12 }}>📝</Text>
            <Text
              className="text-muted"
              style={{ fontSize: 15, textAlign: "center", lineHeight: 22 }}
            >
              まだ支出がありません{"\n"}「追加」タブから記録を始めましょう
            </Text>
          </View>
        }
      />
    </ScreenContainer>
  );
}
