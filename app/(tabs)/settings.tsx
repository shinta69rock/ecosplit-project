import {
  Text,
  View,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
  Platform,
  Switch,
} from "react-native";
import { useState, useMemo } from "react";
import * as Haptics from "expo-haptics";
import { ScreenContainer } from "@/components/screen-container";
import { useApp } from "@/lib/app-context";
import { useColors } from "@/hooks/use-colors";
import {
  calculateUnsettledAmount,
  getCurrentMonthTransactions,
  createSettlement,
  formatCurrency,
} from "@/lib/settlement-engine";
import { exportData } from "@/lib/storage";
import { generatePairingId, createPairingMessage } from "@/lib/pairing";
import * as Clipboard from "expo-clipboard";

const CLOSING_DAY_OPTIONS = [
  { label: "末日", value: 0 },
  { label: "1日", value: 1 },
  { label: "5日", value: 5 },
  { label: "10日", value: 10 },
  { label: "15日", value: 15 },
  { label: "20日", value: 20 },
  { label: "25日", value: 25 },
];

export default function SettingsScreen() {
  const {
    state,
    updateSettings,
    addSettlement,
    settleAll,
    addStore,
    deleteStore,
    resetData,
  } = useApp();
  const colors = useColors();
  const { userName, cardName, closingDay, alcoholBudget } = state.settings;

  const [editName, setEditName] = useState(userName);
  const [editCard, setEditCard] = useState(cardName);
  const [newStoreName, setNewStoreName] = useState("");
  const [editAlcoholLimit, setEditAlcoholLimit] = useState(
    String(alcoholBudget.monthlyLimit)
  );

  const monthlyTx = useMemo(
    () => getCurrentMonthTransactions(state.transactions),
    [state.transactions]
  );
  const unsettledAmount = useMemo(
    () => calculateUnsettledAmount(monthlyTx),
    [monthlyTx]
  );

  const handleSaveProfile = () => {
    if (!editName.trim()) return;
    updateSettings({
      userName: editName.trim(),
      cardName: editCard.trim(),
    });
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleAddStore = () => {
    const name = newStoreName.trim();
    if (!name) return;
    // Check for duplicates
    if (state.stores.some((s) => s.name === name)) {
      if (Platform.OS === "web") {
        alert("この購入先は既に登録されています");
      } else {
        Alert.alert("重複", "この購入先は既に登録されています");
      }
      return;
    }
    addStore({ name });
    setNewStoreName("");
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleDeleteStore = (id: string, name: string) => {
    const doDelete = () => {
      deleteStore(id);
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    };

    if (Platform.OS === "web") {
      if (confirm(`「${name}」を削除しますか？`)) doDelete();
    } else {
      Alert.alert("削除確認", `「${name}」を削除しますか？`, [
        { text: "キャンセル", style: "cancel" },
        { text: "削除", style: "destructive", onPress: doDelete },
      ]);
    }
  };

  const handleSettle = () => {
    if (unsettledAmount <= 0) return;

    const doSettle = () => {
      const settlement = createSettlement(state.transactions);
      addSettlement(settlement);
      settleAll();
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    };

    if (Platform.OS === "web") {
      if (
        confirm(
          `精算を完了しますか？\n未精算額 ${formatCurrency(unsettledAmount)} を精算済みにします。`
        )
      ) {
        doSettle();
      }
    } else {
      Alert.alert(
        "精算確認",
        `未精算額 ${formatCurrency(unsettledAmount)} を精算済みにします。`,
        [
          { text: "キャンセル", style: "cancel" },
          { text: "精算完了", onPress: doSettle },
        ]
      );
    }
  };

  const handleSaveAlcoholBudget = () => {
    const limit = Number(editAlcoholLimit);
    if (isNaN(limit) || limit < 0) return;
    updateSettings({
      alcoholBudget: { ...alcoholBudget, monthlyLimit: limit },
    });
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleReset = () => {
    const doReset = () => {
      resetData();
      setEditName("自分");
      setEditCard("ANA VISA ゴールド");
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    };

    if (Platform.OS === "web") {
      if (confirm("すべてのデータをリセットしますか？この操作は元に戻せません。")) {
        doReset();
      }
    } else {
      Alert.alert(
        "データリセット",
        "すべてのデータをリセットしますか？この操作は元に戻せません。",
        [
          { text: "キャンセル", style: "cancel" },
          { text: "リセット", style: "destructive", onPress: doReset },
        ]
      );
    }
  };

  const handleExport = async () => {
    try {
      const data = await exportData();
      if (Platform.OS === "web") {
        const blob = new Blob([data], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `ecosplit_backup_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        Alert.alert("エクスポート", "データをクリップボードにコピーしました");
      }
    } catch {
      Alert.alert("エラー", "エクスポートに失敗しました");
    }
  };

  const SectionTitle = ({ title }: { title: string }) => (
    <Text
      className="text-muted font-semibold"
      style={{
        fontSize: 13,
        marginBottom: 10,
        marginLeft: 4,
        marginTop: 24,
        textTransform: "uppercase",
        letterSpacing: 1,
      }}
    >
      {title}
    </Text>
  );

  return (
    <ScreenContainer className="px-4 pt-2">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <Text
          className="text-foreground font-bold"
          style={{ fontSize: 28, marginBottom: 4, marginTop: 8 }}
        >
          設定
        </Text>

        {/* Profile */}
        <SectionTitle title="プロフィール" />
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 14,
            padding: 16,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <View style={{ marginBottom: 12 }}>
            <Text className="text-muted" style={{ fontSize: 12, marginBottom: 6 }}>
              名前
            </Text>
            <TextInput
              value={editName}
              onChangeText={setEditName}
              onBlur={handleSaveProfile}
              placeholder="自分"
              placeholderTextColor={colors.muted + "60"}
              style={{
                backgroundColor: colors.background,
                borderRadius: 10,
                paddingHorizontal: 14,
                paddingVertical: 10,
                fontSize: 16,
                color: colors.foreground,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            />
          </View>
          <View>
            <Text className="text-muted" style={{ fontSize: 12, marginBottom: 6 }}>
              カード名
            </Text>
            <TextInput
              value={editCard}
              onChangeText={setEditCard}
              onBlur={handleSaveProfile}
              placeholder="ANA VISA ゴールド"
              placeholderTextColor={colors.muted + "60"}
              style={{
                backgroundColor: colors.background,
                borderRadius: 10,
                paddingHorizontal: 14,
                paddingVertical: 10,
                fontSize: 16,
                color: colors.foreground,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            />
          </View>
        </View>

        {/* Stores */}
        <SectionTitle title="購入先" />
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 14,
            padding: 16,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          {/* Add Store */}
          <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
            <TextInput
              value={newStoreName}
              onChangeText={setNewStoreName}
              placeholder="購入先名を入力"
              placeholderTextColor={colors.muted + "60"}
              returnKeyType="done"
              onSubmitEditing={handleAddStore}
              style={{
                flex: 1,
                backgroundColor: colors.background,
                borderRadius: 10,
                paddingHorizontal: 14,
                paddingVertical: 10,
                fontSize: 15,
                color: colors.foreground,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            />
            <Pressable
              onPress={handleAddStore}
              style={({ pressed }) => [
                {
                  backgroundColor: colors.primary,
                  borderRadius: 10,
                  paddingHorizontal: 16,
                  justifyContent: "center",
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={{ color: "#FFFFFF", fontSize: 14, fontWeight: "600" }}>
                追加
              </Text>
            </Pressable>
          </View>

          {/* Store List */}
          {state.stores.length === 0 ? (
            <Text className="text-muted" style={{ fontSize: 13, textAlign: "center", paddingVertical: 8 }}>
              登録済みの購入先はありません
            </Text>
          ) : (
            state.stores.map((store) => (
              <View
                key={store.id}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 10,
                  borderBottomWidth: 0.5,
                  borderBottomColor: colors.border,
                }}
              >
                <Text className="text-foreground" style={{ fontSize: 15, flex: 1 }}>
                  {store.name}
                </Text>
                <Pressable
                  onPress={() => handleDeleteStore(store.id, store.name)}
                  style={({ pressed }) => [{ opacity: pressed ? 0.5 : 1 }]}
                >
                  <Text style={{ fontSize: 13, color: colors.error }}>削除</Text>
                </Pressable>
              </View>
            ))
          )}
        </View>

        {/* Closing Day */}
        <SectionTitle title="締め日" />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {CLOSING_DAY_OPTIONS.map((opt) => (
            <Pressable
              key={opt.value}
              onPress={() => {
                updateSettings({ closingDay: opt.value });
                if (Platform.OS !== "web") {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
              }}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 10,
                backgroundColor:
                  closingDay === opt.value ? colors.primary : colors.surface,
                borderWidth: 1,
                borderColor:
                  closingDay === opt.value ? colors.primary : colors.border,
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  color:
                    closingDay === opt.value ? "#FFFFFF" : colors.foreground,
                }}
              >
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Alcohol Budget */}
        <SectionTitle title="お酒代予算" />
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 14,
            padding: 16,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 12,
            }}
          >
            <Text className="text-foreground font-medium" style={{ fontSize: 14 }}>
              予算管理を有効にする
            </Text>
            <Switch
              value={alcoholBudget.enabled}
              onValueChange={(val) =>
                updateSettings({
                  alcoholBudget: { ...alcoholBudget, enabled: val },
                })
              }
              trackColor={{ false: colors.border, true: colors.primary + "60" }}
              thumbColor={alcoholBudget.enabled ? colors.primary : colors.muted}
            />
          </View>
          {alcoholBudget.enabled && (
            <View>
              <Text className="text-muted" style={{ fontSize: 12, marginBottom: 6 }}>
                月間上限額
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Text className="text-foreground font-bold" style={{ fontSize: 18, marginRight: 4 }}>
                  ¥
                </Text>
                <TextInput
                  value={editAlcoholLimit}
                  onChangeText={(text) =>
                    setEditAlcoholLimit(text.replace(/[^0-9]/g, ""))
                  }
                  onBlur={handleSaveAlcoholBudget}
                  keyboardType="number-pad"
                  style={{
                    flex: 1,
                    backgroundColor: colors.background,
                    borderRadius: 10,
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                    fontSize: 18,
                    fontWeight: "700",
                    color: colors.foreground,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                />
              </View>
            </View>
          )}
        </View>

        {/* Settlement */}
        <SectionTitle title="精算" />
        <Pressable
          onPress={handleSettle}
          style={({ pressed }) => [
            {
              backgroundColor:
                unsettledAmount > 0 ? colors.success : colors.muted + "30",
              borderRadius: 14,
              paddingVertical: 16,
              alignItems: "center",
              transform: [{ scale: pressed ? 0.97 : 1 }],
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          <Text
            style={{
              color: unsettledAmount > 0 ? "#FFFFFF" : colors.muted,
              fontSize: 16,
              fontWeight: "700",
            }}
          >
            {unsettledAmount > 0
              ? `精算する（${formatCurrency(unsettledAmount)}）`
              : "精算不要"}
          </Text>
        </Pressable>

        {/* Pairing */}
        <SectionTitle title="ペアリング" />
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 14,
            padding: 16,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          {state.settings.pairingId ? (
            <View>
              <Text className="text-muted" style={{ fontSize: 12, marginBottom: 6 }}>
                ペアリングID
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: colors.background,
                  borderRadius: 10,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text
                  className="text-foreground font-bold"
                  style={{
                    fontSize: 20,
                    letterSpacing: 3,
                    flex: 1,
                    textAlign: "center",
                  }}
                >
                  {state.settings.pairingId}
                </Text>
              </View>
              <Pressable
                onPress={async () => {
                  const msg = createPairingMessage(state.settings.pairingId!);
                  try {
                    await Clipboard.setStringAsync(msg);
                    if (Platform.OS !== "web") {
                      Haptics.notificationAsync(
                        Haptics.NotificationFeedbackType.Success
                      );
                    }
                    if (Platform.OS === "web") {
                      alert("コピーしました");
                    } else {
                      Alert.alert(
                        "コピー完了",
                        "ペアリング情報をクリップボードにコピーしました"
                      );
                    }
                  } catch {
                    // Fallback
                  }
                }}
                style={({ pressed }) => [
                  {
                    marginTop: 10,
                    backgroundColor: colors.primary,
                    borderRadius: 10,
                    paddingVertical: 12,
                    alignItems: "center",
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text
                  style={{ color: "#FFFFFF", fontSize: 14, fontWeight: "600" }}
                >
                  ペアリング情報をコピー
                </Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={() => {
                const id = generatePairingId();
                updateSettings({ pairingId: id });
                if (Platform.OS !== "web") {
                  Haptics.notificationAsync(
                    Haptics.NotificationFeedbackType.Success
                  );
                }
              }}
              style={({ pressed }) => [
                {
                  backgroundColor: colors.primary,
                  borderRadius: 10,
                  paddingVertical: 14,
                  alignItems: "center",
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text
                style={{ color: "#FFFFFF", fontSize: 15, fontWeight: "600" }}
              >
                ペアリングIDを生成
              </Text>
            </Pressable>
          )}
        </View>

        {/* Data Management */}
        <SectionTitle title="データ管理" />
        <View style={{ gap: 8 }}>
          <Pressable
            onPress={handleExport}
            style={({ pressed }) => [
              {
                backgroundColor: colors.surface,
                borderRadius: 14,
                paddingVertical: 14,
                alignItems: "center",
                borderWidth: 1,
                borderColor: colors.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Text
              className="text-foreground font-semibold"
              style={{ fontSize: 15 }}
            >
              データをエクスポート
            </Text>
          </Pressable>

          <Pressable
            onPress={handleReset}
            style={({ pressed }) => [
              {
                backgroundColor: colors.error + "10",
                borderRadius: 14,
                paddingVertical: 14,
                alignItems: "center",
                borderWidth: 1,
                borderColor: colors.error + "30",
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Text
              style={{ fontSize: 15, fontWeight: "600", color: colors.error }}
            >
              すべてのデータをリセット
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
