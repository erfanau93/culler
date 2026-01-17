import React from "react";
import { View, StyleSheet } from "react-native";
import { ThemedText } from "@/components/ThemedText";
import { DispositionColors, BorderRadius, Spacing } from "@/constants/theme";
import type { DispositionType } from "@/types";

interface StatusBadgeProps {
  status: DispositionType | "pending";
  size?: "small" | "medium";
}

const statusLabels: Record<DispositionType | "pending", string> = {
  pending: "New",
  not_answered: "No Answer",
  not_interested: "Not Interested",
  follow_up: "Follow Up",
  call_back: "Call Back",
  meeting_booked: "Meeting",
  won: "Won",
  dnc: "DNC",
};

const statusColors: Record<DispositionType | "pending", string> = {
  pending: "#6B7280",
  not_answered: DispositionColors.notAnswered,
  not_interested: DispositionColors.notInterested,
  follow_up: DispositionColors.followUp,
  call_back: DispositionColors.callBack,
  meeting_booked: DispositionColors.meetingBooked,
  won: DispositionColors.won,
  dnc: DispositionColors.dnc,
};

export function StatusBadge({ status, size = "small" }: StatusBadgeProps) {
  const backgroundColor = statusColors[status];
  const isSmall = size === "small";

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor,
          paddingHorizontal: isSmall ? Spacing.sm : Spacing.md,
          paddingVertical: isSmall ? 2 : 4,
        },
      ]}
    >
      <ThemedText
        style={[
          styles.text,
          {
            fontSize: isSmall ? 10 : 12,
            color: status === "follow_up" || status === "won" ? "#000000" : "#FFFFFF",
          },
        ]}
      >
        {statusLabels[status]}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: BorderRadius.full,
    alignSelf: "flex-start",
  },
  text: {
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
});
