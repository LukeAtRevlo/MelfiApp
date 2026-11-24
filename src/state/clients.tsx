import { useAuth } from "@clerk/expo";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { ApiError, useApi } from "@/api/client";
import {
  createClient,
  deleteClient,
  getClientsWithNextSession,
  updateClient,
  type NewClient,
} from "@/api/clients";
import { accountReady } from "@/api/me";
import { clientFromApi, type Client } from "@/data/clients";

type ClientsContextValue = {
  /** Sorted by first name, as they're shown */
  clients: Client[];
  /** Find one by id; undefined if they're not (or no longer) here */
  clientById: (id: string | undefined) => Client | undefined;
  /** Throws an ApiError with a calm message if it can't */
  addClient: (client: NewClient) => Promise<Client>;
  editClient: (id: string, change: Partial<NewClient>) => Promise<Client>;
  /** Permanently erases the client and all their sessions on the server. Confirm first */
  eraseClient: (id: string) => Promise<void>;
  /** The first load has finished (or failed) */
  loaded: boolean;
  /** Why the list couldn't load, in calm words */
  problem?: string;
  /** Loads the list again, e.g. pull to refresh. Resolves once it's back */
  reload: () => Promise<void>;
};

const ClientsContext = createContext<ClientsContextValue | null>(null);

const byFirstName = (a: Client, b: Client) => a.name.localeCompare(b.name);

type ClientList = {
  owner?: string;
  loaded: boolean;
  clients: Client[];
  problem?: string;
};

const empty: ClientList = { loaded: false, clients: [] };

/**
 * The therapist's clients, from the backend. Privacy: held in memory only, never saved on the phone,
 * and never sent to an AI model.
 */
export function ClientsProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const api = useApi();

  // Tagged with the account they belong to, so one account's clients are never shown to another
  const [list, setList] = useState<ClientList>(empty);
  const mine = isSignedIn && list.owner === userId ? list : empty;
  const { clients, loaded, problem } = mine;
  const setClients = useCallback(
    (change: (current: Client[]) => Client[]) =>
      setList((l) => ({ ...l, clients: change(l.clients).sort(byFirstName) })),
    [],
  );

  const load = useCallback(
    (owner: string) => {
      return accountReady(api, owner)
        // With each client's next session, for bookings further ahead than the diary has loaded
        .then(() => getClientsWithNextSession(api))
        .then((records) =>
          setList({
            owner,
            loaded: true,
            clients: records.map(clientFromApi).sort(byFirstName),
          }),
        )
        .catch((e: unknown) =>
          setList({
            owner,
            loaded: true,
            clients: [],
            problem:
              e instanceof ApiError
                ? e.message
                : "We couldn't load your clients. Please try again.",
          }),
        );
    },
    [api],
  );

  useEffect(() => {
    if (isLoaded && isSignedIn && userId) load(userId);
  }, [isLoaded, isSignedIn, userId, load]);

  const reload = useCallback(async () => {
    if (userId) await load(userId);
  }, [userId, load]);

  const clientById = useCallback(
    (id: string | undefined) => clients.find((c) => c.id === id),
    [clients],
  );

  const addClient = useCallback(
    async (client: NewClient) => {
      const created = clientFromApi(await createClient(api, client));
      setClients((current) => [...current, created]);
      return created;
    },
    [api, setClients],
  );

  const editClient = useCallback(
    async (id: string, change: Partial<NewClient>) => {
      const updated = clientFromApi(await updateClient(api, id, change));
      // The reply has no next session, so keep the one already known
      setClients((current) => current.map((c) => (c.id === id ? { ...updated, serverNext: c.serverNext } : c)));
      return updated;
    },
    [api, setClients],
  );

  const eraseClient = useCallback(
    async (id: string) => {
      await deleteClient(api, id);
      setClients((current) => current.filter((c) => c.id !== id));
    },
    [api, setClients],
  );

  const value = useMemo(
    () => ({
      clients,
      clientById,
      addClient,
      editClient,
      eraseClient,
      loaded,
      problem,
      reload,
    }),
    [
      clients,
      clientById,
      addClient,
      editClient,
      eraseClient,
      loaded,
      problem,
      reload,
    ],
  );

  return (
    <ClientsContext.Provider value={value}>{children}</ClientsContext.Provider>
  );
}

export function useClients() {
  const context = useContext(ClientsContext);
  if (!context)
    throw new Error("useClients must be used inside ClientsProvider");
  return context;
}
