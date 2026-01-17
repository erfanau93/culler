import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  Linking,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, DispositionColors } from "@/constants/theme";
import {
  getLeads,
  updateLead,
  getTimeline,
  addTimelineEvent,
} from "@/lib/storage";
import type { Lead, TimelineEvent, DispositionType } from "@/types";

interface LeadProfileScreenProps {
  route: { params: { leadId: string } };
  navigation: any;
}

const dispositionLabels: Record<DispositionType, string> = {
  not_answered: "No Answer",
  not_interested: "Not Interested",
  follow_up: "Follow Up",
  call_back: "Call Back",
  meeting_booked: "Meeting Booked",
  won: "Won",
  dnc: "DNC",
};

export default function LeadProfileScreen({
  route,
  navigation,
}: LeadProfileScreenProps) {
  const { leadId } = route.params;
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  const [lead, setLead] = useState<Lead | null>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [newNote, setNewNote] = useState("");
  const [showNoteInput, setShowNoteInput] = useState(false);

  const loadData = useCallback(async () => {
    const allLeads = await getLeads();
    const foundLead = allLeads.find((l) => l.id === leadId);
    setLead(foundLead || null);

    if (foundLead) {
      const events = await getTimeline(foundLead.id);
      setTimeline(events);
    }
  }, [leadId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCall = async () => {
    if (!lead) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (Platform.OS !== "web") {
      const phoneUrl = `tel:${lead.phone}`;
      const canOpen = await Linking.canOpenURL(phoneUrl);
      if (canOpen) {
        await Linking.openURL(phoneUrl);
      }
    }
  };

  const handleSMS = async () => {
    if (!lead) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (Platform.OS !== "web") {
      const smsUrl = `sms:${lead.phone}`;
      const canOpen = await Linking.canOpenURL(smsUrl);
      if (canOpen) {
        await Linking.openURL(smsUrl);
      }
    }
  };

  const handleEmail = async () => {
    if (!lead?.email) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (Platform.OS !== "web") {
      const emailUrl = `mailto:${lead.email}`;
      const canOpen = await Linking.canOpenURL(emailUrl);
      if (canOpen) {
        await Linking.openURL(emailUrl);
      }
    }
  };

  const handleAddNote = async () => {
    if (!lead || !newNote.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    await addTimelineEvent({
      leadId: lead.id,
      type: "note",
      data: { content: newNote.trim() },
    });

    await updateLead(lead.id, {
      notes: newNote.trim(),
    });

    setNewNote("");
    setShowNoteInput(false);
    loadData();
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getTimelineIcon = (
    type: TimelineEvent["type"]
  ): keyof typeof Feather.glyphMap => {
    switch (type) {
      case "call":
        return "phone";
      case "sms":
        return "message-square";
      case "email":
        return "mail";
      case "note":
        return "edit-3";
      default:
        return "activity";
    }
  };

  const getTimelineColor = (type: TimelineEvent["type"]) => {
    switch (type) {
      case "call":
        return theme.primary;
      case "sms":
        return DispositionColors.callBack;
      case "email":
        return DispositionColors.meetingBooked;
      case "note":
        return DispositionColors.followUp;
      default:
        return theme.textSecondary;
    }
  };

  if (!lead) {
    return (
      <ThemedView style={[styles.container, { paddingTop: headerHeight }]}>
        <View style={styles.loadingContainer}>
          <ThemedText>Loading lead...</ThemedText>
        </View>
      </ThemedView>
    );
  }

  const fullName = `${lead.firstName} ${lead.lastName}`.trim();

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: headerHeight + Spacing.xl,
            paddingBottom: insets.bottom + Spacing.xl,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.profileCard, { backgroundColor: theme.surface }]}>
          <View style={styles.profileHeader}>
            <View
              style={[
                styles.avatar,
                { backgroundColor: `${theme.primary}20` },
              ]}
            >
              <ThemedText type="h2" style={{ color: theme.primary }}>
                {lead.firstName.charAt(0).toUpperCase()}
              </ThemedText>
            </View>
            <View style={styles.profileInfo}>
              <ThemedText type="h3" numberOfLines={1}>
                {fullName}
              </ThemedText>
              <StatusBadge status={lead.status} size="medium" />
            </View>
          </View>

          <View style={styles.contactDetails}>
            <View style={styles.contactRow}>
              <Feather name="phone" size={16} color={theme.textSecondary} />
              <ThemedText style={{ color: theme.textSecondary }}>
                {lead.phone}
              </ThemedText>
            </View>
            {lead.email ? (
              <View style={styles.contactRow}>
                <Feather name="mail" size={16} color={theme.textSecondary} />
                <ThemedText style={{ color: theme.textSecondary }}>
                  {lead.email}
                </ThemedText>
              </View>
            ) : null}
            {lead.company ? (
              <View style={styles.contactRow}>
                <Feather
                  name="briefcase"
                  size={16}
                  color={theme.textSecondary}
                />
                <ThemedText style={{ color: theme.textSecondary }}>
                  {lead.company}
                </ThemedText>
              </View>
            ) : null}
          </View>

          <View style={styles.actionButtons}>
            <Pressable
              style={[styles.actionButton, { backgroundColor: theme.primary }]}
              onPress={handleCall}
            >
              <Feather name="phone" size={20} color="#000000" />
              <ThemedText style={[styles.actionButtonText, { color: "#000000" }]}>
                Call
              </ThemedText>
            </Pressable>
            <Pressable
              style={[
                styles.actionButton,
                { backgroundColor: theme.surfaceVariant },
              ]}
              onPress={handleSMS}
            >
              <Feather name="message-square" size={20} color={theme.text} />
              <ThemedText style={styles.actionButtonText}>SMS</ThemedText>
            </Pressable>
            <Pressable
              style={[
                styles.actionButton,
                {
                  backgroundColor: theme.surfaceVariant,
                  opacity: lead.email ? 1 : 0.5,
                },
              ]}
              onPress={handleEmail}
              disabled={!lead.email}
            >
              <Feather name="mail" size={20} color={theme.text} />
              <ThemedText style={styles.actionButtonText}>Email</ThemedText>
            </Pressable>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={[styles.statItem, { backgroundColor: theme.surface }]}>
            <ThemedText type="h4">{lead.callCount}</ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              Calls
            </ThemedText>
          </View>
          <View style={[styles.statItem, { backgroundColor: theme.surface }]}>
            <ThemedText type="h4">
              {lead.lastCalledAt
                ? new Date(lead.lastCalledAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })
                : "Never"}
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              Last Called
            </ThemedText>
          </View>
        </View>

        <View style={styles.timelineSection}>
          <View style={styles.timelineHeader}>
            <ThemedText type="h4">Timeline</ThemedText>
            <Pressable
              onPress={() => setShowNoteInput(!showNoteInput)}
              style={[styles.addNoteButton, { backgroundColor: theme.surface }]}
            >
              <Feather name="plus" size={16} color={theme.primary} />
              <ThemedText type="small" style={{ color: theme.primary }}>
                Add Note
              </ThemedText>
            </Pressable>
          </View>

          {showNoteInput ? (
            <View style={styles.noteInputContainer}>
              <TextInput
                style={[
                  styles.noteInput,
                  {
                    backgroundColor: theme.surfaceVariant,
                    color: theme.text,
                    borderColor: theme.border,
                  },
                ]}
                placeholder="Add a note..."
                placeholderTextColor={theme.textSecondary}
                value={newNote}
                onChangeText={setNewNote}
                multiline
                autoFocus
              />
              <View style={styles.noteActions}>
                <Pressable onPress={() => setShowNoteInput(false)}>
                  <ThemedText
                    type="small"
                    style={{ color: theme.textSecondary }}
                  >
                    Cancel
                  </ThemedText>
                </Pressable>
                <Button onPress={handleAddNote} style={styles.saveNoteButton}>
                  Save
                </Button>
              </View>
            </View>
          ) : null}

          {timeline.length === 0 ? (
            <View style={styles.emptyTimeline}>
              <Feather name="inbox" size={32} color={theme.textSecondary} />
              <ThemedText
                type="small"
                style={{ color: theme.textSecondary, marginTop: Spacing.sm }}
              >
                No activity yet
              </ThemedText>
            </View>
          ) : (
            <View style={styles.timelineList}>
              {timeline.map((event, index) => (
                <View key={event.id} style={styles.timelineItem}>
                  <View style={styles.timelineLeft}>
                    <View
                      style={[
                        styles.timelineIconContainer,
                        { backgroundColor: `${getTimelineColor(event.type)}20` },
                      ]}
                    >
                      <Feather
                        name={getTimelineIcon(event.type)}
                        size={14}
                        color={getTimelineColor(event.type)}
                      />
                    </View>
                    {index < timeline.length - 1 ? (
                      <View
                        style={[
                          styles.timelineLine,
                          { backgroundColor: theme.border },
                        ]}
                      />
                    ) : null}
                  </View>
                  <View style={styles.timelineContent}>
                    <View style={styles.timelineEventHeader}>
                      <ThemedText type="small" style={{ fontWeight: "600" }}>
                        {event.type === "call"
                          ? event.data.disposition
                            ? dispositionLabels[event.data.disposition]
                            : "Call"
                          : event.type === "note"
                            ? "Note"
                            : event.type === "sms"
                              ? "SMS Sent"
                              : "Email"}
                      </ThemedText>
                      <ThemedText
                        type="small"
                        style={{ color: theme.textSecondary }}
                      >
                        {formatDate(event.createdAt)}
                      </ThemedText>
                    </View>
                    {event.type === "call" && event.data.duration ? (
                      <ThemedText
                        type="small"
                        style={{ color: theme.textSecondary }}
                      >
                        Duration: {formatDuration(event.data.duration)}
                      </ThemedText>
                    ) : null}
                    {event.data.content ? (
                      <ThemedText
                        type="small"
                        style={{ color: theme.textSecondary, marginTop: 4 }}
                      >
                        {event.data.content}
                      </ThemedText>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.lg,
  },
  profileCard: {
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  profileInfo: {
    flex: 1,
    gap: Spacing.xs,
  },
  contactDetails: {
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  actionButtons: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  actionButtonText: {
    fontWeight: "600",
  },
  statsRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  statItem: {
    flex: 1,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
  timelineSection: {
    gap: Spacing.md,
  },
  timelineHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  addNoteButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  noteInputContainer: {
    gap: Spacing.sm,
  },
  noteInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    minHeight: 80,
    fontSize: 16,
    textAlignVertical: "top",
  },
  noteActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: Spacing.lg,
  },
  saveNoteButton: {
    paddingHorizontal: Spacing.xl,
  },
  emptyTimeline: {
    alignItems: "center",
    paddingVertical: Spacing["3xl"],
  },
  timelineList: {
    gap: 0,
  },
  timelineItem: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  timelineLeft: {
    alignItems: "center",
    width: 32,
  },
  timelineIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  timelineLine: {
    width: 2,
    flex: 1,
    marginVertical: 4,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: Spacing.lg,
  },
  timelineEventHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
