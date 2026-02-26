export interface MaintenanceReminderEvent {
  vehicleName: string;
  serviceType: string;
  dueDate: Date;
  dueMileage?: number;
  odometerUnit?: string;
  notes?: string;
}

export async function createMaintenanceReminder(reminder: MaintenanceReminderEvent): Promise<string> {
  const fakeId = 'demo-event-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  console.log(`[Demo Mode] Would create calendar reminder: ${reminder.serviceType} for ${reminder.vehicleName}`);
  return fakeId;
}

export async function syncMaintenanceReminders(reminders: MaintenanceReminderEvent[]): Promise<{
  created: number;
  errors: string[];
}> {
  console.log(`[Demo Mode] Would sync ${reminders.length} reminders to Google Calendar`);
  return {
    created: reminders.length,
    errors: [],
  };
}

export async function listDriveIQEvents(): Promise<Array<{
  id: string;
  summary: string;
  date: string;
}>> {
  console.log('[Demo Mode] Would list DriveIQ calendar events');
  return [
    {
      id: 'demo-event-001',
      summary: '[DriveIQ] Oil Change - Daily Driver',
      date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    },
    {
      id: 'demo-event-002',
      summary: '[DriveIQ] Tire Rotation - Weekend Warrior',
      date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    },
  ];
}

export async function deleteMaintenanceReminder(eventId: string): Promise<void> {
  console.log(`[Demo Mode] Would delete calendar event: ${eventId}`);
}
