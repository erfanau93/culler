import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  Modal,
  Pressable,
  TextInput,
  Linking,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { addTimelineEvent } from "@/lib/storage";
import type { Lead, DispositionType } from "@/types";

interface EmailTemplateModalProps {
  visible: boolean;
  onClose: () => void;
  lead: Lead | null;
  disposition?: DispositionType;
}

const emailTemplates: Record<string, { subject: string; body: string }> = {
  follow_up: {
    subject: "Following up on our conversation",
    body: `Hi {{firstName}},

Thanks for taking the time to chat today. As we discussed, I wanted to follow up with more information.

Please let me know if you have any questions or if there's a better time to reconnect.

Best regards`,
  },
  meeting_booked: {
    subject: "Meeting Confirmation",
    body: `Hi {{firstName}},

Great speaking with you! I'm looking forward to our upcoming meeting.

In the meantime, please don't hesitate to reach out if you have any questions.

Best regards`,
  },
  default: {
    subject: "Following up",
    body: `Hi {{firstName}},

Thank you for your time today. I wanted to follow up on our conversation.

Please let me know if you have any questions.

Best regards`,
  },
};

export function EmailTemplateModal({
  visible,
  onClose,
  lead,
  disposition,
}: EmailTemplateModalProps) {
  const { theme } = useTheme();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  useEffect(() => {
    if (visible && lead) {
      const template =
        emailTemplates[disposition || ""] || emailTemplates.default;
      setSubject(processTemplate(template.subject));
      setBody(processTemplate(template.body));
    }
  }, [visible, lead, disposition]);

  const processTemplate = (content: string): string => {
    if (!lead) return content;
    return content
      .replace(/\{\{firstName\}\}/g, lead.firstName)
      .replace(/\{\{lastName\}\}/g, lead.lastName)
      .replace(/\{\{company\}\}/g, lead.company || "your company")
      .replace(/\{\{phone\}\}/g, lead.phone)
      .replace(/\{\{email\}\}/g, lead.email || "");
  };

  const handleOpenEmail = async () => {
    if (!lead?.email || !body.trim()) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (Platform.OS !== "web") {
      const mailtoUrl = `mailto:${lead.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      const canOpen = await Linking.canOpenURL(mailtoUrl);
      if (canOpen) {
        await Linking.openURL(mailtoUrl);

        await addTimelineEvent({
          leadId: lead.id,
          type: "email",
          data: {
            content: `Subject: ${subject}`,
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
            <ThemedText type="h4">Send Email</ThemedText>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Feather name="x" size={24} color={theme.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.recipientRow}>
            <Feather name="mail" size={16} color={theme.textSecondary} />
            <ThemedText style={{ color: theme.textSecondary }}>
              To: {lead.firstName} {lead.lastName}
            </ThemedText>
            {lead.email ? (
              <ThemedText type="small" style={{ color: theme.primary }}>
                {lead.email}
              </ThemedText>
            ) : (
              <ThemedText type="small" style={{ color: theme.error }}>
                No email
              </ThemedText>
            )}
          </View>

          <View style={styles.fieldSection}>
            <ThemedText
              type="small"
              style={[styles.label, { color: theme.textSecondary }]}
            >
              Subject
            </ThemedText>
            <TextInput
              style={[
                styles.subjectInput,
                {
                  backgroundColor: theme.surface,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              value={subject}
              onChangeText={setSubject}
              placeholder="Email subject..."
              placeholderTextColor={theme.textSecondary}
            />
          </View>

          <View style={styles.fieldSection}>
            <ThemedText
              type="small"
              style={[styles.label, { color: theme.textSecondary }]}
            >
              Body
            </ThemedText>
            <TextInput
              style={[
                styles.bodyInput,
                {
                  backgroundColor: theme.surface,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              value={body}
              onChangeText={setBody}
              multiline
              placeholder="Type your email..."
              placeholderTextColor={theme.textSecondary}
            />
          </View>

          <View style={styles.actions}>
            <Pressable
              style={[styles.skipButton, { borderColor: theme.border }]}
              onPress={handleSkip}
            >
              <ThemedText style={{ color: theme.textSecondary }}>Skip</ThemedText>
            </Pressable>
            <Button
              onPress={handleOpenEmail}
              style={styles.sendButton}
              disabled={!lead.email}
            >
              Open Email App
            </Button>
          </View>

          {Platform.OS === "web" ? (
            <ThemedText
              type="small"
              style={[styles.webNote, { color: theme.textSecondary }]}
            >
              Email composing requires Expo Go on a real device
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
    maxHeight: "85%",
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
  fieldSection: {
    marginBottom: Spacing.lg,
  },
  label: {
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  subjectInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: 16,
  },
  bodyInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: 16,
    minHeight: 160,
    textAlignVertical: "top",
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
