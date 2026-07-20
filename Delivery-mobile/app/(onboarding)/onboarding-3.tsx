import React from 'react';
import { OnboardingShell } from '@/components/ui/OnboardingShell';

export default function Onboarding3() {
  return (
    <OnboardingShell
      image={require('../../assets/images/onboarding/onboarding-3.png')}
      lines={['Track your order', 'in real time', 'from kitchen to door']}
      next="/(onboarding)/onboarding-4"
    />
  );
}
