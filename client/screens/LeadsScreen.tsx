import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { LeadCard } from "@/components/LeadCard";
import { FAB } from "@/components/FAB";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { getLeads, getCampaigns, updateLead } from "@/lib/storage";
import type { Lead, Campaign } from "@/types";

interface LeadsScreenProps {
  navigation: any;
}

export default function LeadsScreen({ navigation }: LeadsScreenProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [showCampaignPicker, setShowCampaignPicker] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    const allCampaigns = await getCampaigns();
    setCampaigns(allCampaigns);

    const allLeads = await getLeads();
    setLeads(allLeads);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", loadData);
    return unsubscribe;
  }, [navigation, loadData]);

  const filteredLeads = leads.filter((lead) => {
    const matchesCampaign =
      !selectedCampaign || lead.campaignId === selectedCampaign;
    const matchesSearch =
      !searchQuery ||
      `${lead.firstName} ${lead.lastName}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      lead.phone.includes(searchQuery) ||
      (lead.company?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    return matchesCampaign && matchesSearch;
  });

  const handleLeadPress = (lead: Lead) => {
    navigation.navigate("LeadProfile", { leadId: lead.id });
  };

  const handleDNC = async (lead: Lead) => {
    await updateLead(lead.id, { status: "dnc" });
    loadData();
  };

  const selectedCampaignName =
    campaigns.find((c) => c.id === selectedCampaign)?.name || "All Campaigns";

  const renderItem = ({ item }: { item: Lead }) => (
    <LeadCard
      lead={item}
      onPress={() => handleLeadPress(item)}
      onSwipeRight={() => handleDNC(item)}
      compact
    />
  );

  return (
    <ThemedView style={styles.container}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + Spacing.lg,
            backgroundColor: theme.backgroundRoot,
          },
        ]}
      >
        <View style={styles.searchRow}>
          <View
            style={[
              styles.searchContainer,
              { backgroundColor: theme.surfaceVariant },
            ]}
          >
            <Feather name="search" size={18} color={theme.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder="Search leads..."
              placeholderTextColor={theme.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery ? (
              <Pressable onPress={() => setSearchQuery("")}>
                <Feather name="x" size={18} color={theme.textSecondary} />
              </Pressable>
            ) : null}
          </View>
        </View>

        <Pressable
          style={[styles.campaignSelector, { backgroundColor: theme.surface }]}
          onPress={() => setShowCampaignPicker(!showCampaignPicker)}
        >
          <Feather name="folder" size={16} color={theme.primary} />
          <ThemedText type="small" style={{ flex: 1 }}>
            {selectedCampaignName}
          </ThemedText>
          <Feather
            name={showCampaignPicker ? "chevron-up" : "chevron-down"}
            size={16}
            color={theme.textSecondary}
          />
        </Pressable>

        {showCampaignPicker ? (
          <View
            style={[
              styles.campaignPickerDropdown,
              { backgroundColor: theme.surface },
            ]}
          >
            <Pressable
              style={[
                styles.campaignOption,
                !selectedCampaign && styles.campaignOptionSelected,
              ]}
              onPress={() => {
                setSelectedCampaign(null);
                setShowCampaignPicker(false);
              }}
            >
              <ThemedText
                type="small"
                style={!selectedCampaign ? { color: theme.primary } : undefined}
              >
                All Campaigns
              </ThemedText>
            </Pressable>
            {campaigns.map((campaign) => (
              <Pressable
                key={campaign.id}
                style={[
                  styles.campaignOption,
                  selectedCampaign === campaign.id &&
                    styles.campaignOptionSelected,
                ]}
                onPress={() => {
                  setSelectedCampaign(campaign.id);
                  setShowCampaignPicker(false);
                }}
              >
                <ThemedText
                  type="small"
                  style={
                    selectedCampaign === campaign.id
                      ? { color: theme.primary }
                      : undefined
                  }
                >
                  {campaign.name}
                </ThemedText>
                <ThemedText
                  type="small"
                  style={{ color: theme.textSecondary }}
                >
                  {campaign.leadCount} leads
                </ThemedText>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <FlatList
        data={filteredLeads}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: tabBarHeight + Spacing["4xl"] },
        ]}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <EmptyState
            icon="users"
            title={isLoading ? "Loading..." : "No leads found"}
            message={
              isLoading
                ? "Fetching your leads..."
                : campaigns.length === 0
                  ? "Import a campaign to get started"
                  : "Try adjusting your search or filters"
            }
            actionLabel={campaigns.length === 0 ? "Import Campaign" : undefined}
            onAction={
              campaigns.length === 0
                ? () => navigation.navigate("CampaignSetup")
                : undefined
            }
          />
        }
      />

      <FAB
        icon="upload"
        onPress={() => navigation.navigate("CampaignSetup")}
        style={[styles.fab, { bottom: tabBarHeight + Spacing.lg }]}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
    zIndex: 10,
  },
  searchRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  searchContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    height: 44,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  campaignSelector: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
  },
  campaignPickerDropdown: {
    borderRadius: BorderRadius.sm,
    overflow: "hidden",
  },
  campaignOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.md,
  },
  campaignOptionSelected: {
    opacity: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    flexGrow: 1,
  },
  separator: {
    height: Spacing.sm,
  },
  fab: {
    position: "absolute",
    right: Spacing.lg,
  },
});
