export interface FleetExportData {
  fleetName: string;
  vehicles: Array<{
    name: string;
    year: number;
    make: string;
    model: string;
    vin: string;
    type: string;
    odometer: number;
    odometerUnit: string;
    isActive: boolean;
    assignedDriver?: string;
    lastUpdated: string;
  }>;
  serviceLogs: Array<{
    vehicleName: string;
    serviceType: string;
    date: string;
    odometer: number;
    odometerUnit: string;
    cost: number;
    vendor?: string;
    notes?: string;
    category?: string;
  }>;
  members: Array<{
    name: string;
    email: string;
    role: string;
    joinedAt: string;
    assignedVehicles: number;
  }>;
  costSummary: {
    monthlyTotal: number;
    ytdTotal: number;
    categoryBreakdown: Record<string, number>;
  };
}

export async function exportFleetToGoogleSheets(data: FleetExportData): Promise<string> {
  const fakeId = 'demo-spreadsheet-' + Date.now();
  console.log(`[Demo Mode] Would export fleet "${data.fleetName}" to Google Sheets`);
  return `https://docs.google.com/spreadsheets/d/${fakeId}`;
}
