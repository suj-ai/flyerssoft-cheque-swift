import { Link } from 'react-router';
import { AuthPanel } from '../components/auth-panel';
import { RegisterForm } from '../components/register-form';

export function RegisterPage() {
  return (
    <AuthPanel
      title="Create your account"
      description="It takes a minute. You can invite your team afterwards."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="text-accent-text underline-offset-4 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthPanel>
  );
}
