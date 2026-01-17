import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  Modal,
  Pressable,
  TextInput,
  Linking,
  Platform,
  ScrollView,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { getSMSTemplates, addTimelineEvent } from "@/lib/storage";
import type { Lead, SMSTemplate, DispositionType } from "@/types";

interface SMSTemplateModalProps {
  visible: boolean;
  onClose: () => void;
  lead: Lead | null;
  disposition?: DispositionType;
}

export function SMSTemplateModal({
  visible,
  onClose,
  lead,
  disposition,
}: SMSTemplateModalProps) {
  const { theme } = useTheme();
  const [templates, setTemplates] = useState<SMSTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<SMSTemplate | null>(null);
  const [messageContent, setMessageContent] = useState("");

  useEffect(() => {
    if (visible) {
      loadTemplates();
    }
  }, [visible, disposition]);

  const loadTemplates = async () => {
    const allTemplates = await getSMSTemplates();
    setTemplates(allTemplates);
    
    const matchingTemplate = allTemplates.find(
      (t) => t.disposition === disposition
    );
    if (matchingTemplate) {
      setSelectedTemplate(matchingTemplate);
      setMessageContent(processTemplate(matchingTemplate.content));
    } else if (allTemplates.length > 0) {
      setSelectedTemplate(allTemplates[0]);
      setMessageContent(processTemplate(allTemplates[0].content));
    }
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
    setSelectedTemplate(template);
    setMessageContent(processTemplate(template.content));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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

  const handleSkip = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onClose();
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
            <ThemedText type="h4">Send SMS</ThemedText>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Feather name="x" size={24} color={theme.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.recipientRow}>
            <Feather name="user" size={16} color={theme.textSecondary} />
            <ThemedText style={{ color: theme.textSecondary }}>
              To: {lead.firstName} {lead.lastName}
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.primary }}>
              {lead.phone}
            </ThemedText>
          </View>

          <View style={styles.templatesSection}>
            <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
              Templates
            </ThemedText>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.templatesList}
            >
              {templates.map((template) => (
                <Pressable
                  key={template.id}
                  style={[
                    styles.templateChip,
                    {
                      backgroundColor:
                        selectedTemplate?.id === template.id
                          ? theme.primary
                          : theme.surface,
                    },
                  ]}
                  onPress={() => handleSelectTemplate(template)}
                >
                  <ThemedText
                    type="small"
                    style={{
                      color:
                        selectedTemplate?.id === template.id
                          ? "#000000"
                          : theme.text,
                    }}
                  >
                    {template.name}
                  </ThemedText>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          <View style={styles.messageSection}>
            <ThemedText type="small" style={[styles.label, { color: theme.textSecondary }]}>
              Message
            </ThemedText>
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
            <ThemedText
              type="small"
              style={[styles.charCount, { color: theme.textSecondary }]}
            >
              {messageContent.length} characters
            </ThemedText>
          </View>

          <View style={styles.actions}>
            <Pressable
              style={[styles.skipButton, { borderColor: theme.border }]}
              onPress={handleSkip}
            >
              <ThemedText style={{ color: theme.textSecondary }}>Skip</ThemedText>
            </Pressable>
            <Button onPress={handleSendSMS} style={styles.sendButton}>
              Open SMS App
            </Button>
          </View>

          {Platform.OS === "web" ? (
            <ThemedText
              type="small"
              style={[styles.webNote, { color: theme.textSecondary }]}
            >
              SMS sending requires Expo Go on a real device
            </ThemedText>
          ) : null}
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
    maxHeight: "80%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  closeButton: {
    padding: Spacing.xs,
  },
  recipientRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  templatesSection: {
    marginBottom: Spacing.lg,
  },
  label: {
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  templatesList: {
    gap: Spacing.sm,
  },
  templateChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  messageSection: {
    marginBottom: Spacing.lg,
  },
  messageInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: 16,
    minHeight: 120,
    textAlignVertical: "top",
  },
  charCount: {
    textAlign: "right",
    marginTop: Spacing.xs,
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  skipButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderRadius: BorderRadius.full,
  },
  sendButton: {
    flex: 2,
  },
  webNote: {
    textAlign: "center",
    marginTop: Spacing.lg,
  },
});
