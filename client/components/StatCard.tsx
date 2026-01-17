import React from "react";
import { View, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { BorderRadius, Spacing } from "@/constants/theme";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: keyof typeof Feather.glyphMap;
  color?: string;
  subtitle?: string;
}

export function StatCard({ title, value, icon, color, subtitle }: StatCardProps) {
  const { theme } = useTheme();
  const accentColor = color || theme.primary;

  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <View style={[styles.iconContainer, { backgroundColor: `${accentColor}20` }]}>
        <Feather name={icon} size={20} color={accentColor} />
      </View>

      <ThemedText type="h2" style={[styles.value, { color: accentColor }]}>
        {value}
      </ThemedText>

      <ThemedText
        type="small"
        style={[styles.title, { color: theme.textSecondary }]}
      >
        {title}
      </ThemedText>

      {subtitle ? (
        <ThemedText
          type="small"
          style={[styles.subtitle, { color: theme.textSecondary }]}
        >
          {subtitle}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
    minWidth: 100,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  value: {
    marginBottom: 4,
  },
  title: {
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    fontSize: 11,
  },
  subtitle: {
    textAlign: "center",
    marginTop: 4,
    fontSize: 11,
  },
});
