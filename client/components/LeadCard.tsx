import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  runOnJS,
} from "react-native-reanimated";
import {
  Gesture,
  GestureDetector,
} from "react-native-gesture-handler";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { StatusBadge } from "@/components/StatusBadge";
import { useTheme } from "@/hooks/useTheme";
import { BorderRadius, Spacing } from "@/constants/theme";
import type { Lead } from "@/types";

interface LeadCardProps {
  lead: Lead;
  onPress?: () => void;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  showSwipeHints?: boolean;
  compact?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function LeadCard({
  lead,
  onPress,
  onSwipeLeft,
  onSwipeRight,
  showSwipeHints = false,
  compact = false,
}: LeadCardProps) {
  const { theme } = useTheme();
  const translateX = useSharedValue(0);
  const scale = useSharedValue(1);

  const triggerHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      translateX.value = event.translationX * 0.5;
    })
    .onEnd((event) => {
      if (event.translationX < -100 && onSwipeLeft) {
        runOnJS(triggerHaptic)();
        runOnJS(onSwipeLeft)();
      } else if (event.translationX > 100 && onSwipeRight) {
        runOnJS(triggerHaptic)();
        runOnJS(onSwipeRight)();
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

  const fullName = `${lead.firstName} ${lead.lastName}`.trim();

  const cardContent = (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.card,
        compact ? styles.cardCompact : null,
        { backgroundColor: theme.surface },
        animatedStyle,
      ]}
    >
      <View style={styles.header}>
        <View style={styles.nameContainer}>
          <ThemedText
            type={compact ? "body" : "h3"}
            style={styles.name}
            numberOfLines={1}
          >
            {fullName}
          </ThemedText>
          <StatusBadge status={lead.status} size={compact ? "small" : "medium"} />
        </View>
      </View>

      <View style={styles.details}>
        <View style={styles.detailRow}>
          <Feather name="phone" size={14} color={theme.textSecondary} />
          <ThemedText
            type="small"
            style={[styles.detailText, { color: theme.textSecondary }]}
          >
            {lead.phone}
          </ThemedText>
        </View>

        {lead.company ? (
          <View style={styles.detailRow}>
            <Feather name="briefcase" size={14} color={theme.textSecondary} />
            <ThemedText
              type="small"
              style={[styles.detailText, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {lead.company}
            </ThemedText>
          </View>
        ) : null}

        {lead.email && !compact ? (
          <View style={styles.detailRow}>
            <Feather name="mail" size={14} color={theme.textSecondary} />
            <ThemedText
              type="small"
              style={[styles.detailText, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {lead.email}
            </ThemedText>
          </View>
        ) : null}
      </View>

      {showSwipeHints ? (
        <View style={styles.swipeHints}>
          <View style={styles.swipeHint}>
            <Feather name="chevron-left" size={12} color={theme.textSecondary} />
            <ThemedText
              style={[styles.swipeHintText, { color: theme.textSecondary }]}
            >
              Skip
            </ThemedText>
          </View>
          <View style={styles.swipeHint}>
            <ThemedText
              style={[styles.swipeHintText, { color: theme.textSecondary }]}
            >
              DNC
            </ThemedText>
            <Feather name="chevron-right" size={12} color={theme.textSecondary} />
          </View>
        </View>
      ) : null}
    </AnimatedPressable>
  );

  if (onSwipeLeft || onSwipeRight) {
    return <GestureDetector gesture={panGesture}>{cardContent}</GestureDetector>;
  }

  return cardContent;
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
  },
  cardCompact: {
    padding: Spacing.lg,
  },
  header: {
    marginBottom: Spacing.md,
  },
  nameContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  name: {
    flex: 1,
  },
  details: {
    gap: Spacing.xs,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  detailText: {
    flex: 1,
  },
  swipeHints: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  swipeHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  swipeHintText: {
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
});
