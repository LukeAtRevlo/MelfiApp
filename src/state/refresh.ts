import { useCallback, useState } from "react";

import { useClients } from "@/state/clients";
import { useSchedule } from "@/state/schedule";
import { useSessions } from "@/state/sessions";

/**
 * Pull to refresh: loads the schedule, sessions and clients from the server again, e.g. to pick up a
 * booking made on the web. `refreshing` is true until all three are back.
 */
export function usePullToRefresh() {
  const { reload: reloadSchedule } = useSchedule();
  const { refresh: refreshSessions } = useSessions();
  const { reload: reloadClients } = useClients();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([reloadSchedule(), refreshSessions(), reloadClients()]);
    } finally {
      setRefreshing(false);
    }
  }, [reloadSchedule, refreshSessions, reloadClients]);

  return { refreshing, onRefresh };
}
