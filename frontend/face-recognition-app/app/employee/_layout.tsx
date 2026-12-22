import React from 'react';
import ProtectedStack from '@/components/navigation/ProtectedStack';

export default function EmployeeLayout() {
  return <ProtectedStack home="/employee" />;
}
