import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/Avatar";
import { ListRow } from "@/components/ListRow";
import { SearchField } from "@/components/SearchField";
import { clients, type Client } from "@/data/clients";

type ClientPickerProps = {
  value?: Client;
  onChange: (client: Client | undefined) => void;
};

/** How many matches to list at once; searching narrows it down */
const MAX_MATCHES = 5;

/** Search and pick one client. Once picked, shows them with a way to change. */
export function ClientPicker({ value, onChange }: ClientPickerProps) {
  const [query, setQuery] = useState("");

  if (value) {
    return (
      <View className="min-h-16 flex-row items-center gap-md rounded-card border border-ink-line bg-white px-lg py-md">
        <Avatar name={value.name} />
        <Text className="flex-1 font-body-bold text-body text-ink">{value.name}</Text>
        <Pressable
          onPress={() => onChange(undefined)}
          accessibilityRole="button"
          accessibilityLabel={`Change client, ${value.name} chosen`}
          className="min-h-11 justify-center px-sm active:opacity-60"
        >
          <Text className="font-body-bold text-body text-ink">Change</Text>
        </Pressable>
      </View>
    );
  }

  const search = query.trim().toLowerCase();
  const matches = clients
    .filter((client) => client.name.toLowerCase().includes(search))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, MAX_MATCHES);

  return (
    <View>
      <SearchField value={query} onChange={setQuery} placeholder="Search clients" />
      {matches.length > 0 ? (
        <View className="mt-md overflow-hidden rounded-card border border-ink-line bg-white">
          {matches.map((client, i) => (
            <ListRow
              key={client.id}
              leading={<Avatar name={client.name} />}
              title={client.name}
              onPress={() => onChange(client)}
              accessibilityLabel={`Choose ${client.name}`}
              last={i === matches.length - 1}
            />
          ))}
        </View>
      ) : (
        <Text className="mt-md font-body text-body text-ink-muted">No one called “{query.trim()}”.</Text>
      )}
    </View>
  );
}
