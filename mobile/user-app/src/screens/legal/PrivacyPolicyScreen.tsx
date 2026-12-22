import React from 'react';
import { LegalPage } from './LegalPage';

export function PrivacyPolicyScreen() {
  return <LegalPage policy="privacy" sections={['collect', 'use', 'share', 'choices']} />;
}
