import React, { createContext, useContext, ReactNode, useMemo } from 'react';
import { Fleet, FleetMember, FleetInvite, FleetRole } from '@/types';

interface FleetContextType {
  fleet: Fleet | null;
  fleetMembers: FleetMember[];
  pendingInvites: FleetInvite[];
  myFleetMembership: FleetMember | null;
  myPendingInvite: FleetInvite | null;
  isLoading: boolean;
  isFleetAdmin: boolean;
  isFleetDriver: boolean;
  myFleetRole: FleetRole | null;
  membersCount: number;
  vehiclesUsed: number;
  vehicleLimit: number;
  canAddVehicle: boolean;
  createFleet: (name: string) => Promise<string>;
  inviteMember: (email: string, role: FleetRole) => Promise<void>;
  removeMember: (memberId: string) => Promise<void>;
  updateMemberRole: (memberId: string, role: FleetRole) => Promise<void>;
  cancelInvite: (inviteId: string) => Promise<void>;
  acceptInvite: () => Promise<void>;
  declineInvite: () => Promise<void>;
  leaveFleet: () => Promise<void>;
}

const FleetContext = createContext<FleetContextType | undefined>(undefined);

export function FleetProvider({ children }: { children: ReactNode }) {
  const value = useMemo<FleetContextType>(
    () => ({
      fleet: null,
      fleetMembers: [],
      pendingInvites: [],
      myFleetMembership: null,
      myPendingInvite: null,
      isLoading: false,
      isFleetAdmin: false,
      isFleetDriver: false,
      myFleetRole: null,
      membersCount: 0,
      vehiclesUsed: 0,
      vehicleLimit: 0,
      canAddVehicle: false,
      createFleet: async () => {
        throw new Error('Fleet management is not available in Demo mode.');
      },
      inviteMember: async () => {
        throw new Error('Fleet management is not available in Demo mode.');
      },
      removeMember: async () => {
        throw new Error('Fleet management is not available in Demo mode.');
      },
      updateMemberRole: async () => {
        throw new Error('Fleet management is not available in Demo mode.');
      },
      cancelInvite: async () => {
        throw new Error('Fleet management is not available in Demo mode.');
      },
      acceptInvite: async () => {
        throw new Error('Fleet management is not available in Demo mode.');
      },
      declineInvite: async () => {
        throw new Error('Fleet management is not available in Demo mode.');
      },
      leaveFleet: async () => {
        throw new Error('Fleet management is not available in Demo mode.');
      },
    }),
    []
  );

  return <FleetContext.Provider value={value}>{children}</FleetContext.Provider>;
}

export function useFleet() {
  const context = useContext(FleetContext);
  if (context === undefined) {
    throw new Error('useFleet must be used within a FleetProvider');
  }
  return context;
}
