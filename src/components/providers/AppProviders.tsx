'use client';

import { Suspense } from 'react';
import { Toaster } from 'sonner';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import ErrorBoundary from '@/components/shared/ErrorBoundary';
import AnalyticsTracker from '@/components/shared/AnalyticsTracker';
import NavigationProgress from '@/components/shared/NavigationProgress';
import { AuthProvider } from '@/contexts/AuthContext';
import { QueryProvider } from '@/components/providers/QueryProvider';
import ThemeInitializer from '@/components/providers/ThemeInitializer';

interface AppProvidersProps {
  children: React.ReactNode;
}

const AppProviders = ({ children }: AppProvidersProps) => (
  <ErrorBoundary>
    <QueryProvider>
      <NuqsAdapter>
        <ThemeInitializer />
        <AuthProvider>
          <Suspense fallback={null}>
            <AnalyticsTracker />
          </Suspense>
          <NavigationProgress />
          {children}
          <Toaster richColors position="top-right" />
        </AuthProvider>
      </NuqsAdapter>
    </QueryProvider>
  </ErrorBoundary>
);

export default AppProviders;
