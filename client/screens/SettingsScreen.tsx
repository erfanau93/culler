import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  Switch,
  Pressable,
  Alert,
  Platform,
  TextInput,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import {
  getSettings,
  updateSettings,
  clearAllData,
  getSMSTemplates,
  saveSMSTemplate,
  updateSMSTemplate,
  deleteSMSTemplate,
} from "@/lib/storage";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import type { SMSTemplate } from "@/types";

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

  const [templates, setTemplates] = useState<SMSTemplate[]>([]);
  const [editingTemplate, setEditingTemplate] = useState<SMSTemplate | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [templateContent, setTemplateContent] = useState("");

  const loadData = useCallback(async () => {
    const savedSettings = await getSettings();
    setSettings((prev) => ({ ...prev, ...savedSettings }));
    const savedTemplates = await getSMSTemplates();
    setTemplates(savedTemplates);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggle = async (key: string, value: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newSettings = {
      ...settings,
      autoSms: { ...settings.autoSms, [key]: value },
    };
    setSettings(newSettings);
    await updateSettings(newSettings);
  };

  const handleEditTemplate = (template: SMSTemplate) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEditingTemplate(template);
    setTemplateName(template.name);
    setTemplateContent(template.content);
    setShowEditor(true);
  };

  const handleNewTemplate = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEditingTemplate(null);
    setTemplateName("");
    setTemplateContent("");
    setShowEditor(true);
  };

  const handleSaveTemplate = async () => {
    if (!templateName.trim() || !templateContent.trim()) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (editingTemplate) {
      await updateSMSTemplate(editingTemplate.id, {
        name: templateName,
        content: templateContent,
      });
    } else {
      await saveSMSTemplate({
        name: templateName,
        content: templateContent,
        isDefault: false,
      });
    }

    setShowEditor(false);
    setEditingTemplate(null);
    setTemplateName("");
    setTemplateContent("");
    loadData();
  };

  const handleDeleteTemplate = async (template: SMSTemplate) => {
    if (template.isDefault) return;

    const confirmDelete = async () => {
      await deleteSMSTemplate(template.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      loadData();
    };

    if (Platform.OS === "web") {
      if (window.confirm(`Delete "${template.name}" template?`)) {
        confirmDelete();
      }
    } else {
      Alert.alert("Delete Template", `Delete "${template.name}"?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: confirmDelete },
      ]);
    }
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

  const insertVariable = (variable: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTemplateContent(templateContent + variable);
  };

  const variableChips = [
    { label: "First Name", value: "{{firstName}}" },
    { label: "Last Name", value: "{{lastName}}" },
    { label: "Company", value: "{{company}}" },
  ];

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

  if (showEditor) {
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
        <View style={styles.editorHeader}>
          <Pressable onPress={() => setShowEditor(false)} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color={theme.text} />
          </Pressable>
          <ThemedText type="h4">
            {editingTemplate ? "Edit Template" : "New Template"}
          </ThemedText>
        </View>

        <View style={styles.editorField}>
          <ThemedText type="small" style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            Template Name
          </ThemedText>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.surface,
                color: theme.text,
                borderColor: theme.border,
              },
            ]}
            value={templateName}
            onChangeText={setTemplateName}
            placeholder="e.g. Follow Up"
            placeholderTextColor={theme.textSecondary}
          />
        </View>

        <View style={styles.editorField}>
          <ThemedText type="small" style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            Variables (tap to insert)
          </ThemedText>
          <View style={styles.chipRow}>
            {variableChips.map((chip) => (
              <Pressable
                key={chip.value}
                style={[styles.chip, { backgroundColor: theme.surface }]}
                onPress={() => insertVariable(chip.value)}
              >
                <ThemedText type="small" style={{ color: theme.primary }}>
                  {chip.label}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.editorField}>
          <ThemedText type="small" style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            Message Content
          </ThemedText>
          <TextInput
            style={[
              styles.textArea,
              {
                backgroundColor: theme.surface,
                color: theme.text,
                borderColor: theme.border,
              },
            ]}
            value={templateContent}
            onChangeText={setTemplateContent}
            placeholder="Hey {{firstName}}, thanks for chatting..."
            placeholderTextColor={theme.textSecondary}
            multiline
          />
        </View>

        <Button onPress={handleSaveTemplate} style={styles.saveButton}>
          Save Template
        </Button>
      </KeyboardAwareScrollViewCompat>
    );
  }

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
          Auto SMS
        </ThemedText>
        <View style={styles.sectionContent}>
          <SettingRow
            icon="message-square"
            title="Follow Up SMS"
            subtitle="Show SMS modal after marking as Follow Up"
            value={settings.autoSms.follow_up}
            onToggle={(val) => handleToggle("follow_up", val)}
          />
          <SettingRow
            icon="calendar"
            title="Meeting SMS"
            subtitle="Show SMS modal after booking meeting"
            value={settings.autoSms.meeting_booked}
            onToggle={(val) => handleToggle("meeting_booked", val)}
          />
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <ThemedText
            type="small"
            style={[styles.sectionTitle, { color: theme.textSecondary }]}
          >
            SMS Templates
          </ThemedText>
          <Pressable
            style={[styles.addButton, { backgroundColor: theme.primary }]}
            onPress={handleNewTemplate}
          >
            <Feather name="plus" size={16} color="#000" />
          </Pressable>
        </View>
        <View style={styles.sectionContent}>
          {templates.map((template) => (
            <Pressable
              key={template.id}
              style={[styles.templateRow, { backgroundColor: theme.surface }]}
              onPress={() => handleEditTemplate(template)}
              onLongPress={() => handleDeleteTemplate(template)}
            >
              <View style={styles.templateInfo}>
                <ThemedText type="body">{template.name}</ThemedText>
                <ThemedText
                  type="small"
                  numberOfLines={1}
                  style={{ color: theme.textSecondary }}
                >
                  {template.content}
                </ThemedText>
              </View>
              <Feather name="edit-2" size={16} color={theme.textSecondary} />
            </Pressable>
          ))}
        </View>
      </View>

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
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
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
  addButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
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
  templateRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  templateInfo: {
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
  editorHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  backButton: {
    padding: Spacing.xs,
  },
  editorField: {
    marginBottom: Spacing.lg,
  },
  fieldLabel: {
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: 16,
    minHeight: 140,
    textAlignVertical: "top",
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  saveButton: {
    marginTop: Spacing.lg,
  },
});
