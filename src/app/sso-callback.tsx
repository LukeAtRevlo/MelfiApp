import { router } from "expo-router";
import { useEffect } from "react";

import { useInApp } from "@/lib/auth";

/**
 * Where Apple, Google and Microsoft sign-in hand back to the app (Clerk's default redirect path).
 * The sign-in screen that started it decides where to go next, so this just steps back to it.
 * Opened any other way (no screen to go back to), it goes to the diary or the walkthrough.
 */
export default function SSOCallback() {
  const inApp = useInApp();

  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace(inApp ? "/" : "/onboarding");
  }, [inApp]);

  return null;
}
