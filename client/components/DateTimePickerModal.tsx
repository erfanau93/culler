import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, DispositionColors } from "@/constants/theme";
import { getTasks } from "@/lib/storage";
import type { Task } from "@/types";

interface DateTimePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (date: Date) => void;
  title: string;
  showTime?: boolean;
}

export function DateTimePickerModal({
  visible,
  onClose,
  onConfirm,
  title,
  showTime = true,
}: DateTimePickerModalProps) {
  const { theme } = useTheme();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedHour, setSelectedHour] = useState(new Date().getHours());
  const [selectedMinute, setSelectedMinute] = useState(0);
  const [existingMeetings, setExistingMeetings] = useState<Task[]>([]);

  const loadExistingMeetings = useCallback(async () => {
    const allTasks = await getTasks();
    const meetings = allTasks.filter(
      (t) => (t.type === "meeting" || t.type === "call_back") && !t.isCompleted
    );
    setExistingMeetings(meetings);
  }, []);

  useEffect(() => {
    if (visible) {
      loadExistingMeetings();
      setSelectedDate(new Date());
      const now = new Date();
      setSelectedHour(now.getHours() + 1);
      setSelectedMinute(0);
    }
  }, [visible, loadExistingMeetings]);

  const today = new Date();
  const dates: Date[] = [];
  for (let i = 0; i < 30; i++) {
    const date = new Date();
    date.setDate(today.getDate() + i);
    date.setHours(0, 0, 0, 0);
    dates.push(date);
  }

  const hours = Array.from({ length: 12 }, (_, i) => i + 8);
  const minutes = [0, 15, 30, 45];

  const formatDate = (date: Date): string => {
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${dayNames[date.getDay()]}, ${monthNames[date.getMonth()]} ${date.getDate()}`;
  };

  const isToday = (date: Date): boolean => {
    const now = new Date();
    return date.toDateString() === now.toDateString();
  };

  const isTomorrow = (date: Date): boolean => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return date.toDateString() === tomorrow.toDateString();
  };

  const getDateLabel = (date: Date): string => {
    if (isToday(date)) return "Today";
    if (isTomorrow(date)) return "Tomorrow";
    return formatDate(date);
  };

  const getMeetingsForDate = (date: Date): Task[] => {
    return existingMeetings.filter((m) => {
      const meetingDate = new Date(m.scheduledFor);
      return meetingDate.toDateString() === date.toDateString();
    });
  };

  const getMeetingCount = (date: Date): number => {
    return getMeetingsForDate(date).length;
  };

  const formatMeetingTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    const hour = date.getHours();
    const minute = date.getMinutes();
    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
    return `${displayHour}:${minute.toString().padStart(2, "0")} ${period}`;
  };

  const handleConfirm = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const finalDate = new Date(selectedDate);
    finalDate.setHours(selectedHour, selectedMinute, 0, 0);
    onConfirm(finalDate);
    onClose();
  };

  const handleDateSelect = (date: Date) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedDate(date);
  };

  const handleTimeSelect = (hour: number, minute: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedHour(hour);
    setSelectedMinute(minute);
  };

  const formatTime = (hour: number, minute: number): string => {
    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
    return `${displayHour}:${minute.toString().padStart(2, "0")} ${period}`;
  };

  const selectedDateMeetings = getMeetingsForDate(selectedDate);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
          <View style={styles.header}>
            <ThemedText type="h4">{title}</ThemedText>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Feather name="x" size={24} color={theme.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.section}>
            <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
              Select Date
            </ThemedText>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.dateList}
            >
              {dates.map((date) => {
                const isSelected = date.toDateString() === selectedDate.toDateString();
                const meetingCount = getMeetingCount(date);
                return (
                  <Pressable
                    key={date.getTime()}
                    style={[
                      styles.dateChip,
                      {
                        backgroundColor: isSelected ? theme.primary : theme.surface,
                        borderColor: isSelected ? theme.primary : meetingCount > 0 ? DispositionColors.meetingBooked : theme.border,
                      },
                    ]}
                    onPress={() => handleDateSelect(date)}
                  >
                    <ThemedText
                      type="small"
                      style={{
                        color: isSelected ? "#000" : theme.text,
                        fontWeight: isSelected ? "600" : "400",
                      }}
                    >
                      {getDateLabel(date)}
                    </ThemedText>
                    {meetingCount > 0 ? (
                      <View style={[styles.meetingBadge, { backgroundColor: isSelected ? "#000" : DispositionColors.meetingBooked }]}>
                        <ThemedText type="small" style={{ color: isSelected ? theme.primary : "#000", fontSize: 10 }}>
                          {meetingCount}
                        </ThemedText>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {selectedDateMeetings.length > 0 ? (
            <View style={[styles.existingMeetingsSection, { backgroundColor: theme.surfaceVariant }]}>
              <View style={styles.existingMeetingsHeader}>
                <Feather name="alert-circle" size={14} color={DispositionColors.meetingBooked} />
                <ThemedText type="small" style={{ color: DispositionColors.meetingBooked }}>
                  {selectedDateMeetings.length} existing {selectedDateMeetings.length === 1 ? "meeting" : "meetings"}
                </ThemedText>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.existingMeetingsList}>
                  {selectedDateMeetings.map((meeting) => (
                    <View key={meeting.id} style={[styles.existingMeetingChip, { backgroundColor: theme.surface }]}>
                      <ThemedText type="small" style={{ color: theme.text }}>
                        {formatMeetingTime(meeting.scheduledFor)} - {meeting.leadName}
                      </ThemedText>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>
          ) : null}

          {showTime ? (
            <View style={styles.section}>
              <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
                Select Time
              </ThemedText>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.timeList}
              >
                {hours.map((hour) =>
                  minutes.map((minute) => {
                    const isSelected = hour === selectedHour && minute === selectedMinute;
                    return (
                      <Pressable
                        key={`${hour}-${minute}`}
                        style={[
                          styles.timeChip,
                          {
                            backgroundColor: isSelected ? theme.primary : theme.surface,
                            borderColor: isSelected ? theme.primary : theme.border,
                          },
                        ]}
                        onPress={() => handleTimeSelect(hour, minute)}
                      >
                        <ThemedText
                          type="small"
                          style={{
                            color: isSelected ? "#000" : theme.text,
                            fontWeight: isSelected ? "600" : "400",
                          }}
                        >
                          {formatTime(hour, minute)}
                        </ThemedText>
                      </Pressable>
                    );
                  })
                )}
              </ScrollView>
            </View>
          ) : null}

          <View style={styles.summary}>
            <Feather name="calendar" size={18} color={theme.primary} />
            <ThemedText style={{ color: theme.text }}>
              {getDateLabel(selectedDate)}
              {showTime ? ` at ${formatTime(selectedHour, selectedMinute)}` : ""}
            </ThemedText>
          </View>

          <Button onPress={handleConfirm} style={styles.confirmButton}>
            Confirm
          </Button>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  container: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing["4xl"],
    paddingHorizontal: Spacing.lg,
    maxHeight: "85%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  closeButton: {
    padding: Spacing.xs,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  label: {
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  dateList: {
    gap: Spacing.sm,
  },
  dateChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  meetingBadge: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  existingMeetingsSection: {
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  existingMeetingsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  existingMeetingsList: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  existingMeetingChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  timeList: {
    gap: Spacing.sm,
    flexWrap: "wrap",
  },
  timeChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  summary: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
  },
  confirmButton: {
    marginTop: Spacing.sm,
  },
});
