import React from 'react';
import { useRouter } from 'expo-router';
import SiteSelection from '@/components/SiteSelection';

export default function SiteSelectionRoute() {
  const router = useRouter();

  return (
    <SiteSelection
      onSelectSite={(placeId) =>
        router.push({
          pathname: '/employee/verify',
          params: { action: 'entrada', placeId: String(placeId) },
        })
      }
      onCancel={() => router.dismissTo('/employee')}
    />
  );
}
