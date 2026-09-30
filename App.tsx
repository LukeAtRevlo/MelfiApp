import "./global.css";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <View className="flex-1 items-center justify-center bg-slate-50 px-6">
      <Text className="text-3xl font-bold text-slate-900">MelfiApp</Text>
      <Text className="mt-2 text-center text-base text-slate-500">
        React Native + Tailwind (NativeWind) is ready to go.
      </Text>

      <Pressable
        onPress={() => setCount((c) => c + 1)}
        className="mt-8 rounded-2xl bg-indigo-600 px-6 py-3 active:bg-indigo-700"
      >
        <Text className="text-lg font-semibold text-white">
          Tapped {count} {count === 1 ? "time" : "times"}
        </Text>
      </Pressable>

      <StatusBar style="auto" />
    </View>
  );
}
