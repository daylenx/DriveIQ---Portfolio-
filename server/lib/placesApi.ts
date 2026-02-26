interface NearbyPlace {
  id: string;
  name: string;
  address: string;
  phone?: string;
  rating?: number;
  distance?: string;
  isOpen?: boolean;
}

export async function searchNearbyPlaces(
  lat: number,
  lng: number,
  query: string
): Promise<NearbyPlace[]> {
  console.log(`[Demo Mode] Returning sample places for query "${query}" near ${lat},${lng}`);
  return getSamplePlaces(query);
}

function getSamplePlaces(query: string): NearbyPlace[] {
  const queryLower = query.toLowerCase();
  const isTow = queryLower.includes('tow');
  const isHeavyDuty = queryLower.includes('semi') || queryLower.includes('heavy duty') || queryLower.includes('commercial');
  const isDiesel = queryLower.includes('diesel') || queryLower.includes('truck repair');

  if (isTow) {
    if (isHeavyDuty) {
      return [
        {
          id: 'sample-hd-1',
          name: 'Big Rig Towing & Recovery',
          address: '500 Truckers Way',
          phone: '(555) 800-SEMI',
          rating: 4.7,
          distance: '3.5 mi',
          isOpen: true,
        },
        {
          id: 'sample-hd-2',
          name: 'Commercial Fleet Towing',
          address: '750 Highway 66',
          phone: '(555) 700-8888',
          rating: 4.9,
          distance: '5.2 mi',
          isOpen: true,
        },
        {
          id: 'sample-hd-3',
          name: 'Heavy Duty Recovery Services',
          address: '1200 Industrial Blvd',
          phone: '(555) 600-HAUL',
          rating: 4.6,
          distance: '7.1 mi',
          isOpen: true,
        },
      ];
    }
    return [
      {
        id: 'sample-1',
        name: 'Quick Tow Service',
        address: '123 Main St',
        phone: '(555) 123-4567',
        rating: 4.5,
        distance: '2.3 mi',
        isOpen: true,
      },
      {
        id: 'sample-2',
        name: '24/7 Emergency Towing',
        address: '456 Oak Ave',
        phone: '(555) 987-6543',
        rating: 4.8,
        distance: '3.1 mi',
        isOpen: true,
      },
      {
        id: 'sample-3',
        name: 'City Tow & Recovery',
        address: '789 Pine Blvd',
        phone: '(555) 456-7890',
        rating: 4.2,
        distance: '4.7 mi',
        isOpen: false,
      },
    ];
  }

  if (isDiesel || isHeavyDuty) {
    return [
      {
        id: 'sample-diesel-1',
        name: 'Diesel Truck Center',
        address: '800 Trucker Lane',
        phone: '(555) 900-DSEL',
        rating: 4.8,
        distance: '4.2 mi',
        isOpen: true,
      },
      {
        id: 'sample-diesel-2',
        name: 'Commercial Truck Repair',
        address: '950 Fleet Service Rd',
        phone: '(555) 850-TRUK',
        rating: 4.6,
        distance: '5.8 mi',
        isOpen: true,
      },
      {
        id: 'sample-diesel-3',
        name: 'Big Rig Mechanics',
        address: '1100 Highway Service Center',
        phone: '(555) 777-SEMI',
        rating: 4.9,
        distance: '6.5 mi',
        isOpen: false,
      },
    ];
  }

  return [
    {
      id: 'sample-1',
      name: 'AutoCare Express',
      address: '100 Mechanic Way',
      phone: '(555) 111-2222',
      rating: 4.7,
      distance: '1.8 mi',
      isOpen: true,
    },
    {
      id: 'sample-2',
      name: 'Precision Auto Repair',
      address: '200 Service Road',
      phone: '(555) 333-4444',
      rating: 4.4,
      distance: '2.5 mi',
      isOpen: true,
    },
    {
      id: 'sample-3',
      name: 'Hometown Garage',
      address: '300 Repair Lane',
      phone: '(555) 555-6666',
      rating: 4.9,
      distance: '3.9 mi',
      isOpen: false,
    },
  ];
}
