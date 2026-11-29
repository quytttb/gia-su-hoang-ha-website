import { Suspense } from 'react';
import RegisterScreen from '@/components/screens/RegisterScreen';

const RegisterRoute = () => (
  <Suspense fallback={null}>
    <RegisterScreen />
  </Suspense>
);

export default RegisterRoute;
