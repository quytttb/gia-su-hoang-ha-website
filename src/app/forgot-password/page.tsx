import { Suspense } from 'react';
import ForgotPasswordScreen from '@/components/screens/ForgotPasswordScreen';

const ForgotPasswordRoute = () => (
  <Suspense fallback={null}>
    <ForgotPasswordScreen />
  </Suspense>
);

export default ForgotPasswordRoute;
