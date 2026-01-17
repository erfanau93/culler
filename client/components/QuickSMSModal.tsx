import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  Modal,
  Pressable,
  TextInput,
  Linking,
  Platform,
  FlatList,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { getSMSTemplates, addTimelineEvent } from "@/lib/storage";
import type { Lead, SMSTemplate } from "@/types";

interface QuickSMSModalProps {
  visible: boolean;
  onClose: () => void;
  lead: Lead | null;
}

export function QuickSMSModal({ visible, onClose, lead }: QuickSMSModalProps) {
  const { theme } = useTheme();
  const [templates, setTemplates] = useState<SMSTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<SMSTemplate | null>(null);
  const [messageContent, setMessageContent] = useState("");
  const [step, setStep] = useState<"select" | "edit">("select");

  useEffect(() => {
    if (visible) {
      loadTemplates();
      setStep("select");
      setSelectedTemplate(null);
      setMessageContent("");
    }
  }, [visible]);

  const loadTemplates = async () => {
    const allTemplates = await getSMSTemplates();
    setTemplates(allTemplates);
  };

  const processTemplate = (content: string): string => {
    if (!lead) return content;
    return content
      .replace(/\{\{firstName\}\}/g, lead.firstName)
      .replace(/\{\{lastName\}\}/g, lead.lastName)
      .replace(/\{\{company\}\}/g, lead.company || "your company")
      .replace(/\{\{phone\}\}/g, lead.phone)
      .replace(/\{\{email\}\}/g, lead.email || "");
  };

  const handleSelectTemplate = (template: SMSTemplate) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedTemplate(template);
    setMessageContent(processTemplate(template.content));
    setStep("edit");
  };

  const handleSendSMS = async () => {
    if (!lead || !messageContent.trim()) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (Platform.OS !== "web") {
      const smsUrl = `sms:${lead.phone}?body=${encodeURIComponent(messageContent)}`;
      const canOpen = await Linking.canOpenURL(smsUrl);
      if (canOpen) {
        await Linking.openURL(smsUrl);

        await addTimelineEvent({
          leadId: lead.id,
          type: "sms",
          data: {
            content: messageContent,
            templateName: selectedTemplate?.name,
          },
        });
      }
    }

    onClose();
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStep("select");
  };

  if (!lead) return null;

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
            {step === "edit" ? (
              <Pressable onPress={handleBack} style={styles.backButton}>
                <Feather name="arrow-left" size={24} color={theme.text} />
              </Pressable>
            ) : null}
            <ThemedText type="h4">
              {step === "select" ? "Choose Template" : "Edit Message"}
            </ThemedText>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Feather name="x" size={24} color={theme.textSecondary} />
            </Pressable>
          </View>

          {step === "select" ? (
            <FlatList
              data={templates}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.templateList}
              renderItem={({ item }) => (
                <Pressable
                  style={[styles.templateCard, { backgroundColor: theme.surface }]}
                  onPress={() => handleSelectTemplate(item)}
                >
                  <View style={styles.templateHeader}>
                    <ThemedText type="body" style={{ color: theme.text, fontWeight: "600" }}>
                      {item.name}
                    </ThemedText>
                    <Feather name="chevron-right" size={20} color={theme.textSecondary} />
                  </View>
                  <ThemedText
                    type="small"
                    numberOfLines={2}
                    style={{ color: theme.textSecondary }}
                  >
                    {processTemplate(item.content)}
                  </ThemedText>
                </Pressable>
              )}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <ThemedText style={{ color: theme.textSecondary }}>
                    No templates available
                  </ThemedText>
                </View>
              }
            />
          ) : (
            <View style={styles.editSection}>
              <View style={styles.recipientRow}>
                <Feather name="user" size={16} color={theme.textSecondary} />
                <ThemedText style={{ color: theme.textSecondary }}>
                  To: {lead.firstName} {lead.lastName}
                </ThemedText>
                <ThemedText type="small" style={{ color: theme.primary }}>
                  {lead.phone}
                </ThemedText>
              </View>

              <TextInput
                style={[
                  styles.messageInput,
                  {
                    backgroundColor: theme.surface,
                    color: theme.text,
                    borderColor: theme.border,
                  },
                ]}
                value={messageContent}
                onChangeText={setMessageContent}
                multiline
                placeholder="Type your message..."
                placeholderTextColor={theme.textSecondary}
              />

              <Button onPress={handleSendSMS} style={styles.sendButton}>
                Open SMS App
              </Button>

              {Platform.OS === "web" ? (
                <ThemedText
                  type="small"
                  style={[styles.webNote, { color: theme.textSecondary }]}
                >
                  SMS requires Expo Go on a real device
                </ThemedText>
              ) : null}
            </View>
          )}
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
    maxHeight: "70%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  backButton: {
    padding: Spacing.xs,
  },
  closeButton: {
    padding: Spacing.xs,
  },
  templateList: {
    gap: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  templateCard: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.xs,
  },
  templateHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  empty: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
  },
  editSection: {
    gap: Spacing.lg,
  },
  recipientRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  messageInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: 16,
    minHeight: 120,
    textAlignVertical: "top",
  },
  sendButton: {
    marginTop: Spacing.sm,
  },
  webNote: {
    textAlign: "center",
  },
});
