import React, { createContext, useContext, ReactNode, useMemo } from 'react';
import { PermissionLevel, UserRole } from '@/types';

interface FamilyInvite {
  id: string;
  primaryUserId: string;
  email: string;
  permission: PermissionLevel;
  assignedVehicleIds: string[];
  createdAt: number;
  expiresAt: number;
}

interface FamilyContextType {
  familyMembers: import('@/types').FamilyMember[];
  pendingInvites: FamilyInvite[];
  myPendingInvite: FamilyInvite | null;
  isLoading: boolean;
  isPrimaryUser: boolean;
  userRole: UserRole;
  userPermission: PermissionLevel;
  primaryUserId: string | null;
  assignedVehicleIds: string[];
  membersUsed: number;
  memberLimit: number;
  canAddMember: boolean;
  inviteMember: (email: string, permission: PermissionLevel, vehicleIds: string[]) => Promise<void>;
  removeMember: (memberId: string) => Promise<void>;
  updateMemberPermission: (memberId: string, permission: PermissionLevel) => Promise<void>;
  updateMemberVehicles: (memberId: string, vehicleIds: string[]) => Promise<void>;
  cancelInvite: (inviteId: string) => Promise<void>;
  acceptInvite: () => Promise<void>;
  declineInvite: () => Promise<void>;
}

const FamilyContext = createContext<FamilyContextType | undefined>(undefined);

export function FamilyProvider({ children }: { children: ReactNode }) {
  const value = useMemo<FamilyContextType>(
    () => ({
      familyMembers: [],
      pendingInvites: [],
      myPendingInvite: null,
      isLoading: false,
      isPrimaryUser: true,
      userRole: 'primary',
      userPermission: 'full_access',
      primaryUserId: null,
      assignedVehicleIds: [],
      membersUsed: 1,
      memberLimit: 1,
      canAddMember: false,
      inviteMember: async () => {
        throw new Error('Family management is not available in Demo mode.');
      },
      removeMember: async () => {
        throw new Error('Family management is not available in Demo mode.');
      },
      updateMemberPermission: async () => {
        throw new Error('Family management is not available in Demo mode.');
      },
      updateMemberVehicles: async () => {
        throw new Error('Family management is not available in Demo mode.');
      },
      cancelInvite: async () => {
        throw new Error('Family management is not available in Demo mode.');
      },
      acceptInvite: async () => {
        throw new Error('Family management is not available in Demo mode.');
      },
      declineInvite: async () => {
        throw new Error('Family management is not available in Demo mode.');
      },
    }),
    []
  );

  return (
    <FamilyContext.Provider value={value}>
      {children}
    </FamilyContext.Provider>
  );
}

export function useFamily() {
  const context = useContext(FamilyContext);
  if (context === undefined) {
    throw new Error('useFamily must be used within a FamilyProvider');
  }
  return context;
}
