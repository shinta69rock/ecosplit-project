import React, {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import type {
  AppState,
  Transaction,
  FixedCost,
  Settlement,
  AppSettings,
  Store,
  ExpenseType,
} from "./types";
import { DEFAULT_STATE } from "./types";
import { loadState, saveState } from "./storage";
import { classifyDescription } from "./category-classifier";

// ===== Actions =====

type Action =
  | { type: "LOAD_STATE"; payload: AppState }
  | {
      type: "ADD_TRANSACTION";
      payload: {
        amount: number;
        storeName: string;
        itemName: string;
        expenseType: ExpenseType;
        date: string;
      };
    }
  | { type: "DELETE_TRANSACTION"; payload: string }
  | { type: "TOGGLE_SETTLED"; payload: string }
  | { type: "SETTLE_ALL" }
  | { type: "ADD_SETTLEMENT"; payload: Settlement }
  | { type: "UPDATE_SETTINGS"; payload: Partial<AppSettings> }
  | { type: "ADD_STORE"; payload: Omit<Store, "id"> }
  | { type: "DELETE_STORE"; payload: string }
  | { type: "ADD_FIXED_COST"; payload: Omit<FixedCost, "id"> }
  | { type: "DELETE_FIXED_COST"; payload: string }
  | { type: "RESET_DATA" };

// ===== Reducer =====

function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "LOAD_STATE":
      return action.payload;

    case "ADD_TRANSACTION": {
      const { amount, storeName, itemName, expenseType, date } = action.payload;
      // Classify based on both storeName and itemName
      const classifyText = `${storeName} ${itemName}`.trim();
      const categoryId = classifyDescription(classifyText, state.categories);
      const newTransaction: Transaction = {
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        amount,
        storeName,
        itemName,
        categoryId,
        expenseType,
        isSettled: expenseType === "household", // 家庭用は精算不要
        date,
        createdAt: new Date().toISOString(),
      };
      return {
        ...state,
        transactions: [newTransaction, ...state.transactions],
      };
    }

    case "DELETE_TRANSACTION":
      return {
        ...state,
        transactions: state.transactions.filter((t) => t.id !== action.payload),
      };

    case "TOGGLE_SETTLED":
      return {
        ...state,
        transactions: state.transactions.map((t) =>
          t.id === action.payload && t.expenseType === "personal"
            ? { ...t, isSettled: !t.isSettled }
            : t
        ),
      };

    case "SETTLE_ALL":
      return {
        ...state,
        transactions: state.transactions.map((t) =>
          t.expenseType === "personal" && !t.isSettled
            ? { ...t, isSettled: true }
            : t
        ),
      };

    case "ADD_SETTLEMENT":
      return {
        ...state,
        settlements: [action.payload, ...state.settlements],
      };

    case "UPDATE_SETTINGS":
      return {
        ...state,
        settings: { ...state.settings, ...action.payload },
      };

    case "ADD_STORE": {
      const newStore: Store = {
        ...action.payload,
        id: `store_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      };
      return {
        ...state,
        stores: [...state.stores, newStore],
      };
    }

    case "DELETE_STORE":
      return {
        ...state,
        stores: state.stores.filter((s) => s.id !== action.payload),
      };

    case "ADD_FIXED_COST": {
      const newFixedCost: FixedCost = {
        ...action.payload,
        id: `fc_${Date.now()}`,
      };
      return {
        ...state,
        fixedCosts: [...state.fixedCosts, newFixedCost],
      };
    }

    case "DELETE_FIXED_COST":
      return {
        ...state,
        fixedCosts: state.fixedCosts.filter((fc) => fc.id !== action.payload),
      };

    case "RESET_DATA":
      return DEFAULT_STATE;

    default:
      return state;
  }
}

// ===== Context =====

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  isLoading: boolean;
  addTransaction: (tx: {
    amount: number;
    storeName: string;
    itemName: string;
    expenseType: ExpenseType;
    date: string;
  }) => void;
  deleteTransaction: (id: string) => void;
  toggleSettled: (id: string) => void;
  settleAll: () => void;
  addSettlement: (settlement: Settlement) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
  addStore: (store: Omit<Store, "id">) => void;
  deleteStore: (id: string) => void;
  resetData: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

// ===== Provider =====

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, DEFAULT_STATE);
  const [isLoading, setIsLoading] = React.useState(true);

  // Load state from AsyncStorage on mount
  useEffect(() => {
    loadState().then((loaded) => {
      dispatch({ type: "LOAD_STATE", payload: loaded });
      setIsLoading(false);
    });
  }, []);

  // Save state to AsyncStorage on every change (skip initial load)
  useEffect(() => {
    if (!isLoading) {
      saveState(state);
    }
  }, [state, isLoading]);

  const addTransaction = useCallback(
    (tx: {
      amount: number;
      storeName: string;
      itemName: string;
      expenseType: ExpenseType;
      date: string;
    }) => {
      dispatch({ type: "ADD_TRANSACTION", payload: tx });
    },
    []
  );

  const deleteTransaction = useCallback((id: string) => {
    dispatch({ type: "DELETE_TRANSACTION", payload: id });
  }, []);

  const toggleSettled = useCallback((id: string) => {
    dispatch({ type: "TOGGLE_SETTLED", payload: id });
  }, []);

  const settleAll = useCallback(() => {
    dispatch({ type: "SETTLE_ALL" });
  }, []);

  const addSettlement = useCallback((settlement: Settlement) => {
    dispatch({ type: "ADD_SETTLEMENT", payload: settlement });
  }, []);

  const updateSettings = useCallback((settings: Partial<AppSettings>) => {
    dispatch({ type: "UPDATE_SETTINGS", payload: settings });
  }, []);

  const addStore = useCallback((store: Omit<Store, "id">) => {
    dispatch({ type: "ADD_STORE", payload: store });
  }, []);

  const deleteStore = useCallback((id: string) => {
    dispatch({ type: "DELETE_STORE", payload: id });
  }, []);

  const resetData = useCallback(() => {
    dispatch({ type: "RESET_DATA" });
  }, []);

  return (
    <AppContext.Provider
      value={{
        state,
        dispatch,
        isLoading,
        addTransaction,
        deleteTransaction,
        toggleSettled,
        settleAll,
        addSettlement,
        updateSettings,
        addStore,
        deleteStore,
        resetData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

// ===== Hook =====

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
