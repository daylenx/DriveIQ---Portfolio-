import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Pressable, Image, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHeaderHeight } from '@react-navigation/elements';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Card } from '@/components/Card';
import { useTheme } from '@/hooks/useTheme';
import { useData } from '@/context/DataContext';
import { Spacing, BorderRadius, Colors } from '@/constants/theme';
import { formatDate, formatCurrency } from '@/lib/storage';
import { LogsStackParamList } from '@/navigation/LogsStackNavigator';
import { crossPlatformAlert } from '@/utils/alert';

type RouteProps = RouteProp<LogsStackParamList, 'LogDetail'>;
type NavProp = NativeStackNavigationProp<LogsStackParamList>;

export default function LogDetailScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProps>();
  const { serviceLogs, vehicles, updateServiceLog, removeServiceLog } = useData();

  const log = serviceLogs.find((l) => l.id === route.params.logId);
  const vehicle = log ? vehicles.find((v) => v.id === log.vehicleId) : null;
  const unitLabel = vehicle?.odometerUnit === 'km' ? 'km' : 'mi';

  const [editingCost, setEditingCost] = useState(false);
  const [costInput, setCostInput] = useState('');
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesInput, setNotesInput] = useState('');
  const [saving, setSaving] = useState(false);

  if (!log) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText>Log not found</ThemedText>
      </ThemedView>
    );
  }

  const handleEditCost = () => {
    setCostInput(log.cost ? String(log.cost) : '');
    setEditingCost(true);
  };

  const handleSaveCost = async () => {
    const parsed = parseFloat(costInput.replace(/[$,]/g, ''));
    if (isNaN(parsed) || parsed < 0) {
      crossPlatformAlert('Invalid Cost', 'Please enter a valid dollar amount.');
      return;
    }
    setSaving(true);
    try {
      await updateServiceLog(log.id, { cost: parsed });
      setEditingCost(false);
    } catch (e) {
      crossPlatformAlert('Error', 'Failed to update cost.');
    }
    setSaving(false);
  };

  const handleEditNotes = () => {
    setNotesInput(log.notes || '');
    setEditingNotes(true);
  };

  const handleSaveNotes = async () => {
    setSaving(true);
    try {
      await updateServiceLog(log.id, { notes: notesInput.trim() || undefined });
      setEditingNotes(false);
    } catch (e) {
      crossPlatformAlert('Error', 'Failed to update notes.');
    }
    setSaving(false);
  };

  const handleDelete = () => {
    crossPlatformAlert(
      'Delete Service Log',
      'Are you sure you want to delete this service record?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await removeServiceLog(log.id);
            navigation.goBack();
          },
        },
      ]
    );
  };

  const colors = isDark ? Colors.dark : Colors.light;

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: insets.bottom + Spacing.xl,
          paddingHorizontal: Spacing.lg,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
      >
        <Card style={styles.mainCard}>
          <View style={styles.header}>
            <View style={[styles.icon, { backgroundColor: theme.primary }]}>
              <Feather name="tool" size={28} color="#FFFFFF" />
            </View>
            <ThemedText type="h2">{log.taskName}</ThemedText>
          </View>

          <View style={styles.detailsGrid}>
            <View style={styles.detailItem}>
              <Feather name="calendar" size={18} color={theme.textSecondary} />
              <View style={{ flex: 1 }}>
                <ThemedText type="small" style={{ color: theme.textSecondary }}>Date</ThemedText>
                <ThemedText type="body">{formatDate(log.date)}</ThemedText>
              </View>
            </View>
            <View style={styles.detailItem}>
              <Feather name="activity" size={18} color={theme.textSecondary} />
              <View style={{ flex: 1 }}>
                <ThemedText type="small" style={{ color: theme.textSecondary }}>Odometer</ThemedText>
                <ThemedText type="body">{log.odometer.toLocaleString()} {unitLabel}</ThemedText>
              </View>
            </View>

            {editingCost ? (
              <View style={styles.editRow}>
                <Feather name="dollar-sign" size={18} color={theme.textSecondary} />
                <View style={{ flex: 1 }}>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>Cost</ThemedText>
                  <TextInput
                    style={[styles.editInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.backgroundSecondary }]}
                    value={costInput}
                    onChangeText={setCostInput}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={theme.textSecondary}
                    autoFocus
                  />
                </View>
                <View style={styles.editActions}>
                  <Pressable onPress={handleSaveCost} disabled={saving} style={[styles.editBtn, { backgroundColor: theme.primary }]}>
                    <Feather name="check" size={16} color="#FFF" />
                  </Pressable>
                  <Pressable onPress={() => setEditingCost(false)} style={[styles.editBtn, { backgroundColor: theme.backgroundSecondary }]}>
                    <Feather name="x" size={16} color={theme.textSecondary} />
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable onPress={handleEditCost} style={styles.detailItem}>
                <Feather name="dollar-sign" size={18} color={theme.textSecondary} />
                <View style={{ flex: 1 }}>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>Cost</ThemedText>
                  <ThemedText type="body">
                    {log.cost ? formatCurrency(log.cost) : 'Tap to add cost'}
                  </ThemedText>
                </View>
                <Feather name="edit-2" size={16} color={theme.textSecondary} />
              </Pressable>
            )}
          </View>
        </Card>

        <Card style={styles.vehicleCard}>
          <View style={styles.vehicleRow}>
            <View style={[styles.vehicleIcon, { backgroundColor: theme.backgroundSecondary }]}>
              <Feather name="truck" size={24} color={theme.primary} />
            </View>
            <View style={styles.vehicleInfo}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>Vehicle</ThemedText>
              <ThemedText type="body" style={{ fontWeight: '500' }}>
                {vehicle
                  ? vehicle.nickname || `${vehicle.year} ${vehicle.make} ${vehicle.model}`
                  : 'Unknown'}
              </ThemedText>
            </View>
          </View>
        </Card>

        {editingNotes ? (
          <Card style={styles.notesCard}>
            <ThemedText type="h4" style={styles.sectionTitle}>Notes</ThemedText>
            <TextInput
              style={[styles.notesEditInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.backgroundSecondary }]}
              value={notesInput}
              onChangeText={setNotesInput}
              placeholder="Add notes..."
              placeholderTextColor={theme.textSecondary}
              multiline
              autoFocus
            />
            <View style={styles.notesEditActions}>
              <Pressable onPress={handleSaveNotes} disabled={saving} style={[styles.saveBtn, { backgroundColor: theme.primary }]}>
                <ThemedText type="body" style={{ color: '#FFF', fontWeight: '600' }}>Save</ThemedText>
              </Pressable>
              <Pressable onPress={() => setEditingNotes(false)} style={[styles.saveBtn, { backgroundColor: theme.backgroundSecondary }]}>
                <ThemedText type="body" style={{ color: theme.textSecondary }}>Cancel</ThemedText>
              </Pressable>
            </View>
          </Card>
        ) : (
          <Pressable onPress={handleEditNotes}>
            <Card style={styles.notesCard}>
              <View style={styles.notesHeader}>
                <ThemedText type="h4">Notes</ThemedText>
                <Feather name="edit-2" size={16} color={theme.textSecondary} />
              </View>
              <ThemedText type="body" style={{ color: theme.textSecondary }}>
                {log.notes || 'Tap to add notes'}
              </ThemedText>
            </Card>
          </Pressable>
        )}

        {log.receiptUri ? (
          <Card style={styles.receiptCard}>
            <ThemedText type="h4" style={styles.sectionTitle}>Receipt</ThemedText>
            <Image
              source={{ uri: log.receiptUri }}
              style={styles.receiptImage}
              resizeMode="cover"
            />
          </Card>
        ) : null}

        <Pressable
          onPress={handleDelete}
          style={[styles.deleteButton, { backgroundColor: theme.backgroundDefault }]}
        >
          <Feather name="trash-2" size={20} color={colors.danger} />
          <ThemedText type="body" style={{ color: colors.danger, fontWeight: '500' }}>
            Delete Service Log
          </ThemedText>
        </Pressable>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  mainCard: {
    marginBottom: Spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  icon: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  detailsGrid: {
    gap: Spacing.lg,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  editInput: {
    height: 40,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    marginTop: 4,
    fontSize: 16,
  },
  editActions: {
    flexDirection: 'row',
    gap: Spacing.xs,
    alignItems: 'flex-end',
  },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleCard: {
    marginBottom: Spacing.lg,
  },
  vehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  vehicleIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleInfo: {
    flex: 1,
  },
  notesCard: {
    marginBottom: Spacing.lg,
  },
  notesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  notesEditInput: {
    minHeight: 80,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    fontSize: 16,
    textAlignVertical: 'top',
  },
  notesEditActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  saveBtn: {
    flex: 1,
    height: 40,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptCard: {
    marginBottom: Spacing.xl,
  },
  receiptImage: {
    width: '100%',
    height: 200,
    borderRadius: BorderRadius.sm,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: BorderRadius.sm,
  },
});
