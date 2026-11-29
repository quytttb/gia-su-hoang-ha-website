import { Suspense } from 'react';
import ResetPasswordScreen from '@/components/screens/ResetPasswordScreen';

const ResetPasswordRoute = () => (
  <Suspense fallback={null}>
    <ResetPasswordScreen />
  </Suspense>
);

export default ResetPasswordRoute;
