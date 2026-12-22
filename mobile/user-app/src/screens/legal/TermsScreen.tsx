import React from 'react';
import { LegalPage } from './LegalPage';

export function TermsScreen() {
  return <LegalPage policy="terms" sections={['use', 'content', 'donations', 'liability']} />;
}
