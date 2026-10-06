import { router } from "expo-router";
import { useEffect } from "react";

import { useInApp } from "@/lib/auth";
import { useSubscription } from "@/state/subscription";

/**
 * Where Apple, Google and Microsoft sign-in hand back to the app (Clerk's default redirect path).
 * The sign-in screen that started it decides where to go next, so this just steps back to it.
 * Opened any other way (no screen to go back to), it goes to the diary, the paywall or the walkthrough.
 */
export default function SSOCallback() {
  const inApp = useInApp();
  const subscribed = useSubscription().status === "active";

  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace(!inApp ? "/onboarding" : subscribed ? "/" : "/subscribe");
  }, [inApp, subscribed]);

  return null;
}
