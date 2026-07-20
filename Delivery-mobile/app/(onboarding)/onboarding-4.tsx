import React from 'react';
import { OnboardingShell } from '@/components/ui/OnboardingShell';

export default function Onboarding4() {
  return (
    <OnboardingShell
      image={require('../../assets/images/onboarding/onboarding-4.png')}
      lines={['Drivers deliver', 'fast and safely', 'Get started']}
      isLast
    />
  );
}
