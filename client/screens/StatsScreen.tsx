import React, { useState, useEffect, useCallback } from "react";
import { View, StyleSheet, ScrollView, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { StatCard } from "@/components/StatCard";
import { ActivityGraph } from "@/components/ActivityGraph";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, DispositionColors } from "@/constants/theme";
import { getSessionStats, resetSessionStats, getTasksDueToday, getDailyStats, getLeadsByStatus } from "@/lib/storage";
import type { SessionStats } from "@/types";

interface StatsScreenProps {
  navigation: any;
}

export default function StatsScreen({ navigation }: StatsScreenProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();

  const [stats, setStats] = useState<SessionStats | null>(null);
  const [tasksDueToday, setTasksDueToday] = useState(0);
  const [dailyData, setDailyData] = useState<Array<{ date: string; calls: number; meetings: number; won: number }>>([]);
  const [clientsWonCount, setClientsWonCount] = useState(0);

  const loadData = useCallback(async () => {
    const sessionStats = await getSessionStats();
    setStats(sessionStats);
    const todayTasks = await getTasksDueToday();
    setTasksDueToday(todayTasks.length);
    const daily = await getDailyStats();
    setDailyData(daily);
    const wonLeads = await getLeadsByStatus("won");
    setClientsWonCount(wonLeads.length);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", loadData);
    return unsubscribe;
  }, [navigation, loadData]);

  const handleResetSession = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await resetSessionStats();
    loadData();
  };

  const formatDuration = (seconds: number): string => {
    if (seconds < 60) return `${seconds}s`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins < 60) return `${mins}m ${secs}s`;
    const hours = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    return `${hours}h ${remainingMins}m`;
  };

  const formatSessionTime = (startedAt: number): string => {
    const elapsed = Math.floor((Date.now() - startedAt) / 1000);
    return formatDuration(elapsed);
  };

  const connectRate =
    stats && stats.callsMade > 0
      ? Math.round((stats.connected / stats.callsMade) * 100)
      : 0;

  if (!stats) {
    return (
      <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.loadingContainer}>
          <ThemedText>Loading stats...</ThemedText>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + Spacing.lg,
            paddingBottom: tabBarHeight + Spacing.xl,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <ThemedText type="h2">Session Stats</ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              Duration: {formatSessionTime(stats.startedAt)}
            </ThemedText>
          </View>
          <Pressable
            onPress={handleResetSession}
            style={[styles.resetButton, { backgroundColor: theme.surface }]}
          >
            <Feather name="refresh-cw" size={16} color={theme.primary} />
            <ThemedText type="small" style={{ color: theme.primary }}>
              Reset
            </ThemedText>
          </Pressable>
        </View>

        <View style={[styles.bigStat, { backgroundColor: theme.surface }]}>
          <ThemedText
            style={[styles.bigStatValue, { color: theme.primary }]}
          >
            {stats.callsMade}
          </ThemedText>
          <ThemedText
            type="body"
            style={[styles.bigStatLabel, { color: theme.textSecondary }]}
          >
            Calls Made
          </ThemedText>
          <View style={styles.bigStatSubRow}>
            <View style={styles.bigStatSubItem}>
              <ThemedText type="h4" style={{ color: theme.success }}>
                {connectRate}%
              </ThemedText>
              <ThemedText
                type="small"
                style={{ color: theme.textSecondary }}
              >
                Connect Rate
              </ThemedText>
            </View>
            <View
              style={[styles.divider, { backgroundColor: theme.border }]}
            />
            <View style={styles.bigStatSubItem}>
              <ThemedText type="h4">{formatDuration(stats.totalDuration)}</ThemedText>
              <ThemedText
                type="small"
                style={{ color: theme.textSecondary }}
              >
                Talk Time
              </ThemedText>
            </View>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <StatCard
            title="Connected"
            value={stats.connected}
            icon="phone-call"
            color={theme.success}
          />
          <StatCard
            title="No Answer"
            value={stats.notAnswered}
            icon="phone-missed"
            color={DispositionColors.notAnswered}
          />
        </View>

        <View style={styles.statsGrid}>
          <Pressable style={{ flex: 1 }} onPress={() => navigation.navigate("Calendar")}>
            <StatCard
              title="Meetings"
              value={stats.meetingsBooked}
              icon="calendar"
              color={DispositionColors.meetingBooked}
            />
          </Pressable>
          <Pressable style={{ flex: 1 }} onPress={() => navigation.navigate("ClientsWon")}>
            <StatCard
              title="Won"
              value={stats.won}
              icon="check-circle"
              color={DispositionColors.won}
            />
          </Pressable>
        </View>

        <ActivityGraph data={dailyData} />

        <View style={styles.quickLinks}>
          <Pressable
            style={[styles.quickLink, { backgroundColor: theme.surface }]}
            onPress={() => navigation.navigate("Calendar")}
          >
            <Feather name="calendar" size={20} color={theme.primary} />
            <ThemedText>View Calendar</ThemedText>
            <Feather name="chevron-right" size={18} color={theme.textSecondary} />
          </Pressable>
          <Pressable
            style={[styles.quickLink, { backgroundColor: theme.surface }]}
            onPress={() => navigation.navigate("ClientsWon")}
          >
            <Feather name="award" size={20} color={DispositionColors.won} />
            <ThemedText>Clients Won ({clientsWonCount})</ThemedText>
            <Feather name="chevron-right" size={18} color={theme.textSecondary} />
          </Pressable>
        </View>

        <View style={[styles.tasksDue, { backgroundColor: theme.surface }]}>
          <View style={styles.tasksDueContent}>
            <View
              style={[
                styles.tasksIconContainer,
                { backgroundColor: `${theme.warning}20` },
              ]}
            >
              <Feather name="clock" size={24} color={theme.warning} />
            </View>
            <View style={styles.tasksInfo}>
              <ThemedText type="h4">{tasksDueToday}</ThemedText>
              <ThemedText
                type="small"
                style={{ color: theme.textSecondary }}
              >
                Tasks due today
              </ThemedText>
            </View>
          </View>
          <Pressable
            onPress={() => navigation.navigate("TasksTab")}
            style={styles.viewTasksButton}
          >
            <ThemedText type="small" style={{ color: theme.primary }}>
              View
            </ThemedText>
            <Feather name="chevron-right" size={16} color={theme.primary} />
          </Pressable>
        </View>

        <View style={styles.settingsCard}>
          <Pressable
            style={[styles.settingsButton, { backgroundColor: theme.surface }]}
            onPress={() => navigation.navigate("Settings")}
          >
            <Feather name="settings" size={20} color={theme.textSecondary} />
            <ThemedText style={{ flex: 1 }}>Settings</ThemedText>
            <Feather
              name="chevron-right"
              size={20}
              color={theme.textSecondary}
            />
          </Pressable>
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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  resetButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  bigStat: {
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
  },
  bigStatValue: {
    fontSize: 64,
    fontWeight: "700",
    lineHeight: 72,
  },
  bigStatLabel: {
    textTransform: "uppercase",
    letterSpacing: 2,
    marginBottom: Spacing.lg,
  },
  bigStatSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xl,
  },
  bigStatSubItem: {
    alignItems: "center",
  },
  divider: {
    width: 1,
    height: 40,
  },
  statsGrid: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  tasksDue: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  tasksDueContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  tasksIconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  tasksInfo: {
    gap: 2,
  },
  viewTasksButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  settingsCard: {
    marginTop: Spacing.md,
  },
  settingsButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  quickLinks: {
    gap: Spacing.sm,
  },
  quickLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
});
