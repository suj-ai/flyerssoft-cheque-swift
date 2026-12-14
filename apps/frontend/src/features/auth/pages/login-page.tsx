import { Link } from 'react-router';
import { AuthPanel } from '../components/auth-panel';
import { LoginForm } from '../components/login-form';

export function LoginPage() {
  return (
    <AuthPanel
      title="Sign in"
      description="Use your work email to open your Cheque Swift workspace."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="text-accent-text underline-offset-4 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthPanel>
  );
}
