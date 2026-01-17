import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import MainTabNavigator from "@/navigation/MainTabNavigator";
import LeadProfileScreen from "@/screens/LeadProfileScreen";
import CampaignSetupScreen from "@/screens/CampaignSetupScreen";
import SettingsScreen from "@/screens/SettingsScreen";
import CalendarScreen from "@/screens/CalendarScreen";
import ClientsWonScreen from "@/screens/ClientsWonScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type RootStackParamList = {
  Main: undefined;
  LeadProfile: { leadId: string };
  CampaignSetup: undefined;
  Settings: undefined;
  Calendar: undefined;
  ClientsWon: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Main"
        component={MainTabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="LeadProfile"
        component={LeadProfileScreen}
        options={{
          headerTitle: "Lead Details",
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="CampaignSetup"
        component={CampaignSetupScreen}
        options={{
          headerTitle: "Import Campaign",
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          headerTitle: "Settings",
        }}
      />
      <Stack.Screen
        name="Calendar"
        component={CalendarScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="ClientsWon"
        component={ClientsWonScreen}
        options={{
          headerShown: false,
        }}
      />
    </Stack.Navigator>
  );
}
