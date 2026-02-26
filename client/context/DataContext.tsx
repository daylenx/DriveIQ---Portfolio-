/**
 * DataContext.tsx - Core data management layer for DriveIQ (Portfolio Demo)
 * 
 * This is a mock version that uses in-memory state instead of Firestore.
 * Pre-populated with realistic demo data for portfolio presentation.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Vehicle, MaintenanceTask, ServiceLog, DashboardTask, Tip, PlanId } from '@/types';
import { PLANS, getSuggestedUpgrade } from '@/constants/plans';
import { PAYWALLS_ENABLED, DEV_PREVIEW_PAYWALL } from '@/constants/featureFlags';
import { defaultMaintenanceLibrary } from '@/data/maintenanceLibrary';
import Tips from '@/data/Tips.json';
import { useAuth } from './AuthContext';
import { generateId, getActiveVehicleId, setActiveVehicleId as setActiveVehicleIdStorage } from '@/lib/storage';

export interface CanAddVehicleResult {
  allowed: boolean;
  reason?: string;
  suggestedPlan?: PlanId;
}

interface DataContextType {
  vehicles: Vehicle[];
  activeVehicle: Vehicle | null;
  maintenanceTasks: MaintenanceTask[];
  serviceLogs: ServiceLog[];
  dashboardTasks: DashboardTask[];
  tipOfTheDay: Tip;
  isLoading: boolean;
  canAddVehicle: () => CanAddVehicleResult;
  addVehicle: (vehicle: Omit<Vehicle, 'id' | 'userId' | 'isActive' | 'createdAt' | 'updatedAt'>) => Promise<Vehicle>;
  updateVehicle: (vehicle: Vehicle) => Promise<void>;
  removeVehicle: (vehicleId: string) => Promise<void>;
  setActiveVehicle: (vehicleId: string | null) => Promise<void>;
  updateOdometer: (vehicleId: string, newOdometer: number) => Promise<void>;
  logService: (log: Omit<ServiceLog, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
  updateServiceLog: (logId: string, updates: Partial<Pick<ServiceLog, 'cost' | 'notes' | 'receiptUri'>>) => Promise<void>;
  removeServiceLog: (logId: string) => Promise<void>;
  refreshData: () => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

const DAY_MS = 24 * 60 * 60 * 1000;
const MONTH_MS = 30 * DAY_MS;

function getTipOfTheDay(): Tip {
  const today = new Date();
  const dayOfYear = Math.floor(
    (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24)
  );
  const tips = Tips as Tip[];
  return tips[dayOfYear % tips.length];
}

function createDemoVehicles(): Vehicle[] {
  const now = Date.now();
  return [
    {
      id: 'v-001',
      userId: 'demo-user-001',
      nickname: 'Daily Driver',
      vehicleType: 'car',
      year: 2021,
      make: 'Honda',
      model: 'Civic',
      currentOdometer: 34250,
      odometerUnit: 'mi',
      isActive: true,
      createdAt: now - 90 * DAY_MS,
      updatedAt: now - 2 * DAY_MS,
      lastOdometerUpdate: now - 2 * DAY_MS,
      ownerType: 'personal',
    },
    {
      id: 'v-002',
      userId: 'demo-user-001',
      nickname: 'Weekend Warrior',
      vehicleType: 'pickup',
      year: 2019,
      make: 'Toyota',
      model: 'Tacoma',
      trim: 'TRD Off-Road',
      currentOdometer: 52100,
      odometerUnit: 'mi',
      isActive: false,
      createdAt: now - 60 * DAY_MS,
      updatedAt: now - 5 * DAY_MS,
      lastOdometerUpdate: now - 5 * DAY_MS,
      ownerType: 'personal',
    },
  ];
}

function createDemoMaintenanceTasks(): MaintenanceTask[] {
  const now = Date.now();
  const tasks: MaintenanceTask[] = [];

  const v1Odometer = 34250;
  const v2Odometer = 52100;

  const v1Items = defaultMaintenanceLibrary.filter((item) => {
    if (!item.vehicleTypes) return true;
    return item.vehicleTypes.includes('car');
  });

  const v2Items = defaultMaintenanceLibrary.filter((item) => {
    if (!item.vehicleTypes) return true;
    return item.vehicleTypes.includes('pickup');
  });

  const v1Scenarios: Record<string, { lastOdo: number; lastDate: number; baseline: 'confirmed' | 'estimated' }> = {
    oil_change: { lastOdo: 31500, lastDate: now - 45 * DAY_MS, baseline: 'confirmed' },
    tire_rotation: { lastOdo: 30000, lastDate: now - 75 * DAY_MS, baseline: 'confirmed' },
    air_filter: { lastOdo: 20000, lastDate: now - 300 * DAY_MS, baseline: 'confirmed' },
    cabin_filter: { lastOdo: 20000, lastDate: now - 300 * DAY_MS, baseline: 'confirmed' },
    brake_pads: { lastOdo: 0, lastDate: now - 90 * DAY_MS, baseline: 'estimated' },
    wiper_blades: { lastOdo: 28000, lastDate: now - 120 * DAY_MS, baseline: 'confirmed' },
  };

  const v2Scenarios: Record<string, { lastOdo: number; lastDate: number; baseline: 'confirmed' | 'estimated' }> = {
    oil_change: { lastOdo: 47500, lastDate: now - 120 * DAY_MS, baseline: 'confirmed' },
    tire_rotation: { lastOdo: 50000, lastDate: now - 30 * DAY_MS, baseline: 'confirmed' },
    air_filter: { lastOdo: 45000, lastDate: now - 180 * DAY_MS, baseline: 'confirmed' },
    brake_pads: { lastOdo: 35000, lastDate: now - 365 * DAY_MS, baseline: 'confirmed' },
    transfer_case_fluid: { lastOdo: 30000, lastDate: now - 400 * DAY_MS, baseline: 'confirmed' },
  };

  for (const item of v1Items) {
    const taskId = `t-v1-${item.typeId}`;
    const scenario = v1Scenarios[item.typeId];

    let lastServiceOdometer: number | null = null;
    let lastServiceDate: number | null = null;
    let nextDueOdometer: number | null;
    let nextDueDate: number | null;
    let baselineType: 'confirmed' | 'estimated' = 'estimated';

    if (scenario) {
      lastServiceOdometer = scenario.lastOdo;
      lastServiceDate = scenario.lastDate;
      nextDueOdometer = scenario.lastOdo + item.milesInterval;
      nextDueDate = scenario.lastDate + item.monthsInterval * MONTH_MS;
      baselineType = scenario.baseline;
    } else {
      nextDueOdometer = v1Odometer + item.milesInterval;
      nextDueDate = now + item.monthsInterval * MONTH_MS;
    }

    tasks.push({
      id: taskId,
      vehicleId: 'v-001',
      userId: 'demo-user-001',
      typeId: item.typeId,
      name: item.name,
      category: item.category,
      description: item.description,
      milesInterval: item.milesInterval,
      monthsInterval: item.monthsInterval,
      lastServiceOdometer,
      lastServiceDate,
      nextDueOdometer,
      nextDueDate,
      baselineType,
      createdAt: now - 90 * DAY_MS,
      updatedAt: now - 2 * DAY_MS,
      ownerType: 'personal',
    });
  }

  for (const item of v2Items) {
    const taskId = `t-v2-${item.typeId}`;
    const scenario = v2Scenarios[item.typeId];

    let lastServiceOdometer: number | null = null;
    let lastServiceDate: number | null = null;
    let nextDueOdometer: number | null;
    let nextDueDate: number | null;
    let baselineType: 'confirmed' | 'estimated' = 'estimated';

    if (scenario) {
      lastServiceOdometer = scenario.lastOdo;
      lastServiceDate = scenario.lastDate;
      nextDueOdometer = scenario.lastOdo + item.milesInterval;
      nextDueDate = scenario.lastDate + item.monthsInterval * MONTH_MS;
      baselineType = scenario.baseline;
    } else {
      nextDueOdometer = v2Odometer + item.milesInterval;
      nextDueDate = now + item.monthsInterval * MONTH_MS;
    }

    tasks.push({
      id: taskId,
      vehicleId: 'v-002',
      userId: 'demo-user-001',
      typeId: item.typeId,
      name: item.name,
      category: item.category,
      description: item.description,
      milesInterval: item.milesInterval,
      monthsInterval: item.monthsInterval,
      lastServiceOdometer,
      lastServiceDate,
      nextDueOdometer,
      nextDueDate,
      baselineType,
      createdAt: now - 60 * DAY_MS,
      updatedAt: now - 5 * DAY_MS,
      ownerType: 'personal',
    });
  }

  return tasks;
}

function createDemoServiceLogs(): ServiceLog[] {
  const now = Date.now();
  return [
    {
      id: 'log-001',
      vehicleId: 'v-001',
      userId: 'demo-user-001',
      taskId: 't-v1-oil_change',
      taskName: 'Oil Change',
      category: 'Engine',
      date: now - 45 * DAY_MS,
      odometer: 31500,
      cost: 45.99,
      notes: 'Full synthetic 0W-20, OEM filter',
      createdAt: now - 45 * DAY_MS,
      ownerType: 'personal',
    },
    {
      id: 'log-002',
      vehicleId: 'v-001',
      userId: 'demo-user-001',
      taskId: 't-v1-tire_rotation',
      taskName: 'Tire Rotation',
      category: 'Tires',
      date: now - 75 * DAY_MS,
      odometer: 30000,
      cost: 25.00,
      createdAt: now - 75 * DAY_MS,
      ownerType: 'personal',
    },
    {
      id: 'log-003',
      vehicleId: 'v-001',
      userId: 'demo-user-001',
      taskId: 't-v1-wiper_blades',
      taskName: 'Wiper Blades',
      category: 'Visibility',
      date: now - 120 * DAY_MS,
      odometer: 28000,
      cost: 32.50,
      notes: 'Replaced front and rear blades',
      createdAt: now - 120 * DAY_MS,
      ownerType: 'personal',
    },
    {
      id: 'log-004',
      vehicleId: 'v-001',
      userId: 'demo-user-001',
      taskId: 't-v1-air_filter',
      taskName: 'Engine Air Filter',
      category: 'Engine',
      date: now - 300 * DAY_MS,
      odometer: 20000,
      cost: 18.99,
      createdAt: now - 300 * DAY_MS,
      ownerType: 'personal',
    },
    {
      id: 'log-005',
      vehicleId: 'v-002',
      userId: 'demo-user-001',
      taskId: 't-v2-oil_change',
      taskName: 'Oil Change',
      category: 'Engine',
      date: now - 120 * DAY_MS,
      odometer: 47500,
      cost: 62.50,
      notes: 'Synthetic blend 5W-30, Mobil 1 filter',
      createdAt: now - 120 * DAY_MS,
      ownerType: 'personal',
    },
    {
      id: 'log-006',
      vehicleId: 'v-002',
      userId: 'demo-user-001',
      taskId: 't-v2-tire_rotation',
      taskName: 'Tire Rotation',
      category: 'Tires',
      date: now - 30 * DAY_MS,
      odometer: 50000,
      cost: 30.00,
      notes: 'Rotated and balanced all 4 tires',
      createdAt: now - 30 * DAY_MS,
      ownerType: 'personal',
    },
    {
      id: 'log-007',
      vehicleId: 'v-002',
      userId: 'demo-user-001',
      taskId: 't-v2-brake_pads',
      taskName: 'Brake Pads',
      category: 'Brakes',
      date: now - 365 * DAY_MS,
      odometer: 35000,
      cost: 189.00,
      notes: 'Replaced front and rear pads, ceramic',
      createdAt: now - 365 * DAY_MS,
      ownerType: 'personal',
    },
    {
      id: 'log-008',
      vehicleId: 'v-002',
      userId: 'demo-user-001',
      taskId: 't-v2-air_filter',
      taskName: 'Engine Air Filter',
      category: 'Engine',
      date: now - 180 * DAY_MS,
      odometer: 45000,
      cost: 22.99,
      createdAt: now - 180 * DAY_MS,
      ownerType: 'personal',
    },
  ];
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [activeVehicleId, setActiveVehicleIdState] = useState<string | null>(null);
  const [maintenanceTasks, setMaintenanceTasks] = useState<MaintenanceTask[]>([]);
  const [serviceLogs, setServiceLogs] = useState<ServiceLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [tipOfTheDay] = useState<Tip>(getTipOfTheDay());

  useEffect(() => {
    if (!user) {
      setVehicles([]);
      setMaintenanceTasks([]);
      setServiceLogs([]);
      setActiveVehicleIdState(null);
      setIsLoading(false);
      return;
    }

    const demoVehicles = createDemoVehicles();
    const demoTasks = createDemoMaintenanceTasks();
    const demoLogs = createDemoServiceLogs();

    setVehicles(demoVehicles);
    setMaintenanceTasks(demoTasks);
    setServiceLogs(demoLogs);

    getActiveVehicleId().then((activeId) => {
      if (activeId && demoVehicles.some((v) => v.id === activeId)) {
        setActiveVehicleIdState(activeId);
      } else if (demoVehicles.length > 0) {
        const firstId = demoVehicles[0].id;
        setActiveVehicleIdState(firstId);
        setActiveVehicleIdStorage(firstId);
      }
    });

    setIsLoading(false);
  }, [user]);

  const activeVehicle = vehicles.find((v) => v.id === activeVehicleId) || null;

  /**
   * Computes dashboard-ready tasks with status indicators.
   * 
   * MAINTENANCE STATUS CALCULATION:
   * Each task can have two triggers - mileage-based and time-based.
   * Status is determined by whichever threshold is reached first:
   * 
   * OVERDUE: 
   *   - Miles remaining <= 0 (past nextDueOdometer), OR
   *   - Days remaining <= 0 (past nextDueDate)
   * 
   * DUE SOON:
   *   - Miles remaining <= 500 (within warning threshold), OR
   *   - Days remaining <= 14 (within 2-week warning window)
   * 
   * UPCOMING:
   *   - Neither overdue nor due soon conditions are met
   * 
   * Tasks are sorted by urgency: overdue first, then due soon, then upcoming.
   * Within each status group, tasks are sorted by miles remaining (closest first).
   */
  const dashboardTasks: DashboardTask[] = React.useMemo(() => {
    const now = Date.now();
    const tasks: DashboardTask[] = [];

    for (const task of maintenanceTasks) {
      const vehicle = vehicles.find((v) => v.id === task.vehicleId);
      if (!vehicle) continue;

      const vehicleName = vehicle.nickname || `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
      
      const milesRemaining = task.nextDueOdometer 
        ? task.nextDueOdometer - vehicle.currentOdometer 
        : null;
      const daysRemaining = task.nextDueDate 
        ? Math.floor((task.nextDueDate - now) / (24 * 60 * 60 * 1000)) 
        : null;

      let status: DashboardTask['status'] = 'upcoming';
      
      const isOverdueMiles = milesRemaining !== null && milesRemaining <= 0;
      const isOverdueTime = daysRemaining !== null && daysRemaining <= 0;
      const isDueSoonMiles = milesRemaining !== null && milesRemaining <= 500;
      const isDueSoonTime = daysRemaining !== null && daysRemaining <= 14;

      const isEstimatedBaseline = task.baselineType === 'estimated';
      
      if (isOverdueMiles || isOverdueTime) {
        status = isEstimatedBaseline ? 'dueSoon' : 'overdue';
      } else if (isDueSoonMiles || isDueSoonTime) {
        status = 'dueSoon';
      }

      tasks.push({
        ...task,
        status,
        milesRemaining,
        daysRemaining,
        vehicleName,
      });
    }

    return tasks.sort((a, b) => {
      const statusOrder = { overdue: 0, dueSoon: 1, upcoming: 2 };
      if (statusOrder[a.status] !== statusOrder[b.status]) {
        return statusOrder[a.status] - statusOrder[b.status];
      }
      return (a.milesRemaining || Infinity) - (b.milesRemaining || Infinity);
    });
  }, [maintenanceTasks, vehicles]);

  async function addVehicle(vehicleData: Omit<Vehicle, 'id' | 'userId' | 'isActive' | 'createdAt' | 'updatedAt'>): Promise<Vehicle> {
    if (!user) throw new Error('User not authenticated');

    const now = Date.now();
    const vehicleId = generateId();
    
    const isFleetUser = user.fleetId && user.accountType === 'fleet';
    const effectiveFleetId = vehicleData.fleetId || (isFleetUser ? user.fleetId : undefined);
    const effectiveOwnerType = effectiveFleetId ? 'fleet' : (vehicleData.ownerType || 'personal');
    
    const vehicle: Vehicle = {
      ...vehicleData,
      id: vehicleId,
      userId: user.id,
      isActive: vehicles.length === 0,
      createdAt: now,
      updatedAt: now,
      lastOdometerUpdate: now,
      ownerType: effectiveOwnerType,
      ...(effectiveFleetId && { fleetId: effectiveFleetId }),
    };

    const applicableTasks = defaultMaintenanceLibrary.filter((item) => {
      if (!item.vehicleTypes) return true;
      return item.vehicleTypes.includes(vehicleData.vehicleType);
    });

    const newTasks: MaintenanceTask[] = [];
    for (const item of applicableTasks) {
      const taskId = generateId();
      const task: MaintenanceTask = {
        id: taskId,
        vehicleId: vehicleId,
        userId: user.id,
        typeId: item.typeId,
        name: item.name,
        category: item.category,
        description: item.description,
        milesInterval: item.milesInterval,
        monthsInterval: item.monthsInterval,
        lastServiceOdometer: null,
        lastServiceDate: null,
        nextDueOdometer: vehicleData.currentOdometer + item.milesInterval,
        nextDueDate: now + item.monthsInterval * 30 * 24 * 60 * 60 * 1000,
        baselineType: 'estimated',
        createdAt: now,
        updatedAt: now,
        ownerType: effectiveOwnerType,
        ...(effectiveFleetId && { fleetId: effectiveFleetId }),
      };
      newTasks.push(task);
    }

    setVehicles((prev) => [vehicle, ...prev]);
    setMaintenanceTasks((prev) => [...prev, ...newTasks]);

    if (!activeVehicleId) {
      setActiveVehicleIdState(vehicleId);
      await setActiveVehicleIdStorage(vehicleId);
    }

    return vehicle;
  }

  async function updateVehicle(vehicle: Vehicle): Promise<void> {
    const existingVehicle = vehicles.find((v) => v.id === vehicle.id);
    const updatedVehicle = {
      ...vehicle,
      updatedAt: Date.now(),
      lastOdometerUpdate: vehicle.lastOdometerUpdate || existingVehicle?.lastOdometerUpdate || vehicle.createdAt,
    };
    setVehicles((prev) => prev.map((v) => (v.id === vehicle.id ? updatedVehicle : v)));
  }

  async function removeVehicle(vehicleId: string): Promise<void> {
    setVehicles((prev) => prev.filter((v) => v.id !== vehicleId));
    setMaintenanceTasks((prev) => prev.filter((t) => t.vehicleId !== vehicleId));
    setServiceLogs((prev) => prev.filter((l) => l.vehicleId !== vehicleId));

    if (activeVehicleId === vehicleId) {
      const remaining = vehicles.filter((v) => v.id !== vehicleId);
      const newActiveId = remaining.length > 0 ? remaining[0].id : null;
      setActiveVehicleIdState(newActiveId);
      await setActiveVehicleIdStorage(newActiveId);
    }
  }

  async function setActiveVehicle(vehicleId: string | null): Promise<void> {
    setActiveVehicleIdState(vehicleId);
    await setActiveVehicleIdStorage(vehicleId);
  }

  async function updateOdometer(vehicleId: string, newOdometer: number): Promise<void> {
    const now = Date.now();
    setVehicles((prev) =>
      prev.map((v) =>
        v.id === vehicleId
          ? { ...v, currentOdometer: newOdometer, updatedAt: now, lastOdometerUpdate: now }
          : v
      )
    );
  }

  async function logService(logData: Omit<ServiceLog, 'id' | 'userId' | 'createdAt'>): Promise<void> {
    if (!user) throw new Error('User not authenticated');

    const logId = generateId();
    const relatedTask = maintenanceTasks.find((t) => t.id === logData.taskId);
    const vehicle = vehicles.find((v) => v.id === logData.vehicleId);
    
    const isFleetUser = user.fleetId && user.accountType === 'fleet';
    const effectiveFleetId = logData.fleetId || vehicle?.fleetId || (isFleetUser ? user.fleetId : undefined);
    const effectiveOwnerType = effectiveFleetId ? 'fleet' : (logData.ownerType || 'personal');
    
    const log: ServiceLog = {
      id: logId,
      userId: user.id,
      vehicleId: logData.vehicleId,
      taskId: logData.taskId,
      taskName: logData.taskName,
      category: relatedTask?.category || logData.category,
      date: logData.date,
      odometer: logData.odometer,
      createdAt: Date.now(),
      ownerType: effectiveOwnerType,
      ...(effectiveFleetId && { fleetId: effectiveFleetId }),
    };
    if (logData.notes) log.notes = logData.notes;
    if (logData.cost !== undefined) log.cost = logData.cost;
    if (logData.receiptUri) log.receiptUri = logData.receiptUri;

    setServiceLogs((prev) => [log, ...prev]);

    const task = maintenanceTasks.find((t) => t.id === logData.taskId);
    if (task) {
      const now = Date.now();
      const updatedTask: MaintenanceTask = {
        ...task,
        lastServiceOdometer: logData.odometer,
        lastServiceDate: logData.date,
        nextDueOdometer: logData.odometer + task.milesInterval,
        nextDueDate: logData.date + task.monthsInterval * 30 * 24 * 60 * 60 * 1000,
        baselineType: 'confirmed',
        updatedAt: now,
      };
      setMaintenanceTasks((prev) => prev.map((t) => (t.id === task.id ? updatedTask : t)));

      if (vehicle && logData.odometer > vehicle.currentOdometer) {
        setVehicles((prev) =>
          prev.map((v) =>
            v.id === logData.vehicleId
              ? { ...v, currentOdometer: logData.odometer, updatedAt: now }
              : v
          )
        );
      }
    }
  }

  async function updateServiceLog(logId: string, updates: Partial<Pick<ServiceLog, 'cost' | 'notes' | 'receiptUri'>>): Promise<void> {
    setServiceLogs((prev) =>
      prev.map((l) => (l.id === logId ? { ...l, ...updates } : l))
    );
  }

  async function removeServiceLog(logId: string): Promise<void> {
    setServiceLogs((prev) => prev.filter((l) => l.id !== logId));
  }

  function refreshData(): void {
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 500);
  }

  function canAddVehicle(): CanAddVehicleResult {
    if (!PAYWALLS_ENABLED && !DEV_PREVIEW_PAYWALL) {
      return { allowed: true };
    }

    const currentPlan = user?.plan || 'free';
    const plan = PLANS[currentPlan] || PLANS.free;
    const vehicleLimit = user?.vehicleLimit || plan.vehicleLimit;
    const accountType = user?.accountType || 'personal';
    const limitDisplay = vehicleLimit === Infinity ? 'unlimited vehicles' : `${vehicleLimit} vehicle${vehicleLimit === 1 ? '' : 's'}`;

    if (vehicleLimit !== Infinity && vehicles.length >= vehicleLimit) {
      const suggestedPlan = getSuggestedUpgrade(currentPlan, accountType);
      let reason = `You have reached your limit of ${limitDisplay} on the ${plan.name} plan.`;
      
      if (currentPlan === 'free') {
        reason = `You've reached your free vehicle limit. Upgrade to Personal Pro to manage multiple vehicles — including cars, pickups, and semi-trucks.`;
      }
      
      return {
        allowed: false,
        reason,
        suggestedPlan: suggestedPlan || undefined,
      };
    }

    return { allowed: true };
  }

  return (
    <DataContext.Provider
      value={{
        vehicles,
        activeVehicle,
        maintenanceTasks,
        serviceLogs,
        dashboardTasks,
        tipOfTheDay,
        isLoading,
        canAddVehicle,
        addVehicle,
        updateVehicle,
        removeVehicle,
        setActiveVehicle,
        updateOdometer,
        logService,
        updateServiceLog,
        removeServiceLog,
        refreshData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
