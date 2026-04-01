import {
  Text,
  View,
  TextInput,
  Pressable,
  ScrollView,
  Switch,
  Platform,
} from "react-native";
import { useState, useMemo, useRef, useCallback } from "react";
import * as Haptics from "expo-haptics";
import { ScreenContainer } from "@/components/screen-container";
import { useApp } from "@/lib/app-context";
import { useColors } from "@/hooks/use-colors";
import type { ExpenseType, Store } from "@/lib/types";

/** Format Date to YYYY-MM-DD for display */
function toDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Format for user-friendly display */
function toDisplayDate(d: Date): string {
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

/** Get days in a month */
function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export default function AddScreen() {
  const { state, addTransaction, updateSettings } = useApp();
  const colors = useColors();

  const [amount, setAmount] = useState("");
  const [storeName, setStoreName] = useState("");
  const [itemName, setItemName] = useState("");
  const [expenseType, setExpenseType] = useState<ExpenseType>("household");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [continuousMode, setContinuousMode] = useState(
    state.settings.continuousInputMode
  );
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState("");
  const [showStoreSuggestions, setShowStoreSuggestions] = useState(false);

  const amountRef = useRef<TextInput>(null);
  const itemRef = useRef<TextInput>(null);

  // Date picker state
  const [pickerYear, setPickerYear] = useState(selectedDate.getFullYear());
  const [pickerMonth, setPickerMonth] = useState(selectedDate.getMonth());

  const filteredStores = useMemo(() => {
    if (!storeName.trim()) return state.stores;
    const lower = storeName.toLowerCase();
    return state.stores.filter((s) =>
      s.name.toLowerCase().includes(lower)
    );
  }, [storeName, state.stores]);

  const isToday = useMemo(() => {
    const now = new Date();
    return (
      selectedDate.getFullYear() === now.getFullYear() &&
      selectedDate.getMonth() === now.getMonth() &&
      selectedDate.getDate() === now.getDate()
    );
  }, [selectedDate]);

  const validateAmount = (val: string): string | null => {
    if (!val.trim()) return "金額を入力してください";
    const num = Number(val);
    if (isNaN(num) || num <= 0) return "正しい金額を入力してください";
    if (num > 10000000) return "金額が大きすぎます";
    return null;
  };

  const handleAmountChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, "");
    setAmount(cleaned);
    if (error) setError("");
  };

  const handleSelectStore = (store: Store) => {
    setStoreName(store.name);
    setShowStoreSuggestions(false);
    itemRef.current?.focus();
  };

  const handleOpenDatePicker = () => {
    setPickerYear(selectedDate.getFullYear());
    setPickerMonth(selectedDate.getMonth());
    setShowDatePicker(true);
  };

  const handleSelectDay = useCallback(
    (day: number) => {
      const newDate = new Date(pickerYear, pickerMonth, day, 12, 0, 0);
      setSelectedDate(newDate);
      setShowDatePicker(false);
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    },
    [pickerYear, pickerMonth]
  );

  const handlePrevMonth = () => {
    if (pickerMonth === 0) {
      setPickerYear(pickerYear - 1);
      setPickerMonth(11);
    } else {
      setPickerMonth(pickerMonth - 1);
    }
  };

  const handleNextMonth = () => {
    const now = new Date();
    const nextMonth = pickerMonth === 11 ? 0 : pickerMonth + 1;
    const nextYear = pickerMonth === 11 ? pickerYear + 1 : pickerYear;
    // Don't allow future months
    if (nextYear > now.getFullYear() || (nextYear === now.getFullYear() && nextMonth > now.getMonth())) {
      return;
    }
    setPickerYear(nextYear);
    setPickerMonth(nextMonth);
  };

  const handleSave = () => {
    const validationError = validateAmount(amount);
    if (validationError) {
      setError(validationError);
      return;
    }

    // Use selected date but set time to current time
    const now = new Date();
    const dateToSave = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      now.getHours(),
      now.getMinutes(),
      now.getSeconds()
    );

    addTransaction({
      amount: Number(amount),
      storeName: storeName.trim(),
      itemName: itemName.trim(),
      expenseType,
      date: dateToSave.toISOString(),
    });

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 1500);

    if (continuousMode) {
      setAmount("");
      setItemName("");
      amountRef.current?.focus();
    } else {
      setAmount("");
      setStoreName("");
      setItemName("");
      setExpenseType("household");
      setSelectedDate(new Date());
    }
  };

  const handleContinuousModeToggle = (val: boolean) => {
    setContinuousMode(val);
    updateSettings({ continuousInputMode: val });
  };

  // Calendar grid
  const calendarDays = useMemo(() => {
    const daysInMonth = getDaysInMonth(pickerYear, pickerMonth);
    const firstDayOfWeek = new Date(pickerYear, pickerMonth, 1).getDay();
    const now = new Date();
    const today = { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() };

    const days: { day: number; isCurrentMonth: boolean; isFuture: boolean; isSelected: boolean; isToday: boolean }[] = [];

    // Empty slots for days before the 1st
    for (let i = 0; i < firstDayOfWeek; i++) {
      days.push({ day: 0, isCurrentMonth: false, isFuture: false, isSelected: false, isToday: false });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const isFuture =
        pickerYear > today.y ||
        (pickerYear === today.y && pickerMonth > today.m) ||
        (pickerYear === today.y && pickerMonth === today.m && d > today.d);
      const isSelected =
        selectedDate.getFullYear() === pickerYear &&
        selectedDate.getMonth() === pickerMonth &&
        selectedDate.getDate() === d;
      const isDayToday =
        pickerYear === today.y && pickerMonth === today.m && d === today.d;

      days.push({
        day: d,
        isCurrentMonth: true,
        isFuture,
        isSelected,
        isToday: isDayToday,
      });
    }

    return days;
  }, [pickerYear, pickerMonth, selectedDate]);

  const weekDayLabels = ["日", "月", "火", "水", "木", "金", "土"];

  return (
    <ScreenContainer className="px-4 pt-2">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <Text
          className="text-foreground font-bold"
          style={{ fontSize: 28, marginBottom: 20, marginTop: 8 }}
        >
          支出を記録
        </Text>

        {/* Amount Input */}
        <View style={{ marginBottom: 16 }}>
          <Text className="text-muted" style={{ fontSize: 13, marginBottom: 6, marginLeft: 4 }}>
            金額 *
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: colors.surface,
              borderRadius: 14,
              paddingHorizontal: 16,
              borderWidth: 1,
              borderColor: error ? colors.error : colors.border,
            }}
          >
            <Text
              className="text-foreground font-bold"
              style={{ fontSize: 22, marginRight: 4 }}
            >
              ¥
            </Text>
            <TextInput
              ref={amountRef}
              value={amount}
              onChangeText={handleAmountChange}
              placeholder="0"
              placeholderTextColor={colors.muted + "60"}
              keyboardType="number-pad"
              returnKeyType="next"
              onSubmitEditing={() => itemRef.current?.focus()}
              style={{
                flex: 1,
                fontSize: 28,
                fontWeight: "700",
                color: colors.foreground,
                paddingVertical: 14,
              }}
            />
          </View>
          {error ? (
            <Text style={{ color: colors.error, fontSize: 12, marginTop: 4, marginLeft: 4 }}>
              {error}
            </Text>
          ) : null}
        </View>

        {/* Date Picker */}
        <View style={{ marginBottom: 16 }}>
          <Text className="text-muted" style={{ fontSize: 13, marginBottom: 6, marginLeft: 4 }}>
            決済日
          </Text>
          <Pressable
            onPress={handleOpenDatePicker}
            style={({ pressed }) => [
              {
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: colors.surface,
                borderRadius: 14,
                paddingHorizontal: 16,
                paddingVertical: 13,
                borderWidth: 1,
                borderColor: showDatePicker ? colors.primary : colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text style={{ fontSize: 18, marginRight: 10 }}>📅</Text>
            <Text
              className="text-foreground font-medium"
              style={{ fontSize: 16, flex: 1 }}
            >
              {toDisplayDate(selectedDate)}
            </Text>
            {isToday && (
              <View
                style={{
                  backgroundColor: colors.primary + "15",
                  borderRadius: 6,
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "600",
                    color: colors.primary,
                  }}
                >
                  今日
                </Text>
              </View>
            )}
            <Text
              style={{ fontSize: 14, color: colors.muted, marginLeft: 8 }}
            >
              {showDatePicker ? "▲" : "▼"}
            </Text>
          </Pressable>

          {/* Inline Calendar */}
          {showDatePicker && (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 14,
                marginTop: 8,
                padding: 14,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              {/* Month Navigation */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 12,
                }}
              >
                <Pressable
                  onPress={handlePrevMonth}
                  style={({ pressed }) => [
                    {
                      padding: 8,
                      borderRadius: 8,
                      backgroundColor: pressed ? colors.border + "50" : "transparent",
                    },
                  ]}
                >
                  <Text style={{ fontSize: 18, color: colors.foreground }}>◀</Text>
                </Pressable>
                <Text
                  className="text-foreground font-semibold"
                  style={{ fontSize: 16 }}
                >
                  {pickerYear}年{pickerMonth + 1}月
                </Text>
                <Pressable
                  onPress={handleNextMonth}
                  style={({ pressed }) => [
                    {
                      padding: 8,
                      borderRadius: 8,
                      backgroundColor: pressed ? colors.border + "50" : "transparent",
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 18,
                      color: (() => {
                        const now = new Date();
                        const nextMonth = pickerMonth === 11 ? 0 : pickerMonth + 1;
                        const nextYear = pickerMonth === 11 ? pickerYear + 1 : pickerYear;
                        if (nextYear > now.getFullYear() || (nextYear === now.getFullYear() && nextMonth > now.getMonth())) {
                          return colors.muted + "40";
                        }
                        return colors.foreground;
                      })(),
                    }}
                  >
                    ▶
                  </Text>
                </Pressable>
              </View>

              {/* Week Day Headers */}
              <View style={{ flexDirection: "row", marginBottom: 6 }}>
                {weekDayLabels.map((label, i) => (
                  <View key={label} style={{ flex: 1, alignItems: "center" }}>
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "600",
                        color: i === 0 ? colors.error : i === 6 ? colors.primary : colors.muted,
                      }}
                    >
                      {label}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Calendar Grid */}
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {calendarDays.map((item, index) => {
                  if (!item.isCurrentMonth) {
                    return <View key={`empty_${index}`} style={{ width: "14.28%", height: 38 }} />;
                  }
                  const dayOfWeek = (new Date(pickerYear, pickerMonth, item.day).getDay());
                  return (
                    <View key={`day_${item.day}`} style={{ width: "14.28%", alignItems: "center", marginBottom: 2 }}>
                      <Pressable
                        onPress={() => {
                          if (!item.isFuture) handleSelectDay(item.day);
                        }}
                        disabled={item.isFuture}
                        style={({ pressed }) => [
                          {
                            width: 34,
                            height: 34,
                            borderRadius: 17,
                            alignItems: "center",
                            justifyContent: "center",
                            backgroundColor: item.isSelected
                              ? colors.primary
                              : item.isToday
                              ? colors.primary + "15"
                              : pressed
                              ? colors.border + "50"
                              : "transparent",
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: item.isSelected || item.isToday ? "700" : "400",
                            color: item.isFuture
                              ? colors.muted + "40"
                              : item.isSelected
                              ? "#FFFFFF"
                              : dayOfWeek === 0
                              ? colors.error
                              : dayOfWeek === 6
                              ? colors.primary
                              : colors.foreground,
                          }}
                        >
                          {item.day}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>

              {/* Quick Date Buttons */}
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "center",
                  gap: 8,
                  marginTop: 10,
                  paddingTop: 10,
                  borderTopWidth: 0.5,
                  borderTopColor: colors.border,
                }}
              >
                {[
                  { label: "今日", offset: 0 },
                  { label: "昨日", offset: -1 },
                  { label: "一昨日", offset: -2 },
                ].map((btn) => {
                  const d = new Date();
                  d.setDate(d.getDate() + btn.offset);
                  const isSel =
                    selectedDate.getFullYear() === d.getFullYear() &&
                    selectedDate.getMonth() === d.getMonth() &&
                    selectedDate.getDate() === d.getDate();
                  return (
                    <Pressable
                      key={btn.label}
                      onPress={() => {
                        const target = new Date();
                        target.setDate(target.getDate() + btn.offset);
                        setSelectedDate(target);
                        setPickerYear(target.getFullYear());
                        setPickerMonth(target.getMonth());
                        setShowDatePicker(false);
                        if (Platform.OS !== "web") {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        }
                      }}
                      style={({ pressed }) => [
                        {
                          paddingHorizontal: 14,
                          paddingVertical: 7,
                          borderRadius: 8,
                          backgroundColor: isSel ? colors.primary : colors.background,
                          borderWidth: 1,
                          borderColor: isSel ? colors.primary : colors.border,
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "600",
                          color: isSel ? "#FFFFFF" : colors.foreground,
                        }}
                      >
                        {btn.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </View>

        {/* Store Name Input */}
        <View style={{ marginBottom: 16 }}>
          <Text className="text-muted" style={{ fontSize: 13, marginBottom: 6, marginLeft: 4 }}>
            購入先
          </Text>
          <TextInput
            value={storeName}
            onChangeText={(text) => {
              setStoreName(text);
              setShowStoreSuggestions(text.length > 0);
            }}
            onFocus={() => setShowStoreSuggestions(true)}
            onBlur={() => {
              setTimeout(() => setShowStoreSuggestions(false), 200);
            }}
            placeholder="例: イオン、セブンイレブン"
            placeholderTextColor={colors.muted + "60"}
            returnKeyType="next"
            onSubmitEditing={() => itemRef.current?.focus()}
            style={{
              backgroundColor: colors.surface,
              borderRadius: 14,
              paddingHorizontal: 16,
              paddingVertical: 12,
              fontSize: 16,
              color: colors.foreground,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          />
          {showStoreSuggestions && filteredStores.length > 0 && (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 10,
                marginTop: 4,
                borderWidth: 1,
                borderColor: colors.border,
                maxHeight: 150,
                overflow: "hidden",
              }}
            >
              {filteredStores.slice(0, 5).map((store) => (
                <Pressable
                  key={store.id}
                  onPress={() => handleSelectStore(store)}
                  style={({ pressed }) => [
                    {
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      borderBottomWidth: 0.5,
                      borderBottomColor: colors.border,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <Text className="text-foreground" style={{ fontSize: 14 }}>
                    {store.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        {/* Item Name Input */}
        <View style={{ marginBottom: 20 }}>
          <Text className="text-muted" style={{ fontSize: 13, marginBottom: 6, marginLeft: 4 }}>
            商品名
          </Text>
          <TextInput
            ref={itemRef}
            value={itemName}
            onChangeText={setItemName}
            placeholder="例: 牛乳、ビール"
            placeholderTextColor={colors.muted + "60"}
            returnKeyType="done"
            style={{
              backgroundColor: colors.surface,
              borderRadius: 14,
              paddingHorizontal: 16,
              paddingVertical: 12,
              fontSize: 16,
              color: colors.foreground,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          />
        </View>

        {/* Expense Type Toggle */}
        <View style={{ marginBottom: 20 }}>
          <Text className="text-muted" style={{ fontSize: 13, marginBottom: 8, marginLeft: 4 }}>
            用途
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {(
              [
                { key: "household", label: "🏠 家庭用", desc: "精算不要" },
                { key: "personal", label: "👤 個人用", desc: "精算対象" },
              ] as const
            ).map((opt) => {
              const isSelected = expenseType === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => {
                    setExpenseType(opt.key);
                    if (Platform.OS !== "web") {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: 14,
                    paddingHorizontal: 12,
                    borderRadius: 12,
                    backgroundColor: isSelected
                      ? opt.key === "household"
                        ? colors.success + "15"
                        : colors.primary + "15"
                      : colors.surface,
                    borderWidth: 2,
                    borderColor: isSelected
                      ? opt.key === "household"
                        ? colors.success
                        : colors.primary
                      : colors.border,
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: "700",
                      color: isSelected
                        ? opt.key === "household"
                          ? colors.success
                          : colors.primary
                        : colors.foreground,
                    }}
                  >
                    {opt.label}
                  </Text>
                  <Text
                    style={{
                      fontSize: 11,
                      color: colors.muted,
                      marginTop: 2,
                    }}
                  >
                    {opt.desc}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Continuous Mode */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: colors.surface,
            borderRadius: 12,
            paddingHorizontal: 16,
            paddingVertical: 12,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <View>
            <Text className="text-foreground font-medium" style={{ fontSize: 14 }}>
              連続入力モード
            </Text>
            <Text className="text-muted" style={{ fontSize: 11, marginTop: 2 }}>
              保存後も購入先と決済日を維持
            </Text>
          </View>
          <Switch
            value={continuousMode}
            onValueChange={handleContinuousModeToggle}
            trackColor={{ false: colors.border, true: colors.primary + "60" }}
            thumbColor={continuousMode ? colors.primary : colors.muted}
          />
        </View>

        {/* Save Button */}
        <Pressable
          onPress={handleSave}
          style={({ pressed }) => [
            {
              backgroundColor: colors.primary,
              borderRadius: 14,
              paddingVertical: 16,
              alignItems: "center",
              transform: [{ scale: pressed ? 0.97 : 1 }],
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          <Text style={{ color: "#FFFFFF", fontSize: 17, fontWeight: "700" }}>
            保存する
          </Text>
        </Pressable>

        {/* Success Toast */}
        {showSuccess && (
          <View
            style={{
              position: "absolute",
              bottom: 80,
              left: 0,
              right: 0,
              alignItems: "center",
            }}
          >
            <View
              style={{
                backgroundColor: colors.success,
                borderRadius: 20,
                paddingHorizontal: 20,
                paddingVertical: 10,
              }}
            >
              <Text style={{ color: "#FFFFFF", fontSize: 14, fontWeight: "600" }}>
                ✓ 保存しました
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
