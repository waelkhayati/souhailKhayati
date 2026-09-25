import { Alert, Box, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import type { GetServerSideProps } from 'next';
import { useRouter } from 'next/router';
import { FormEvent, useState, useEffect } from 'react';
import { getAdminConfig, getCookieValue, validateAdminSessionToken } from '../../lib/admin-auth';

export const getServerSideProps: GetServerSideProps = async ({ req }) => {
  const token = getCookieValue(req.headers.cookie, 'admin_session');

  if (token) {
    try {
      const { sessionSecret } = getAdminConfig();
      const payload = validateAdminSessionToken(token, sessionSecret);

      if (payload) {
        return {
          redirect: {
            destination: '/admin',
            permanent: false,
          },
        };
      }
    } catch {
      // Ignore invalid token and let user sign in again.
    }
  }

  return { props: {} };
};

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [retryAfter, setRetryAfter] = useState(0);

  // Countdown timer for rate limit
  useEffect(() => {
    if (retryAfter <= 0) return;

    const timer = setInterval(() => {
      setRetryAfter((prev) => {
        if (prev <= 1) {
          setError('');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [retryAfter]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const payload = await response.json();

      if (!response.ok) {
        if (response.status === 429) {
          setRetryAfter(payload.retryAfter || 60);
        }
        throw new Error(payload.message ?? 'Login failed.');
      }

      router.push('/admin');
    } catch (loginError) {
      setError(
        loginError instanceof Error ? loginError.message : 'Login failed. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #f5f7fb 0%, #dfe7f4 100%)',
        px: 2,
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 440, borderRadius: 3, boxShadow: 6 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack spacing={3} component="form" onSubmit={handleSubmit}>
            <Box>
              <Typography variant="h4" fontWeight={700} sx={{ mb: 1 }}>
                Admin Login
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Secure access only. Use your configured administrator credentials.
              </Typography>
            </Box>

            {error ? (
              <Alert
                severity={retryAfter > 0 ? 'warning' : 'error'}
                variant="filled"
                action={
                  retryAfter > 0 ? (
                    <Typography variant="caption" sx={{ ml: 1 }}>
                      Retry in {retryAfter}s
                    </Typography>
                  ) : undefined
                }
              >
                {error}
              </Alert>
            ) : null}

            <TextField
              label="Username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              required
              fullWidth
              disabled={isSubmitting || retryAfter > 0}
            />

            <TextField
              label="Password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              fullWidth
              disabled={isSubmitting || retryAfter > 0}
            />

            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={isSubmitting || retryAfter > 0}
            >
              {retryAfter > 0 ? `Retry in ${retryAfter}s` : isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
