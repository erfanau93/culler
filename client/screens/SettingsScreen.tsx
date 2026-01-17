import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  Switch,
  Pressable,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { getSettings, updateSettings, clearAllData } from "@/lib/storage";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";

interface SettingsScreenProps {
  navigation: any;
}

export default function SettingsScreen({ navigation }: SettingsScreenProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  const [settings, setSettings] = useState({
    dialDelay: 5,
    ringTimeout: 30,
    autoSms: {
      follow_up: true,
      meeting_booked: true,
    },
    businessHours: {
      start: 9,
      end: 18,
    },
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const savedSettings = await getSettings();
    setSettings(savedSettings);
  };

  const handleToggle = async (key: string, value: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newSettings = {
      ...settings,
      autoSms: { ...settings.autoSms, [key]: value },
    };
    setSettings(newSettings);
    await updateSettings(newSettings);
  };

  const handleClearData = () => {
    const confirmClear = async () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      await clearAllData();
      navigation.goBack();
    };

    if (Platform.OS === "web") {
      if (window.confirm("Are you sure you want to delete all data? This cannot be undone.")) {
        confirmClear();
      }
    } else {
      Alert.alert(
        "Clear All Data",
        "Are you sure you want to delete all data? This cannot be undone.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", style: "destructive", onPress: confirmClear },
        ]
      );
    }
  };

  const SettingRow = ({
    icon,
    title,
    subtitle,
    value,
    onToggle,
  }: {
    icon: keyof typeof Feather.glyphMap;
    title: string;
    subtitle?: string;
    value?: boolean;
    onToggle?: (val: boolean) => void;
  }) => (
    <View style={[styles.settingRow, { backgroundColor: theme.surface }]}>
      <View style={[styles.iconContainer, { backgroundColor: `${theme.primary}20` }]}>
        <Feather name={icon} size={18} color={theme.primary} />
      </View>
      <View style={styles.settingContent}>
        <ThemedText type="body">{title}</ThemedText>
        {subtitle ? (
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {onToggle ? (
        <Switch
          value={value}
          onValueChange={onToggle}
          trackColor={{ false: theme.surfaceVariant, true: theme.primary }}
          thumbColor="#FFFFFF"
        />
      ) : null}
    </View>
  );

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={[
        styles.container,
        {
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: insets.bottom + Spacing.xl,
        },
      ]}
    >
      <View style={styles.section}>
        <ThemedText
          type="small"
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          Dialing
        </ThemedText>
        <View style={styles.sectionContent}>
          <SettingRow
            icon="clock"
            title="Dial Delay"
            subtitle={`${settings.dialDelay} seconds between calls`}
          />
          <SettingRow
            icon="phone-off"
            title="Ring Timeout"
            subtitle={`Mark as no answer after ${settings.ringTimeout}s`}
          />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText
          type="small"
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          Auto SMS
        </ThemedText>
        <View style={styles.sectionContent}>
          <SettingRow
            icon="message-square"
            title="Follow Up SMS"
            subtitle="Auto-send after marking as Follow Up"
            value={settings.autoSms.follow_up}
            onToggle={(val) => handleToggle("follow_up", val)}
          />
          <SettingRow
            icon="calendar"
            title="Meeting SMS"
            subtitle="Auto-send after booking meeting"
            value={settings.autoSms.meeting_booked}
            onToggle={(val) => handleToggle("meeting_booked", val)}
          />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText
          type="small"
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          Business Hours
        </ThemedText>
        <View style={styles.sectionContent}>
          <SettingRow
            icon="sun"
            title="Operating Hours"
            subtitle={`${settings.businessHours.start}:00 AM - ${settings.businessHours.end > 12 ? settings.businessHours.end - 12 : settings.businessHours.end}:00 ${settings.businessHours.end >= 12 ? "PM" : "AM"}`}
          />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText
          type="small"
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          Data
        </ThemedText>
        <View style={styles.sectionContent}>
          <Pressable
            style={[styles.settingRow, { backgroundColor: theme.surface }]}
            onPress={handleClearData}
          >
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: `${theme.error}20` },
              ]}
            >
              <Feather name="trash-2" size={18} color={theme.error} />
            </View>
            <View style={styles.settingContent}>
              <ThemedText type="body" style={{ color: theme.error }}>
                Clear All Data
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Delete all campaigns, leads, and history
              </ThemedText>
            </View>
          </Pressable>
        </View>
      </View>

      <View style={styles.footer}>
        <ThemedText
          type="small"
          style={[styles.footerText, { color: theme.textSecondary }]}
        >
          PowerDialer v1.0.0
        </ThemedText>
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.xl,
  },
  section: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    textTransform: "uppercase",
    letterSpacing: 1,
    fontWeight: "600",
    paddingHorizontal: Spacing.sm,
  },
  sectionContent: {
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
    gap: 1,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  settingContent: {
    flex: 1,
    gap: 2,
  },
  footer: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
  },
  footerText: {
    opacity: 0.5,
  },
});
