import React from 'react';
import ProtectedStack from '@/components/navigation/ProtectedStack';

export default function AdminLayout() {
  return <ProtectedStack home="/admin" />;
}
