import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  FlatList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useRoute } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { getTasks } from "@/lib/storage";
import type { Task } from "@/types";

interface CalendarScreenProps {
  navigation: any;
}

export default function CalendarScreen({ navigation }: CalendarScreenProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const route = useRoute();
  const isInTab = route.name === "CalendarTab";
  
  let tabBarHeight = 0;
  try {
    tabBarHeight = useBottomTabBarHeight();
  } catch {
    tabBarHeight = 0;
  }
  const [meetings, setMeetings] = useState<Task[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const loadMeetings = useCallback(async () => {
    const allTasks = await getTasks();
    const meetingTasks = allTasks.filter(
      (t) => t.type === "meeting" && !t.isCompleted
    );
    setMeetings(meetingTasks);
  }, []);

  useEffect(() => {
    loadMeetings();
  }, [loadMeetings]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", loadMeetings);
    return unsubscribe;
  }, [navigation, loadMeetings]);

  const getDaysInMonth = (date: Date): Date[] => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days: Date[] = [];

    const startPadding = firstDay.getDay();
    for (let i = startPadding - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      days.push(d);
    }

    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(new Date(year, month, i));
    }

    const endPadding = 42 - days.length;
    for (let i = 1; i <= endPadding; i++) {
      days.push(new Date(year, month + 1, i));
    }

    return days;
  };

  const getMeetingsForDate = (date: Date): Task[] => {
    return meetings.filter((m) => {
      const meetingDate = new Date(m.scheduledFor);
      return meetingDate.toDateString() === date.toDateString();
    });
  };

  const hasMeeting = (date: Date): boolean => {
    return getMeetingsForDate(date).length > 0;
  };

  const isCurrentMonth = (date: Date): boolean => {
    return date.getMonth() === currentMonth.getMonth();
  };

  const isToday = (date: Date): boolean => {
    return date.toDateString() === new Date().toDateString();
  };

  const isSelected = (date: Date): boolean => {
    return date.toDateString() === selectedDate.toDateString();
  };

  const handlePrevMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const prev = new Date(currentMonth);
    prev.setMonth(prev.getMonth() - 1);
    setCurrentMonth(prev);
  };

  const handleNextMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = new Date(currentMonth);
    next.setMonth(next.getMonth() + 1);
    setCurrentMonth(next);
  };

  const handleSelectDate = (date: Date) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedDate(date);
  };

  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  const dayNames = ["S", "M", "T", "W", "T", "F", "S"];
  const days = getDaysInMonth(currentMonth);
  const selectedMeetings = getMeetingsForDate(selectedDate);

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top + Spacing.lg, paddingBottom: isInTab ? tabBarHeight : insets.bottom }]}>
      <View style={styles.header}>
        {isInTab ? (
          <View style={styles.placeholder} />
        ) : (
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color={theme.text} />
          </Pressable>
        )}
        <ThemedText type="h3">Calendar</ThemedText>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.monthNav}>
        <Pressable onPress={handlePrevMonth} style={styles.navButton}>
          <Feather name="chevron-left" size={24} color={theme.text} />
        </Pressable>
        <ThemedText type="h4">
          {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
        </ThemedText>
        <Pressable onPress={handleNextMonth} style={styles.navButton}>
          <Feather name="chevron-right" size={24} color={theme.text} />
        </Pressable>
      </View>

      <View style={styles.weekHeader}>
        {dayNames.map((day, index) => (
          <View key={index} style={styles.weekDay}>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {day}
            </ThemedText>
          </View>
        ))}
      </View>

      <View style={styles.calendar}>
        {days.map((date, index) => (
          <Pressable
            key={index}
            style={[
              styles.dayCell,
              isSelected(date) && { backgroundColor: theme.primary },
              isToday(date) && !isSelected(date) && {
                borderWidth: 1,
                borderColor: theme.primary,
              },
            ]}
            onPress={() => handleSelectDate(date)}
          >
            <ThemedText
              style={{
                color: isSelected(date)
                  ? "#000"
                  : isCurrentMonth(date)
                  ? theme.text
                  : theme.textSecondary,
                opacity: isCurrentMonth(date) ? 1 : 0.4,
              }}
            >
              {date.getDate()}
            </ThemedText>
            {hasMeeting(date) ? (
              <View
                style={[
                  styles.meetingDot,
                  { backgroundColor: isSelected(date) ? "#000" : theme.primary },
                ]}
              />
            ) : null}
          </Pressable>
        ))}
      </View>

      <View style={styles.meetingsSection}>
        <ThemedText type="body" style={[styles.meetingsTitle, { fontWeight: "600" }]}>
          {selectedDate.toDateString() === new Date().toDateString()
            ? "Today's Meetings"
            : `Meetings on ${selectedDate.toLocaleDateString()}`}
        </ThemedText>

        {selectedMeetings.length > 0 ? (
          <FlatList
            data={selectedMeetings}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.meetingsList}
            renderItem={({ item }) => (
              <View style={[styles.meetingCard, { backgroundColor: theme.surface }]}>
                <View style={[styles.meetingIndicator, { backgroundColor: theme.primary }]} />
                <View style={styles.meetingContent}>
                  <ThemedText type="body" style={{ fontWeight: "600" }}>{item.leadName}</ThemedText>
                  <View style={styles.meetingMeta}>
                    <Feather name="clock" size={12} color={theme.textSecondary} />
                    <ThemedText type="small" style={{ color: theme.textSecondary }}>
                      {formatTime(item.scheduledFor)}
                    </ThemedText>
                  </View>
                  <View style={styles.meetingMeta}>
                    <Feather name="phone" size={12} color={theme.textSecondary} />
                    <ThemedText type="small" style={{ color: theme.textSecondary }}>
                      {item.leadPhone}
                    </ThemedText>
                  </View>
                </View>
              </View>
            )}
          />
        ) : (
          <View style={styles.noMeetings}>
            <Feather name="calendar" size={32} color={theme.textSecondary} />
            <ThemedText style={{ color: theme.textSecondary }}>
              No meetings scheduled
            </ThemedText>
          </View>
        )}
      </View>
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
    paddingVertical: Spacing.md,
  },
  backButton: {
    padding: Spacing.xs,
  },
  placeholder: {
    width: 32,
  },
  monthNav: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.md,
  },
  navButton: {
    padding: Spacing.sm,
  },
  weekHeader: {
    flexDirection: "row",
    marginBottom: Spacing.sm,
  },
  weekDay: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  calendar: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    width: "14.28%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BorderRadius.full,
  },
  meetingDot: {
    position: "absolute",
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  meetingsSection: {
    flex: 1,
    marginTop: Spacing.lg,
  },
  meetingsTitle: {
    marginBottom: Spacing.md,
  },
  meetingsList: {
    gap: Spacing.sm,
  },
  meetingCard: {
    flexDirection: "row",
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  meetingIndicator: {
    width: 4,
  },
  meetingContent: {
    flex: 1,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  meetingMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  noMeetings: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
  },
});
