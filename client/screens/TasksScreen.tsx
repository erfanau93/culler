import React, { useState, useEffect, useCallback } from "react";
import { View, StyleSheet, SectionList } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { TaskCard } from "@/components/TaskCard";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";
import { getPendingTasks, completeTask } from "@/lib/storage";
import type { Task } from "@/types";

interface TasksScreenProps {
  navigation: any;
}

interface Section {
  title: string;
  data: Task[];
}

export default function TasksScreen({ navigation }: TasksScreenProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    const pendingTasks = await getPendingTasks();
    setTasks(pendingTasks);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", loadData);
    return unsubscribe;
  }, [navigation, loadData]);

  const handleComplete = async (taskId: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await completeTask(taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  const handleTaskPress = (task: Task) => {
    navigation.navigate("LeadProfile", { leadId: task.leadId });
  };

  const groupTasksByDate = (taskList: Task[]): Section[] => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);

    const overdue: Task[] = [];
    const todayTasks: Task[] = [];
    const tomorrowTasks: Task[] = [];
    const thisWeekTasks: Task[] = [];
    const laterTasks: Task[] = [];

    taskList.forEach((task) => {
      const taskDate = new Date(task.scheduledFor);
      if (taskDate < today) {
        overdue.push(task);
      } else if (taskDate < tomorrow) {
        todayTasks.push(task);
      } else if (taskDate < new Date(tomorrow.getTime() + 86400000)) {
        tomorrowTasks.push(task);
      } else if (taskDate < nextWeek) {
        thisWeekTasks.push(task);
      } else {
        laterTasks.push(task);
      }
    });

    const sections: Section[] = [];
    if (overdue.length > 0)
      sections.push({ title: "Overdue", data: overdue });
    if (todayTasks.length > 0)
      sections.push({ title: "Today", data: todayTasks });
    if (tomorrowTasks.length > 0)
      sections.push({ title: "Tomorrow", data: tomorrowTasks });
    if (thisWeekTasks.length > 0)
      sections.push({ title: "This Week", data: thisWeekTasks });
    if (laterTasks.length > 0)
      sections.push({ title: "Later", data: laterTasks });

    return sections;
  };

  const sections = groupTasksByDate(tasks);

  const renderSectionHeader = ({ section }: { section: Section }) => (
    <View
      style={[styles.sectionHeader, { backgroundColor: theme.backgroundRoot }]}
    >
      <ThemedText
        type="small"
        style={[
          styles.sectionTitle,
          {
            color:
              section.title === "Overdue" ? theme.error : theme.textSecondary,
          },
        ]}
      >
        {section.title}
      </ThemedText>
      <View
        style={[
          styles.badge,
          {
            backgroundColor:
              section.title === "Overdue"
                ? `${theme.error}20`
                : `${theme.primary}20`,
          },
        ]}
      >
        <ThemedText
          type="small"
          style={{
            color: section.title === "Overdue" ? theme.error : theme.primary,
            fontWeight: "600",
          }}
        >
          {section.data.length}
        </ThemedText>
      </View>
    </View>
  );

  const renderItem = ({ item }: { item: Task }) => (
    <TaskCard
      task={item}
      onPress={() => handleTaskPress(item)}
      onComplete={() => handleComplete(item.id)}
    />
  );

  return (
    <ThemedView style={styles.container}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + Spacing.lg },
        ]}
      >
        <ThemedText type="h2">Tasks</ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          {tasks.length} pending
        </ThemedText>
      </View>

      <SectionList
        sections={sections}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: tabBarHeight + Spacing.xl },
        ]}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        SectionSeparatorComponent={() => <View style={styles.sectionSeparator} />}
        stickySectionHeadersEnabled
        ListEmptyComponent={
          <EmptyState
            icon="check-circle"
            title={isLoading ? "Loading..." : "All caught up!"}
            message={
              isLoading
                ? "Fetching your tasks..."
                : "No pending tasks. Great job!"
            }
          />
        }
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
    paddingBottom: Spacing.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    flexGrow: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  sectionTitle: {
    textTransform: "uppercase",
    letterSpacing: 1,
    fontWeight: "600",
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: 10,
  },
  separator: {
    height: Spacing.sm,
  },
  sectionSeparator: {
    height: Spacing.sm,
  },
});
