import React from 'react';
import { OnboardingShell } from '@/components/ui/OnboardingShell';

export default function Onboarding2() {
  return (
    <OnboardingShell
      image={require('../../assets/images/onboarding/onboarding-2.png')}
      lines={['Browse the menu', 'and order directly', 'from the app']}
      next="/(onboarding)/onboarding-3"
    />
  );
}
