import React, { useState } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  Alert,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as LegacyFileSystem from "expo-file-system/legacy";
import * as Haptics from "expo-haptics";
import { Picker } from "@react-native-picker/picker";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { saveCampaign, saveLeads, updateCampaign } from "@/lib/storage";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";

type FieldType = "firstName" | "lastName" | "phone" | "email" | "company" | "skip";

interface ColumnMapping {
  columnIndex: number;
  columnHeader: string;
  mappedField: FieldType;
}

const FIELD_OPTIONS: { value: FieldType; label: string }[] = [
  { value: "skip", label: "Skip this column" },
  { value: "firstName", label: "First Name" },
  { value: "lastName", label: "Last Name" },
  { value: "phone", label: "Phone (required)" },
  { value: "email", label: "Email" },
  { value: "company", label: "Company" },
];

interface CampaignSetupScreenProps {
  navigation: any;
}

interface ParsedLead {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  company?: string;
}

export default function CampaignSetupScreen({
  navigation,
}: CampaignSetupScreenProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  const [campaignName, setCampaignName] = useState("");
  const [fileName, setFileName] = useState("");
  const [parsedLeads, setParsedLeads] = useState<ParsedLead[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [csvPreview, setCsvPreview] = useState<string[][]>([]);
  const [csvData, setCsvData] = useState<string[][]>([]);
  const [columnMappings, setColumnMappings] = useState<ColumnMapping[]>([]);
  const [showMapping, setShowMapping] = useState(false);

  const parseCSV = (content: string): string[][] => {
    const lines = content.trim().split("\n");
    return lines.map((line) => {
      const result: string[] = [];
      let current = "";
      let inQuotes = false;

      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === "," && !inQuotes) {
          result.push(current.trim());
          current = "";
        } else {
          current += char;
        }
      }
      result.push(current.trim());
      return result;
    });
  };

  const normalizePhone = (phone: string): string => {
    return phone.replace(/\D/g, "");
  };

  const handlePickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["text/csv", "text/comma-separated-values", "application/csv"],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const file = result.assets[0];
      setFileName(file.name);

      if (Platform.OS === "web") {
        const response = await fetch(file.uri);
        const content = await response.text();
        processCSVContent(content, file.name);
      } else {
        const content = await LegacyFileSystem.readAsStringAsync(file.uri);
        processCSVContent(content, file.name);
      }
    } catch (error) {
      console.error("Error picking file:", error);
      if (Platform.OS === "web") {
        alert("Error reading file. Please try again.");
      } else {
        Alert.alert("Error", "Failed to read the file. Please try again.");
      }
    }
  };

  const processCSVContent = (content: string, filename: string) => {
    const rows = parseCSV(content);
    if (rows.length < 2) {
      if (Platform.OS === "web") {
        alert("CSV file appears to be empty or invalid.");
      } else {
        Alert.alert("Error", "CSV file appears to be empty or invalid.");
      }
      return;
    }

    setCsvData(rows);
    setCsvPreview(rows.slice(0, 6));

    const headers = rows[0];
    const mappings: ColumnMapping[] = headers.map((header, index) => {
      const h = header.toLowerCase().trim();
      let mappedField: FieldType = "skip";
      
      if (h.includes("first") && h.includes("name") || h === "firstname") {
        mappedField = "firstName";
      } else if (h.includes("last") && h.includes("name") || h === "lastname") {
        mappedField = "lastName";
      } else if (h.includes("phone") || h === "tel" || h === "mobile") {
        mappedField = "phone";
      } else if (h.includes("email") || h === "mail") {
        mappedField = "email";
      } else if (h.includes("company") || h.includes("business") || h.includes("org")) {
        mappedField = "company";
      }
      
      return {
        columnIndex: index,
        columnHeader: header,
        mappedField,
      };
    });

    setColumnMappings(mappings);
    setShowMapping(true);
    setParsedLeads([]);

    if (!campaignName) {
      const baseName = filename.replace(/\.csv$/i, "");
      setCampaignName(baseName);
    }
  };

  const handleMappingChange = (columnIndex: number, field: FieldType) => {
    setColumnMappings((prev) =>
      prev.map((mapping) =>
        mapping.columnIndex === columnIndex
          ? { ...mapping, mappedField: field }
          : mapping
      )
    );
  };

  const applyMapping = () => {
    const phoneMapping = columnMappings.find((m) => m.mappedField === "phone");
    if (!phoneMapping) {
      if (Platform.OS === "web") {
        alert("Please map at least one column to Phone.");
      } else {
        Alert.alert("Error", "Please map at least one column to Phone.");
      }
      return;
    }

    const firstNameIdx = columnMappings.find((m) => m.mappedField === "firstName")?.columnIndex ?? -1;
    const lastNameIdx = columnMappings.find((m) => m.mappedField === "lastName")?.columnIndex ?? -1;
    const phoneIdx = phoneMapping.columnIndex;
    const emailIdx = columnMappings.find((m) => m.mappedField === "email")?.columnIndex ?? -1;
    const companyIdx = columnMappings.find((m) => m.mappedField === "company")?.columnIndex ?? -1;

    const leads: ParsedLead[] = [];
    const seenPhones = new Set<string>();

    for (let i = 1; i < csvData.length; i++) {
      const row = csvData[i];
      const phone = normalizePhone(row[phoneIdx] || "");

      if (!phone || phone.length < 10 || seenPhones.has(phone)) {
        continue;
      }

      seenPhones.add(phone);

      leads.push({
        firstName: firstNameIdx >= 0 ? row[firstNameIdx] || "" : "",
        lastName: lastNameIdx >= 0 ? row[lastNameIdx] || "" : "",
        phone,
        email: emailIdx >= 0 ? row[emailIdx] || undefined : undefined,
        company: companyIdx >= 0 ? row[companyIdx] || undefined : undefined,
      });
    }

    setParsedLeads(leads);
    setShowMapping(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleImport = async () => {
    if (!campaignName.trim()) {
      if (Platform.OS === "web") {
        alert("Please enter a campaign name.");
      } else {
        Alert.alert("Error", "Please enter a campaign name.");
      }
      return;
    }

    if (parsedLeads.length === 0) {
      if (Platform.OS === "web") {
        alert("No valid leads found in the CSV.");
      } else {
        Alert.alert("Error", "No valid leads found in the CSV.");
      }
      return;
    }

    setIsLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const campaign = await saveCampaign({
        name: campaignName.trim(),
        leadCount: parsedLeads.length,
        calledCount: 0,
        isActive: true,
      });

      const leadsToSave = parsedLeads.map((lead) => ({
        ...lead,
        campaignId: campaign.id,
        status: "pending" as const,
      }));

      await saveLeads(leadsToSave);
      await updateCampaign(campaign.id, { leadCount: leadsToSave.length });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (error) {
      console.error("Error importing campaign:", error);
      if (Platform.OS === "web") {
        alert("Failed to import campaign. Please try again.");
      } else {
        Alert.alert("Error", "Failed to import campaign. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddSampleData = async () => {
    setIsLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const campaign = await saveCampaign({
        name: "Demo Campaign",
        leadCount: 5,
        calledCount: 0,
        isActive: true,
      });

      const sampleLeads = [
        { firstName: "John", lastName: "Smith", phone: "5551234567", email: "john@example.com", company: "Acme Corp" },
        { firstName: "Sarah", lastName: "Johnson", phone: "5552345678", email: "sarah@example.com", company: "TechStart" },
        { firstName: "Mike", lastName: "Williams", phone: "5553456789", email: "mike@example.com", company: "Global Industries" },
        { firstName: "Emily", lastName: "Brown", phone: "5554567890", email: "emily@example.com", company: "Creative Solutions" },
        { firstName: "David", lastName: "Wilson", phone: "5555678901", email: "david@example.com", company: "Wilson & Co" },
      ];

      const leadsToSave = sampleLeads.map((lead) => ({
        ...lead,
        campaignId: campaign.id,
        status: "pending" as const,
      }));

      await saveLeads(leadsToSave);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (error) {
      console.error("Error adding sample data:", error);
    } finally {
      setIsLoading(false);
    }
  };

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
        <ThemedText type="h4" style={styles.sectionTitle}>
          Campaign Name
        </ThemedText>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.surfaceVariant,
              color: theme.text,
              borderColor: theme.border,
            },
          ]}
          placeholder="Enter campaign name..."
          placeholderTextColor={theme.textSecondary}
          value={campaignName}
          onChangeText={setCampaignName}
        />
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.sectionTitle}>
          Import CSV
        </ThemedText>
        <ThemedText
          type="small"
          style={[styles.hint, { color: theme.textSecondary }]}
        >
          CSV should have columns: first_name, last_name, phone, email, company
        </ThemedText>

        <Pressable
          style={[
            styles.filePickerButton,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
          onPress={handlePickFile}
        >
          <Feather
            name={fileName ? "check-circle" : "upload"}
            size={24}
            color={fileName ? theme.success : theme.primary}
          />
          <View style={styles.filePickerText}>
            <ThemedText type="body">
              {fileName || "Select CSV file"}
            </ThemedText>
            {parsedLeads.length > 0 ? (
              <ThemedText type="small" style={{ color: theme.success }}>
                {parsedLeads.length} valid leads found
              </ThemedText>
            ) : null}
          </View>
        </Pressable>
      </View>

      {showMapping && columnMappings.length > 0 ? (
        <View style={styles.section}>
          <ThemedText type="h4" style={styles.sectionTitle}>
            Map Columns
          </ThemedText>
          <ThemedText
            type="small"
            style={[styles.hint, { color: theme.textSecondary }]}
          >
            Select which field each CSV column should map to
          </ThemedText>
          
          <View style={[styles.mappingContainer, { backgroundColor: theme.surface }]}>
            {columnMappings.map((mapping) => (
              <View
                key={mapping.columnIndex}
                style={[styles.mappingRow, { borderBottomColor: theme.border }]}
              >
                <View style={styles.mappingHeader}>
                  <ThemedText type="body" numberOfLines={1} style={styles.columnName}>
                    {mapping.columnHeader}
                  </ThemedText>
                  {csvData[1] && csvData[1][mapping.columnIndex] ? (
                    <ThemedText
                      type="small"
                      style={{ color: theme.textSecondary }}
                      numberOfLines={1}
                    >
                      e.g. "{csvData[1][mapping.columnIndex]}"
                    </ThemedText>
                  ) : null}
                </View>
                <View style={[styles.pickerWrapper, { backgroundColor: theme.surfaceVariant, borderColor: theme.border }]}>
                  <Picker
                    selectedValue={mapping.mappedField}
                    onValueChange={(value) => handleMappingChange(mapping.columnIndex, value as FieldType)}
                    style={[styles.picker, { color: theme.text }]}
                    dropdownIconColor={theme.textSecondary}
                  >
                    {FIELD_OPTIONS.map((option) => (
                      <Picker.Item
                        key={option.value}
                        label={option.label}
                        value={option.value}
                        color={Platform.OS === "ios" ? theme.text : undefined}
                      />
                    ))}
                  </Picker>
                </View>
              </View>
            ))}
          </View>

          <Button onPress={applyMapping} style={{ marginTop: Spacing.md }}>
            Apply Mapping
          </Button>
        </View>
      ) : null}

      {csvPreview.length > 0 && !showMapping ? (
        <View style={styles.section}>
          <View style={styles.previewHeader}>
            <ThemedText type="h4" style={styles.sectionTitle}>
              Preview
            </ThemedText>
            <Pressable onPress={() => setShowMapping(true)}>
              <ThemedText type="small" style={{ color: theme.primary }}>
                Edit Mapping
              </ThemedText>
            </Pressable>
          </View>
          <View
            style={[styles.previewContainer, { backgroundColor: theme.surface }]}
          >
            {csvPreview.slice(0, 4).map((row, idx) => (
              <View
                key={idx}
                style={[
                  styles.previewRow,
                  idx === 0 && styles.previewHeaderRow,
                ]}
              >
                {row.slice(0, 4).map((cell, cellIdx) => (
                  <ThemedText
                    key={cellIdx}
                    type="small"
                    style={[
                      styles.previewCell,
                      idx === 0 && { fontWeight: "600" },
                      { color: idx === 0 ? theme.text : theme.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {cell || "-"}
                  </ThemedText>
                ))}
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button
          onPress={handleImport}
          disabled={!campaignName.trim() || parsedLeads.length === 0 || isLoading}
        >
          {isLoading ? "Importing..." : `Import ${parsedLeads.length} Leads`}
        </Button>

        <Pressable
          style={styles.sampleDataButton}
          onPress={handleAddSampleData}
          disabled={isLoading}
        >
          <Feather name="database" size={16} color={theme.primary} />
          <ThemedText type="small" style={{ color: theme.primary }}>
            Add Sample Data
          </ThemedText>
        </Pressable>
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
    marginBottom: Spacing.xs,
  },
  hint: {
    marginBottom: Spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: 16,
  },
  filePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderWidth: 2,
    borderStyle: "dashed",
    borderRadius: BorderRadius.md,
  },
  filePickerText: {
    flex: 1,
    gap: 4,
  },
  mappingContainer: {
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  mappingRow: {
    padding: Spacing.md,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  mappingHeader: {
    gap: 2,
  },
  columnName: {
    fontWeight: "600",
  },
  pickerWrapper: {
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    overflow: "hidden",
  },
  picker: {
    height: Platform.OS === "ios" ? 120 : 48,
    marginHorizontal: Platform.OS === "ios" ? 0 : -8,
  },
  previewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  previewContainer: {
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  previewRow: {
    flexDirection: "row",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  previewHeaderRow: {
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  previewCell: {
    flex: 1,
    paddingRight: Spacing.sm,
  },
  actions: {
    gap: Spacing.lg,
    marginTop: Spacing.lg,
  },
  sampleDataButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
});
