import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  runOnJS,
} from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { BorderRadius, Spacing, DispositionColors } from "@/constants/theme";
import type { Task } from "@/types";

interface TaskCardProps {
  task: Task;
  onPress?: () => void;
  onComplete?: () => void;
}

const taskTypeConfig: Record<
  Task["type"],
  { icon: keyof typeof Feather.glyphMap; color: string; label: string }
> = {
  call_back: {
    icon: "phone-forwarded",
    color: DispositionColors.callBack,
    label: "Call Back",
  },
  follow_up: {
    icon: "clock",
    color: DispositionColors.followUp,
    label: "Follow Up",
  },
  meeting: {
    icon: "calendar",
    color: DispositionColors.meetingBooked,
    label: "Meeting",
  },
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function TaskCard({ task, onPress, onComplete }: TaskCardProps) {
  const { theme } = useTheme();
  const translateX = useSharedValue(0);
  const scale = useSharedValue(1);
  const config = taskTypeConfig[task.type];

  const triggerComplete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onComplete?.();
  };

  const swipeGesture = Gesture.Pan()
    .onUpdate((event) => {
      if (event.translationX > 0) {
        translateX.value = Math.min(event.translationX * 0.5, 80);
      }
    })
    .onEnd((event) => {
      if (event.translationX > 80 && onComplete) {
        runOnJS(triggerComplete)();
      }
      translateX.value = withSpring(0, { damping: 20 });
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 15, stiffness: 200 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 200 });
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const isTomorrow = date.toDateString() === tomorrow.toDateString();

    const time = date.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });

    if (isToday) return `Today at ${time}`;
    if (isTomorrow) return `Tomorrow at ${time}`;
    return date.toLocaleDateString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const isPastDue = task.scheduledFor < Date.now();

  return (
    <GestureDetector gesture={swipeGesture}>
      <AnimatedPressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.card,
          { backgroundColor: theme.surface },
          animatedStyle,
        ]}
      >
        <View style={[styles.iconContainer, { backgroundColor: config.color }]}>
          <Feather name={config.icon} size={18} color="#FFFFFF" />
        </View>

        <View style={styles.content}>
          <View style={styles.header}>
            <ThemedText type="body" style={styles.name} numberOfLines={1}>
              {task.leadName}
            </ThemedText>
            <View
              style={[
                styles.typeBadge,
                { backgroundColor: `${config.color}20` },
              ]}
            >
              <ThemedText style={[styles.typeText, { color: config.color }]}>
                {config.label}
              </ThemedText>
            </View>
          </View>

          <View style={styles.details}>
            <Feather
              name="phone"
              size={12}
              color={theme.textSecondary}
              style={styles.detailIcon}
            />
            <ThemedText
              type="small"
              style={{ color: theme.textSecondary }}
            >
              {task.leadPhone}
            </ThemedText>
          </View>

          <View style={styles.timeRow}>
            <Feather
              name="clock"
              size={12}
              color={isPastDue ? theme.error : theme.textSecondary}
            />
            <ThemedText
              type="small"
              style={{ color: isPastDue ? theme.error : theme.textSecondary }}
            >
              {formatTime(task.scheduledFor)}
            </ThemedText>
          </View>
        </View>

        <View style={styles.swipeHint}>
          <Feather name="check" size={16} color={theme.textSecondary} />
        </View>
      </AnimatedPressable>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    gap: 4,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  name: {
    flex: 1,
    fontWeight: "600",
  },
  typeBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  typeText: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  details: {
    flexDirection: "row",
    alignItems: "center",
  },
  detailIcon: {
    marginRight: 4,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  swipeHint: {
    opacity: 0.3,
  },
});
