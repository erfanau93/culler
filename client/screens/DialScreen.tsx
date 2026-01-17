import React, { useState, useEffect, useCallback } from "react";
import { View, StyleSheet, Linking, Platform, TextInput, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { LeadCard } from "@/components/LeadCard";
import { CallButton } from "@/components/CallButton";
import { DispositionButton } from "@/components/DispositionButton";
import { EmptyState } from "@/components/EmptyState";
import { SMSTemplateModal } from "@/components/SMSTemplateModal";
import { EmailTemplateModal } from "@/components/EmailTemplateModal";
import { DateTimePickerModal } from "@/components/DateTimePickerModal";
import { QuickSMSModal } from "@/components/QuickSMSModal";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import {
  getCampaigns,
  getDialQueue,
  updateLead,
  saveCallLog,
  saveTask,
  updateSessionStats,
  getSessionStats,
  addTimelineEvent,
  getSettings,
} from "@/lib/storage";
import type { Lead, Campaign, DispositionType } from "@/types";

interface DialScreenProps {
  navigation: any;
}

export default function DialScreen({ navigation }: DialScreenProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [activeCampaign, setActiveCampaign] = useState<Campaign | null>(null);
  const [dialQueue, setDialQueue] = useState<Lead[]>([]);
  const [currentLead, setCurrentLead] = useState<Lead | null>(null);
  const [isCallActive, setIsCallActive] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [showDispositions, setShowDispositions] = useState(false);
  const [notes, setNotes] = useState("");
  const [callStartTime, setCallStartTime] = useState<number | null>(null);

  const [showSMSModal, setShowSMSModal] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showQuickSMS, setShowQuickSMS] = useState(false);
  const [pendingDisposition, setPendingDisposition] = useState<DispositionType | null>(null);
  const [lastDisposition, setLastDisposition] = useState<DispositionType | undefined>();
  const [processedLead, setProcessedLead] = useState<Lead | null>(null);

  const loadData = useCallback(async () => {
    const allCampaigns = await getCampaigns();
    setCampaigns(allCampaigns);

    const active = allCampaigns.find((c) => c.isActive) || allCampaigns[0];
    if (active) {
      setActiveCampaign(active);
      const queue = await getDialQueue(active.id);
      setDialQueue(queue);
      setCurrentLead(queue[0] || null);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", loadData);
    return unsubscribe;
  }, [navigation, loadData]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isCallActive) {
      interval = setInterval(() => {
        setCallDuration((d) => d + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isCallActive]);

  const handleCall = async () => {
    if (!currentLead) return;

    if (isCallActive) {
      setIsCallActive(false);
      setShowDispositions(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      setIsCallActive(true);
      setCallDuration(0);
      setCallStartTime(Date.now());
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

      const phoneUrl = `tel:${currentLead.phone}`;
      try {
        if (Platform.OS === "web") {
          window.open(phoneUrl, "_self");
        } else {
          const canOpen = await Linking.canOpenURL(phoneUrl);
          if (canOpen) {
            await Linking.openURL(phoneUrl);
          }
        }
      } catch (error) {
        console.log("Could not open phone URL:", error);
      }
    }
  };

  const handleDispositionPress = (disposition: DispositionType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    if (disposition === "meeting_booked" || disposition === "call_back") {
      setPendingDisposition(disposition);
      setShowDatePicker(true);
    } else {
      processDisposition(disposition);
    }
  };

  const handleDateConfirm = (date: Date) => {
    if (pendingDisposition) {
      processDisposition(pendingDisposition, date.getTime());
    }
    setPendingDisposition(null);
  };

  const processDisposition = async (disposition: DispositionType, scheduledTime?: number) => {
    if (!currentLead || !activeCampaign) return;

    const leadToProcess = currentLead;

    await updateLead(currentLead.id, {
      status: disposition,
      lastCalledAt: Date.now(),
      callCount: currentLead.callCount + 1,
      notes: notes || currentLead.notes,
    });

    await saveCallLog({
      leadId: currentLead.id,
      campaignId: activeCampaign.id,
      startedAt: callStartTime || Date.now(),
      endedAt: Date.now(),
      duration: callDuration,
      disposition,
      notes,
    });

    await addTimelineEvent({
      leadId: currentLead.id,
      type: "call",
      data: { disposition, duration: callDuration },
    });

    const stats = await getSessionStats();
    const updates: Partial<typeof stats> = {
      callsMade: stats.callsMade + 1,
      totalDuration: stats.totalDuration + callDuration,
    };

    if (disposition === "not_answered") {
      updates.notAnswered = stats.notAnswered + 1;
    } else {
      updates.connected = stats.connected + 1;
    }

    if (disposition === "meeting_booked") {
      updates.meetingsBooked = stats.meetingsBooked + 1;
    } else if (disposition === "won") {
      updates.won = stats.won + 1;
    }

    await updateSessionStats(updates);

    if (disposition === "call_back" || disposition === "follow_up") {
      const scheduleTime = scheduledTime || Date.now() + (disposition === "call_back" ? 3600000 : 86400000);
      await saveTask({
        leadId: currentLead.id,
        leadName: `${currentLead.firstName} ${currentLead.lastName}`,
        leadPhone: currentLead.phone,
        type: disposition === "call_back" ? "call_back" : "follow_up",
        scheduledFor: scheduleTime,
        isCompleted: false,
        notes,
      });
    }

    if (disposition === "meeting_booked") {
      const scheduleTime = scheduledTime || Date.now() + 86400000;
      await saveTask({
        leadId: currentLead.id,
        leadName: `${currentLead.firstName} ${currentLead.lastName}`,
        leadPhone: currentLead.phone,
        type: "meeting",
        scheduledFor: scheduleTime,
        isCompleted: false,
        notes,
      });
    }

    setShowDispositions(false);
    setNotes("");
    setCallDuration(0);
    setCallStartTime(null);

    const newQueue = dialQueue.filter((l) => l.id !== currentLead.id);
    setDialQueue(newQueue);
    setCurrentLead(newQueue[0] || null);

    const settings = await getSettings();
    const shouldShowSMS =
      (disposition === "follow_up" && settings.autoSms?.follow_up) ||
      (disposition === "meeting_booked" && settings.autoSms?.meeting_booked);

    if (shouldShowSMS) {
      setProcessedLead(leadToProcess);
      setLastDisposition(disposition);
      setShowSMSModal(true);
    }
  };

  const handleSMSModalClose = () => {
    setShowSMSModal(false);
    if (processedLead?.email && lastDisposition === "meeting_booked") {
      setShowEmailModal(true);
    } else {
      setProcessedLead(null);
      setLastDisposition(undefined);
    }
  };

  const handleEmailModalClose = () => {
    setShowEmailModal(false);
    setProcessedLead(null);
    setLastDisposition(undefined);
  };

  const handleQuickSMS = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowQuickSMS(true);
  };

  const handleSkip = () => {
    if (!currentLead || dialQueue.length <= 1) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newQueue = [...dialQueue.slice(1), dialQueue[0]];
    setDialQueue(newQueue);
    setCurrentLead(newQueue[0]);
  };

  const handleDNC = async () => {
    if (!currentLead) return;
    await processDisposition("dnc");
  };

  const handleLeadPress = () => {
    if (currentLead) {
      navigation.navigate("LeadProfile", { leadId: currentLead.id });
    }
  };

  if (!activeCampaign || !currentLead) {
    return (
      <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
        <EmptyState
          icon="phone-off"
          title="No leads in queue"
          message="Import a campaign to start dialing"
          actionLabel="Import Campaign"
          onAction={() => navigation.navigate("CampaignSetup")}
        />
      </ThemedView>
    );
  }

  return (
    <ThemedView
      style={[
        styles.container,
        { paddingTop: insets.top + Spacing.xl, paddingBottom: tabBarHeight + Spacing.lg },
      ]}
    >
      <View style={styles.header}>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          {activeCampaign.name}
        </ThemedText>
        <View style={styles.queueBadge}>
          <Feather name="users" size={12} color={theme.primary} />
          <ThemedText type="small" style={{ color: theme.primary }}>
            {dialQueue.length} remaining
          </ThemedText>
        </View>
      </View>

      <View style={styles.leadSection}>
        <LeadCard
          lead={currentLead}
          onPress={handleLeadPress}
          onSwipeLeft={handleSkip}
          onSwipeRight={handleDNC}
          showSwipeHints={!isCallActive && !showDispositions}
        />
      </View>

      {showDispositions ? (
        <View style={styles.dispositionSection}>
          <TextInput
            style={[
              styles.notesInput,
              {
                backgroundColor: theme.surfaceVariant,
                color: theme.text,
                borderColor: theme.border,
              },
            ]}
            placeholder="Quick notes..."
            placeholderTextColor={theme.textSecondary}
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          <View style={styles.dispositionGrid}>
            <View style={styles.dispositionRow}>
              <DispositionButton
                disposition="not_answered"
                onPress={() => handleDispositionPress("not_answered")}
              />
              <DispositionButton
                disposition="not_interested"
                onPress={() => handleDispositionPress("not_interested")}
              />
            </View>
            <View style={styles.dispositionRow}>
              <DispositionButton
                disposition="follow_up"
                onPress={() => handleDispositionPress("follow_up")}
              />
              <DispositionButton
                disposition="call_back"
                onPress={() => handleDispositionPress("call_back")}
              />
            </View>
            <View style={styles.dispositionRow}>
              <DispositionButton
                disposition="meeting_booked"
                onPress={() => handleDispositionPress("meeting_booked")}
              />
              <DispositionButton
                disposition="won"
                onPress={() => handleDispositionPress("won")}
              />
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.callSection}>
          {isCallActive ? (
            <Pressable
              style={[styles.quickSmsButton, { backgroundColor: theme.surface }]}
              onPress={handleQuickSMS}
            >
              <Feather name="message-square" size={18} color={theme.primary} />
              <ThemedText type="small" style={{ color: theme.primary }}>
                Send SMS
              </ThemedText>
            </Pressable>
          ) : null}
          <CallButton
            onPress={handleCall}
            isActive={isCallActive}
            duration={callDuration}
          />
        </View>
      )}

      <SMSTemplateModal
        visible={showSMSModal}
        onClose={handleSMSModalClose}
        lead={processedLead}
        disposition={lastDisposition}
      />

      <EmailTemplateModal
        visible={showEmailModal}
        onClose={handleEmailModalClose}
        lead={processedLead}
        disposition={lastDisposition}
      />

      <DateTimePickerModal
        visible={showDatePicker}
        onClose={() => {
          setShowDatePicker(false);
          setPendingDisposition(null);
        }}
        onConfirm={handleDateConfirm}
        title={
          pendingDisposition === "meeting_booked"
            ? "Schedule Meeting"
            : "Schedule Call Back"
        }
        showTime={true}
      />

      <QuickSMSModal
        visible={showQuickSMS}
        onClose={() => setShowQuickSMS(false)}
        lead={currentLead}
      />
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
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  queueBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  leadSection: {
    flex: 1,
    justifyContent: "flex-start",
  },
  callSection: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
    gap: Spacing.md,
  },
  quickSmsButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  dispositionSection: {
    gap: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  notesInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    minHeight: 60,
    fontSize: 16,
    textAlignVertical: "top",
  },
  dispositionGrid: {
    gap: Spacing.sm,
  },
  dispositionRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
});
