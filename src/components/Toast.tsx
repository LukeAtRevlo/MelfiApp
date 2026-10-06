import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Pressable, Text, View } from "react-native";
import Animated, { FadeInDown, FadeOutDown, ReduceMotion } from "react-native-reanimated";

import { useTabBarInset } from "@/components/FloatingTabBar";
import { motion, shadows, space } from "@/theme";

type ToastInput = {
  /** One short sentence, e.g. "Booked Thu 10:00 with Alex" */
  message: string;
  /** One quick way back, e.g. Undo */
  action?: { label: string; onPress: () => void };
};

type Toast = ToastInput & { id: number };

const ToastContext = createContext<((toast: ToastInput) => void) | null>(null);

/** How long a toast stays: a little longer when there's something to tap */
const SHOW_MS = 4000;
const SHOW_WITH_ACTION_MS = 6000;

const entering = FadeInDown.duration(motion.duration.ui).reduceMotion(ReduceMotion.System);
const exiting = FadeOutDown.duration(motion.duration.ui).reduceMotion(ReduceMotion.System);

/**
 * A short message after something happens, floating above the tab bar, with at most one action.
 * Dark like the main insight card: paper text, the action in yellow. Read out by screen readers.
 */
function ToastView({ toast, onDone }: { toast: Toast; onDone: () => void }) {
  const bottom = useTabBarInset();

  return (
    <Animated.View
      entering={entering}
      exiting={exiting}
      pointerEvents="box-none"
      style={{ position: "absolute", left: space.xl, right: space.xl, bottom }}
    >
      <View
        accessibilityLiveRegion="polite"
        className="min-h-14 flex-row items-center gap-md rounded-card bg-ink px-lg py-md"
        style={shadows.lifted}
      >
        <Text className="flex-1 font-body text-body text-paper">{toast.message}</Text>
        {toast.action && (
          <Pressable
            onPress={() => {
              toast.action?.onPress();
              onDone();
            }}
            accessibilityRole="button"
            hitSlop={8}
            className="min-h-11 justify-center px-xs active:opacity-60"
          >
            <Text className="font-body-bold text-body text-yellow">{toast.action.label}</Text>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

/** Shows one toast at a time over the whole app. A new one replaces the last. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const nextId = useRef(0);

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    setToast(undefined);
  }, []);

  const show = useCallback(
    (input: ToastInput) => {
      clearTimeout(timer.current);
      nextId.current += 1;
      setToast({ ...input, id: nextId.current });
      AccessibilityInfo.announceForAccessibility(input.action ? `${input.message}. ${input.action.label} available` : input.message);
      timer.current = setTimeout(hide, input.action ? SHOW_WITH_ACTION_MS : SHOW_MS);
    },
    [hide],
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  const value = useMemo(() => show, [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && <ToastView key={toast.id} toast={toast} onDone={hide} />}
    </ToastContext.Provider>
  );
}

/** Show a toast: `showToast({ message, action })` */
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
