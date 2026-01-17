import React from "react";
import { StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { DispositionColors, BorderRadius, Spacing } from "@/constants/theme";
import type { DispositionType } from "@/types";

interface DispositionButtonProps {
  disposition: DispositionType;
  onPress: () => void;
  disabled?: boolean;
}

const dispositionConfig: Record<
  DispositionType,
  { label: string; icon: keyof typeof Feather.glyphMap; color: string }
> = {
  not_answered: {
    label: "No Answer",
    icon: "phone-missed",
    color: DispositionColors.notAnswered,
  },
  not_interested: {
    label: "Not Interested",
    icon: "x-circle",
    color: DispositionColors.notInterested,
  },
  follow_up: {
    label: "Follow Up",
    icon: "clock",
    color: DispositionColors.followUp,
  },
  call_back: {
    label: "Call Back",
    icon: "phone-forwarded",
    color: DispositionColors.callBack,
  },
  meeting_booked: {
    label: "Meeting",
    icon: "calendar",
    color: DispositionColors.meetingBooked,
  },
  won: {
    label: "Won",
    icon: "check-circle",
    color: DispositionColors.won,
  },
  dnc: {
    label: "DNC",
    icon: "slash",
    color: DispositionColors.dnc,
  },
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function DispositionButton({
  disposition,
  onPress,
  disabled,
}: DispositionButtonProps) {
  const config = dispositionConfig[disposition];
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.95, { damping: 15, stiffness: 200 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 200 });
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  const textColor =
    disposition === "follow_up" || disposition === "won" ? "#000000" : "#FFFFFF";

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      style={[
        styles.button,
        { backgroundColor: config.color, opacity: disabled ? 0.5 : 1 },
        animatedStyle,
      ]}
    >
      <Feather name={config.icon} size={20} color={textColor} />
      <ThemedText style={[styles.label, { color: textColor }]}>
        {config.label}
      </ThemedText>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
    minHeight: 48,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
  },
});
