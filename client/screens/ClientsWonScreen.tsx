import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Pressable,
  Linking,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { getLeadsByStatus } from "@/lib/storage";
import type { Lead } from "@/types";

interface ClientsWonScreenProps {
  navigation: any;
}

export default function ClientsWonScreen({ navigation }: ClientsWonScreenProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [clients, setClients] = useState<Lead[]>([]);

  const loadClients = useCallback(async () => {
    const wonLeads = await getLeadsByStatus("won");
    setClients(wonLeads.sort((a, b) => (b.lastCalledAt || 0) - (a.lastCalledAt || 0)));
  }, []);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", loadClients);
    return unsubscribe;
  }, [navigation, loadClients]);

  const handleCall = async (phone: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (Platform.OS !== "web") {
      const phoneUrl = `tel:${phone}`;
      const canOpen = await Linking.canOpenURL(phoneUrl);
      if (canOpen) {
        await Linking.openURL(phoneUrl);
      }
    }
  };

  const handleViewProfile = (leadId: string) => {
    navigation.navigate("LeadProfile", { leadId });
  };

  const formatDate = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
  };

  const renderClient = ({ item }: { item: Lead }) => (
    <Pressable
      style={[styles.clientCard, { backgroundColor: theme.surface }]}
      onPress={() => handleViewProfile(item.id)}
    >
      <View style={styles.clientMain}>
        <View style={styles.avatar}>
          <ThemedText type="h4" style={{ color: theme.primary }}>
            {item.firstName.charAt(0)}
            {item.lastName.charAt(0)}
          </ThemedText>
        </View>
        <View style={styles.clientInfo}>
          <ThemedText type="body" style={{ fontWeight: "600" }}>
            {item.firstName} {item.lastName}
          </ThemedText>
          {item.company ? (
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {item.company}
            </ThemedText>
          ) : null}
          <View style={styles.metaRow}>
            <Feather name="check-circle" size={12} color={theme.success} />
            <ThemedText type="small" style={{ color: theme.success }}>
              Won {item.lastCalledAt ? formatDate(item.lastCalledAt) : ""}
            </ThemedText>
          </View>
        </View>
      </View>
      <View style={styles.actions}>
        <Pressable
          style={[styles.actionButton, { backgroundColor: theme.primary }]}
          onPress={() => handleCall(item.phone)}
        >
          <Feather name="phone" size={18} color="#000" />
        </Pressable>
      </View>
    </Pressable>
  );

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color={theme.text} />
        </Pressable>
        <ThemedText type="h3">Clients Won</ThemedText>
        <View style={styles.countBadge}>
          <ThemedText type="small" style={{ color: theme.primary }}>
            {clients.length}
          </ThemedText>
        </View>
      </View>

      {clients.length > 0 ? (
        <FlatList
          data={clients}
          keyExtractor={(item) => item.id}
          renderItem={renderClient}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <EmptyState
          icon="award"
          title="No clients won yet"
          message="Closed deals will appear here"
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  backButton: {
    padding: Spacing.xs,
  },
  countBadge: {
    marginLeft: "auto",
  },
  list: {
    gap: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  clientCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  clientMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(0, 217, 255, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  clientInfo: {
    flex: 1,
    gap: 2,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
