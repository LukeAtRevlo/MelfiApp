import { Text, View } from "react-native";

import { describePastDate, OUTCOME_LABEL, type PastSession } from "@/lib/clientHistory";
import { formatDuration } from "@/lib/dates";

/**
 * One previous session: the date, then the time, length and place. Ones that didn't happen are greyed,
 * with a plain word on the right ("Cancelled", "Did not attend"); attended ones need no label.
 */
export function PastSessionRow({ session, last }: { session: PastSession; last?: boolean }) {
  const missed = session.outcome !== "attended";
  const date = describePastDate(session.date);
  const detail = `${session.startsAt} · ${formatDuration(session.durationMinutes)} · ${session.where}`;
  const outcome = missed ? OUTCOME_LABEL[session.outcome as keyof typeof OUTCOME_LABEL] : undefined;

  return (
    <View
      accessible
      accessibilityLabel={`${date}, ${detail}${outcome ? `, ${outcome.toLowerCase()}` : ""}`}
      className={`min-h-14 flex-row items-center gap-md px-lg py-md ${last ? "" : "border-b border-ink-line"}`}
    >
      <View className="flex-1">
        <Text className={`font-body-bold text-body ${missed ? "text-ink-faint" : "text-ink"}`}>{date}</Text>
        <Text className="font-body text-caption text-ink-muted">{detail}</Text>
      </View>
      {outcome && <Text className="font-body text-caption text-ink-muted">{outcome}</Text>}
    </View>
  );
}
