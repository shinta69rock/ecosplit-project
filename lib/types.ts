// ===== Data Models =====

export interface User {
  id: string; // "user1" = 自分, "household" = 家庭
  name: string;
}

/** 購入先（店舗）マスター */
export interface Store {
  id: string;
  name: string;
  defaultCategoryId?: string; // 購入先に紐づくデフォルトカテゴリ
}

/** 支出の用途区分 */
export type ExpenseType = "personal" | "household";

export interface Transaction {
  id: string;
  amount: number;
  storeName: string; // 購入先名
  itemName: string; // 商品名
  categoryId: string;
  expenseType: ExpenseType; // 個人用 or 家庭用
  isSettled: boolean; // 精算済みか（個人用のみ対象）
  date: string; // ISO string
  createdAt: string; // ISO string
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  patterns: string[]; // regex patterns for auto-classification
}

export interface FixedCost {
  id: string;
  amount: number;
  description: string;
  startDate: string;
  endDate?: string;
  isActive: boolean;
}

export interface Settlement {
  id: string;
  periodMonth: string; // "2026-03" format
  totalAmount: number;
  transactionIds: string[]; // 精算対象のtransaction IDs
  settledAt: string; // ISO string
}

/** お酒代予算設定 */
export interface AlcoholBudget {
  monthlyLimit: number; // 月間上限（デフォルト3000円）
  enabled: boolean;
}

export interface AppSettings {
  userName: string; // 自分の名前
  cardName: string; // カード名
  closingDay: number; // 1-28, 0 = month end
  continuousInputMode: boolean;
  alcoholBudget: AlcoholBudget;
  pairingId?: string;
}

export interface AppState {
  settings: AppSettings;
  transactions: Transaction[];
  categories: Category[];
  stores: Store[]; // 登録済み購入先
  fixedCosts: FixedCost[];
  settlements: Settlement[];
}

// ===== Default Values =====

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "food", name: "食費", icon: "🍙", patterns: ["スーパー", "マーケット", "食品", "肉", "魚", "野菜", "果物"] },
  { id: "eating_out", name: "外食", icon: "🍽️", patterns: ["レストラン", "カフェ", "居酒屋", "ラーメン", "寿司", "焼肉", "ランチ", "ディナー"] },
  { id: "convenience", name: "コンビニ", icon: "🏪", patterns: ["コンビニ", "セブン", "ファミマ", "ローソン", "ミニストップ"] },
  { id: "daily", name: "日用品", icon: "🧴", patterns: ["日用品", "ドラッグ", "薬局", "洗剤", "シャンプー", "トイレ", "ティッシュ"] },
  { id: "transport", name: "交通費", icon: "🚃", patterns: ["電車", "バス", "タクシー", "交通", "駐車", "ガソリン", "Suica", "PASMO"] },
  { id: "utility", name: "光熱費", icon: "💡", patterns: ["電気", "ガス", "水道", "光熱", "電力", "ガス代"] },
  { id: "rent", name: "家賃", icon: "🏠", patterns: ["家賃", "賃料", "管理費"] },
  { id: "entertainment", name: "娯楽", icon: "🎮", patterns: ["映画", "ゲーム", "本", "漫画", "Netflix", "サブスク", "趣味"] },
  { id: "medical", name: "医療", icon: "🏥", patterns: ["病院", "医療", "薬", "クリニック", "歯医者", "処方"] },
  { id: "alcohol", name: "お酒", icon: "🍺", patterns: ["酒", "ビール", "ワイン", "日本酒", "焼酎", "ウイスキー", "チューハイ", "ハイボール", "サワー", "カクテル"] },
  { id: "other", name: "その他", icon: "📦", patterns: [] },
];

export const DEFAULT_STORES: Store[] = [];

export const DEFAULT_SETTINGS: AppSettings = {
  userName: "自分",
  cardName: "ANA VISA ゴールド",
  closingDay: 0, // month end
  continuousInputMode: false,
  alcoholBudget: {
    monthlyLimit: 3000,
    enabled: true,
  },
};

export const DEFAULT_STATE: AppState = {
  settings: DEFAULT_SETTINGS,
  transactions: [],
  categories: DEFAULT_CATEGORIES,
  stores: DEFAULT_STORES,
  fixedCosts: [],
  settlements: [],
};
