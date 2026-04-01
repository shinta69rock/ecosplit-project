import {
  Text,
  View,
  FlatList,
  Pressable,
  Alert,
  Platform,
} from "react-native";
import { useMemo } from "react";
import * as Haptics from "expo-haptics";
import { ScreenContainer } from "@/components/screen-container";
import { useApp } from "@/lib/app-context";
import { useColors } from "@/hooks/use-colors";
import { formatCurrency, formatDate } from "@/lib/settlement-engine";
import { getCategoryById } from "@/lib/category-classifier";
import type { Transaction, Settlement } from "@/lib/types";

type ListItem =
  | { type: "header"; title: string; key: string }
  | { type: "transaction"; data: Transaction; key: string }
  | { type: "settlement"; data: Settlement; key: string };

export default function HistoryScreen() {
  const { state, deleteTransaction, toggleSettled } = useApp();
  const colors = useColors();

  const listItems = useMemo(() => {
    const items: ListItem[] = [];
    const allEntries: { date: string; item: ListItem }[] = [];

    for (const tx of state.transactions) {
      allEntries.push({
        date: tx.date,
        item: { type: "transaction", data: tx, key: tx.id },
      });
    }
    for (const s of state.settlements) {
      allEntries.push({
        date: s.settledAt,
        item: { type: "settlement", data: s, key: s.id },
      });
    }

    allEntries.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    let currentMonth = "";
    for (const entry of allEntries) {
      const d = new Date(entry.date);
      const monthKey = `${d.getFullYear()}年${d.getMonth() + 1}月`;
      if (monthKey !== currentMonth) {
        currentMonth = monthKey;
        items.push({
          type: "header",
          title: monthKey,
          key: `header_${monthKey}`,
        });
      }
      items.push(entry.item);
    }

    return items;
  }, [state.transactions, state.settlements]);

  const handleDelete = (id: string) => {
    const doDelete = () => {
      deleteTransaction(id);
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    };
    if (Platform.OS === "web") {
      if (confirm("この支出を削除しますか？")) doDelete();
    } else {
      Alert.alert("削除確認", "この支出を削除しますか？", [
        { text: "キャンセル", style: "cancel" },
        { text: "削除", style: "destructive", onPress: doDelete },
      ]);
    }
  };

  const handleToggleSettled = (id: string) => {
    toggleSettled(id);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const renderItem = ({ item }: { item: ListItem }) => {
    if (item.type === "header") {
      return (
        <Text
          className="text-muted font-semibold"
          style={{
            fontSize: 14,
            marginTop: 20,
            marginBottom: 8,
            marginLeft: 4,
          }}
        >
          {item.title}
        </Text>
      );
    }

    if (item.type === "settlement") {
      const s = item.data;
      return (
        <View
          style={{
            backgroundColor: colors.success + "10",
            borderRadius: 12,
            padding: 14,
            marginBottom: 6,
            borderWidth: 1,
            borderColor: colors.success + "30",
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: colors.success + "20",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 17 }}>✅</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text
              className="font-semibold"
              style={{ fontSize: 14, color: colors.success }}
            >
              精算完了
            </Text>
            <Text className="text-muted" style={{ fontSize: 11, marginTop: 2 }}>
              {formatDate(s.settledAt)} · {s.transactionIds.length}件
            </Text>
          </View>
          <Text
            className="font-bold"
            style={{ fontSize: 15, color: colors.success }}
          >
            {formatCurrency(s.totalAmount)}
          </Text>
        </View>
      );
    }

    const tx = item.data;
    const category = getCategoryById(tx.categoryId, state.categories);
    const isHousehold = tx.expenseType === "household";
    const isSettled = tx.isSettled;

    return (
      <Pressable
        onLongPress={() => handleDelete(tx.id)}
        onPress={() => {
          if (!isHousehold) handleToggleSettled(tx.id);
        }}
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
            {tx.itemName || tx.storeName || "支出"}
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginTop: 2,
              flexWrap: "wrap",
            }}
          >
            <Text className="text-muted" style={{ fontSize: 11 }}>
              {tx.storeName ? `${tx.storeName} · ` : ""}
              {formatDate(tx.date)} · {category?.name ?? "その他"}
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
          {formatCurrency(tx.amount)}
        </Text>
      </Pressable>
    );
  };

  return (
    <ScreenContainer className="px-4 pt-2">
      <Text
        className="text-foreground font-bold"
        style={{ fontSize: 28, marginBottom: 4, marginTop: 8 }}
      >
        履歴
      </Text>
      <Text className="text-muted" style={{ fontSize: 12, marginBottom: 8 }}>
        タップで精算状態を切替 · 長押しで削除
      </Text>
      <FlatList
        data={listItems}
        renderItem={renderItem}
        keyExtractor={(item) => item.key}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 20 }}
        ListEmptyComponent={
          <View style={{ alignItems: "center", paddingVertical: 60 }}>
            <Text style={{ fontSize: 48, marginBottom: 12 }}>📋</Text>
            <Text
              className="text-muted"
              style={{ fontSize: 15, textAlign: "center", lineHeight: 22 }}
            >
              まだ履歴がありません
            </Text>
          </View>
        }
      />
    </ScreenContainer>
  );
}
