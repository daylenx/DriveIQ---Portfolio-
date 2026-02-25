import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import AuthScreen from "@/screens/AuthScreen";
import VerifyEmailScreen from "@/screens/VerifyEmailScreen";
import AddVehicleModal from "@/screens/AddVehicleModal";
import LogMaintenanceModal from "@/screens/LogMaintenanceModal";
import UpdateOdometerModal from "@/screens/UpdateOdometerModal";
import VehicleSettingsModal from "@/screens/VehicleSettingsModal";
import UsageIntentScreen from "@/screens/UsageIntentScreen";
import PricingScreen from "@/screens/PricingScreen";
import FamilyManagementScreen from "@/screens/FamilyManagementScreen";
import FleetDashboardScreen from "@/screens/FleetDashboardScreen";
import LegalScreen from "@/screens/LegalScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { useAuth } from "@/context/AuthContext";
import { ActivityIndicator, View } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { MaintenanceTask } from "@/types";

export type RootStackParamList = {
  Main: undefined;
  Auth: undefined;
  VerifyEmail: undefined;
  UsageIntent: undefined;
  Pricing: undefined;
  Legal: { type: 'terms' | 'privacy' };
  FamilyManagement: undefined;
  FleetDashboard: undefined;
  AddVehicle: { vehicleId?: string } | undefined;
  LogMaintenance: { task?: MaintenanceTask };
  UpdateOdometer: { vehicleId: string };
  VehicleSettings: { vehicleId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();
  const { user, isLoading, needsOnboarding, emailVerified, pendingVerification } = useAuth();
  const { theme } = useTheme();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.backgroundRoot }}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const showVerifyScreen = user && pendingVerification && !emailVerified;

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {user ? (
        showVerifyScreen ? (
          <Stack.Screen
            name="VerifyEmail"
            component={VerifyEmailScreen}
            options={{ headerShown: false }}
          />
        ) : needsOnboarding ? (
          <Stack.Screen
            name="UsageIntent"
            component={UsageIntentScreen}
            options={{ headerShown: false }}
          />
        ) : (
          <>
            <Stack.Screen
              name="Main"
              component={MainTabNavigator}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Pricing"
              component={PricingScreen}
              options={{
                presentation: "modal",
                headerTitle: "Plans",
              }}
            />
            <Stack.Screen
              name="Legal"
              component={LegalScreen}
              options={({ route }) => ({
                presentation: "modal",
                headerTitle: route.params?.type === 'terms' ? 'Terms of Use' : 'Privacy Policy',
              })}
            />
            <Stack.Screen
              name="FamilyManagement"
              component={FamilyManagementScreen}
              options={{
                presentation: "modal",
                headerTitle: "Members",
              }}
            />
            <Stack.Screen
              name="FleetDashboard"
              component={FleetDashboardScreen}
              options={{
                presentation: "modal",
                headerTitle: "Fleet Dashboard",
              }}
            />
            <Stack.Screen
              name="AddVehicle"
              component={AddVehicleModal}
              options={{
                presentation: "modal",
                headerTitle: "Add Vehicle",
              }}
            />
            <Stack.Screen
              name="LogMaintenance"
              component={LogMaintenanceModal}
              options={{
                presentation: "modal",
                headerTitle: "Log Service",
              }}
            />
            <Stack.Screen
              name="UpdateOdometer"
              component={UpdateOdometerModal}
              options={{
                presentation: "modal",
                headerTitle: "Update Odometer",
              }}
            />
            <Stack.Screen
              name="VehicleSettings"
              component={VehicleSettingsModal}
              options={{
                presentation: "modal",
                headerTitle: "Vehicle Settings",
              }}
            />
          </>
        )
      ) : (
        <>
          <Stack.Screen
            name="Auth"
            component={AuthScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Legal"
            component={LegalScreen}
            options={({ route }) => ({
              presentation: "modal",
              headerTitle: route.params?.type === 'terms' ? 'Terms of Use' : 'Privacy Policy',
            })}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
