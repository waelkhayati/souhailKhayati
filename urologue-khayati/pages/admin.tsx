import { Alert, Box, Button, Card, CardContent, Grid, Stack, Typography, Checkbox, FormControlLabel, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Dialog as MuiDialog } from '@mui/material';
import type { GetServerSideProps } from 'next';
import { useRouter } from 'next/router';
import { useState, useEffect } from 'react';
import { getAdminConfig, getCookieValue, validateAdminSessionToken, getSecurityHeaders } from '../lib/admin-auth';

export const getServerSideProps: GetServerSideProps = async ({ req, res }) => {
  // Set security headers
  const headers = getSecurityHeaders();
  Object.entries(headers).forEach(([key, value]) => {
    res.setHeader(key, value);
  });

  res.setHeader('Cache-Control', 'no-store');

  const token = getCookieValue(req.headers.cookie, 'admin_session');

  if (!token) {
    return {
      redirect: {
        destination: '/admin/login',
        permanent: false,
      },
    };
  }

  try {
    const { sessionSecret } = getAdminConfig();
    const payload = validateAdminSessionToken(token, sessionSecret);

    if (!payload) {
      return {
        redirect: {
          destination: '/admin/login',
          permanent: false,
        },
      };
    }

    return {
      props: {
        username: payload.username,
        sessionExpiresAt: payload.exp,
      },
    };
  } catch {
    return {
      redirect: {
        destination: '/admin/login',
        permanent: false,
      },
    };
  }
};

type AdminPageProps = {
  username: string;
  sessionExpiresAt: number;
};

export default function AdminPage({ username, sessionExpiresAt }: AdminPageProps) {
  const router = useRouter();
  const [workingDays, setWorkingDays] = useState<number[]>([3, 5]); // Wed, Fri
  const [calendarEvents, setCalendarEvents] = useState<Record<string, { date: string; message: string }>>({});
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [eventMessage, setEventMessage] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [loading, setLoading] = useState(true);

  const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  useEffect(() => {
    // Load working days and calendar events
    const loadData = async () => {
      try {
        const [daysRes, eventsRes] = await Promise.all([
          fetch('/api/admin/working-days'),
          fetch('/api/admin/calendar-events'),
        ]);

        if (daysRes.ok) {
          const daysData = await daysRes.json();
          setWorkingDays(daysData.workingDays);
        }

        if (eventsRes.ok) {
          const eventsData = await eventsRes.json();
          setCalendarEvents(eventsData.events || {});
        }
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/admin/login');
  };

  const handleWorkingDaysChange = async (day: number) => {
    const newDays = workingDays.includes(day) ? workingDays.filter((d) => d !== day) : [...workingDays, day].sort();

    try {
      const res = await fetch('/api/admin/working-days', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workingDays: newDays }),
      });

      if (res.ok) {
        setWorkingDays(newDays);
      }
    } catch (error) {
      console.error('Error updating working days:', error);
    }
  };

  const handleDateClick = (date: string) => {
    setSelectedDate(date);
    setEventMessage(calendarEvents[date]?.message || '');
    setDialogOpen(true);
  };

  const handleSaveEvent = async () => {
    if (!selectedDate) return;

    try {
      if (eventMessage.trim()) {
        const res = await fetch('/api/admin/calendar-events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ date: selectedDate, message: eventMessage }),
        });

        if (res.ok) {
          const data = await res.json();
          setCalendarEvents((prev) => ({
            ...prev,
            [selectedDate]: data.event,
          }));
        }
      } else if (calendarEvents[selectedDate]) {
        // Delete event if message is empty
        await fetch('/api/admin/calendar-events', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ date: selectedDate }),
        });

        setCalendarEvents((prev) => {
          const updated = { ...prev };
          delete updated[selectedDate];
          return updated;
        });
      }

      setDialogOpen(false);
      setSelectedDate(null);
      setEventMessage('');
    } catch (error) {
      console.error('Error saving event:', error);
    }
  };

  const handleDeleteEvent = async () => {
    if (!selectedDate) return;

    try {
      const res = await fetch('/api/admin/calendar-events', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: selectedDate }),
      });

      if (res.ok) {
        setCalendarEvents((prev) => {
          const updated = { ...prev };
          delete updated[selectedDate];
          return updated;
        });
      }

      setDialogOpen(false);
      setSelectedDate(null);
      setEventMessage('');
    } catch (error) {
      console.error('Error deleting event:', error);
    }
  };

  // Calendar generation
  const generateCalendarDays = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    return days;
  };

  const getDateString = (day: number) => {
    if (!day) return '';
    const year = currentMonth.getFullYear();
    const month = String(currentMonth.getMonth() + 1).padStart(2, '0');
    const date = String(day).padStart(2, '0');
    return `${year}-${month}-${date}`;
  };

  const expirationTime = new Date(sessionExpiresAt);
  const now = new Date();
  const timeRemaining = Math.ceil((sessionExpiresAt - now.getTime()) / 60000);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #f5f7fb 0%, #dfe7f4 100%)',
        p: 4,
      }}
    >
      <Stack spacing={3} sx={{ maxWidth: 1200, mx: 'auto' }}>
        {/* Header */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 2,
            flexWrap: 'wrap',
          }}
        >
          <Box>
            <Typography variant="h3" fontWeight={700} sx={{ mb: 0.5 }}>
              Admin Dashboard
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Secure administration panel
            </Typography>
          </Box>

          <Button variant="outlined" color="error" onClick={handleLogout} sx={{ whiteSpace: 'nowrap' }}>
            Log out
          </Button>
        </Box>

        {/* Session Info */}
        <Alert severity="success" variant="filled">
          <Stack spacing={1}>
            <Typography fontWeight={600}>
              ✓ You are logged in as <strong>{username}</strong>
            </Typography>
            <Typography variant="caption">
              Session expires in {timeRemaining} minutes ({expirationTime.toLocaleTimeString()})
            </Typography>
          </Stack>
        </Alert>

        {/* Main Content Grid */}
        <Grid container spacing={3}>
          {/* Working Days Configuration */}
          <Grid item xs={12} md={6}>
            <Card sx={{ height: '100%', boxShadow: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom fontWeight={600}>
                  📅 Working Days
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Select the days you work
                </Typography>
                <Stack spacing={1}>
                  {DAYS_OF_WEEK.map((day, index) => (
                    <FormControlLabel
                      key={index}
                      control={<Checkbox checked={workingDays.includes(index)} onChange={() => handleWorkingDaysChange(index)} />}
                      label={day}
                    />
                  ))}
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
                  Selected: {workingDays.map((d) => DAYS_OF_WEEK[d]).join(', ') || 'None'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Calendar Section */}
          <Grid item xs={12}>
            <Card sx={{ boxShadow: 2 }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" fontWeight={600}>
                    📆 Year Calendar & Notifications
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                      size="small"
                      onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                    >
                      ← Prev
                    </Button>
                    <Typography sx={{ minWidth: 150, textAlign: 'center', fontWeight: 600 }}>
                      {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
                    </Typography>
                    <Button
                      size="small"
                      onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                    >
                      Next →
                    </Button>
                  </Box>
                </Box>

                {/* Calendar Grid */}
                <Box sx={{ overflowX: 'auto' }}>
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1, minWidth: 350 }}>
                    {/* Day headers */}
                    {DAYS_OF_WEEK.map((day) => (
                      <Box
                        key={day}
                        sx={{
                          textAlign: 'center',
                          fontWeight: 600,
                          fontSize: '0.875rem',
                          color: '#666',
                          py: 1,
                        }}
                      >
                        {day.slice(0, 3)}
                      </Box>
                    ))}

                    {/* Calendar days */}
                    {generateCalendarDays().map((day, index) => {
                      const dateStr = day ? getDateString(day) : '';
                      const hasEvent = day && calendarEvents[dateStr];
                      const dayOfWeek = (index % 7);
                      const isWorkingDay = workingDays.includes(dayOfWeek);

                      return (
                        <Box
                          key={index}
                          onClick={() => day && handleDateClick(dateStr)}
                          sx={{
                            aspectRatio: '1',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.875rem',
                            cursor: day ? 'pointer' : 'default',
                            border: '1px solid #e0e0e0',
                            borderRadius: 1,
                            backgroundColor: day ? (hasEvent ? '#fff3cd' : isWorkingDay ? '#e3f2fd' : '#fafafa') : 'transparent',
                            fontWeight: hasEvent ? 600 : 500,
                            transition: 'all 0.2s',
                            '&:hover': day ? { boxShadow: 2, transform: 'scale(1.05)' } : {},
                          }}
                        >
                          {day && (
                            <Stack alignItems="center" spacing={0.5} sx={{ width: '100%' }}>
                              <span>{day}</span>
                              {hasEvent && <span style={{ fontSize: '0.65rem', color: '#ff6b6b' }}>📍</span>}
                            </Stack>
                          )}
                        </Box>
                      );
                    })}
                  </Box>
                </Box>

                <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
                  <span style={{ color: '#1976d2' }}>■</span> Working days • <span style={{ color: '#ffc107' }}>■</span> Has notification • Click a day to add/edit notification
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Security Info Card */}
          <Grid item xs={12} md={6}>
            <Card sx={{ height: '100%', boxShadow: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom fontWeight={600}>
                  🔐 Security Features
                </Typography>
                <Stack spacing={2}>
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
                      Authentication
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      • PBKDF2 password hashing (200,000 iterations)
                      <br />• HTTP-Only secure session cookies
                      <br />• HMAC-SHA256 session tokens
                      <br />• Server-side validation only
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
                      Protection
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      • Rate limiting (5 attempts per 15 min)
                      <br />• CSRF protection via SameSite cookies
                      <br />• XSS prevention via HTTP-only cookies
                      <br />• Security headers enabled
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          {/* Session Info Card */}
          <Grid item xs={12} md={6}>
            <Card sx={{ height: '100%', boxShadow: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom fontWeight={600}>
                  ⏱️ Session Information
                </Typography>
                <Stack spacing={2}>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">
                      Current User
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {username}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">
                      Session Expires
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {expirationTime.toLocaleString()} ({timeRemaining}m remaining)
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">
                      Session Type
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      HTTP-Only Cookie (server-validated)
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          {/* Event Dialog */}
          <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
            <DialogTitle>
              {selectedDate ? `Notification for ${selectedDate}` : 'Add Notification'}
            </DialogTitle>
            <DialogContent sx={{ pt: 2 }}>
              <TextField
                autoFocus
                margin="dense"
                label="Notification Message"
                fullWidth
                multiline
                rows={4}
                value={eventMessage}
                onChange={(e) => setEventMessage(e.target.value)}
                placeholder="Enter a message to display to patients on this date..."
              />
            </DialogContent>
            <DialogActions>
              {calendarEvents[selectedDate || ''] && (
                <Button onClick={handleDeleteEvent} color="error">
                  Delete
                </Button>
              )}
              <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveEvent} variant="contained">
                Save
              </Button>
            </DialogActions>
          </Dialog>
        </Grid>

        {/* Footer */}
        <Box sx={{ mt: 4, pt: 2, borderTop: '1px solid #e0e0e0' }}>
          <Typography variant="caption" color="text.secondary" display="block">
            This is a secure admin area. All access is logged and validated server-side.
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
}
