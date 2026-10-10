import { Alert, Box, Button, Card, CardContent, Grid, Stack, Typography, Checkbox, FormControlLabel, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Dialog as MuiDialog } from '@mui/material';
import type { GetServerSideProps } from 'next';
import { useRouter } from 'next/router';
import { useState, useEffect } from 'react';
import { getAdminSessionSecret, getCookieValue, validateAdminSessionToken, getSecurityHeaders } from '../lib/admin-auth';
import { DEFAULT_WEEKLY_SCHEDULE, type WeeklySchedule } from '../lib/working-hours';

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
    const payload = validateAdminSessionToken(token, await getAdminSessionSecret());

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

type BusinessContact = {
  address: string;
  phone: string;
  additionalPhone: string;
};

const DEFAULT_BUSINESS_CONTACT: BusinessContact = {
  address: 'Marktplatz 4, 1. Stock, 8071 Hausmannstätten, Austria',
  phone: '+43 664 1441636',
  additionalPhone: '',
};

export default function AdminPage({ username, sessionExpiresAt }: AdminPageProps) {
  const router = useRouter();
  const [weeklySchedule, setWeeklySchedule] = useState<WeeklySchedule>(DEFAULT_WEEKLY_SCHEDULE);
  const [scheduleError, setScheduleError] = useState('');
  const [businessContact, setBusinessContact] = useState<BusinessContact>(DEFAULT_BUSINESS_CONTACT);
  const [contactStatus, setContactStatus] = useState('');
  const [contactError, setContactError] = useState('');
  const [savingContact, setSavingContact] = useState(false);
  const [calendarEvents, setCalendarEvents] = useState<Record<string, { date: string; message: string }>>({});
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [eventMessage, setEventMessage] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [loading, setLoading] = useState(true);

  const DAYS_OF_WEEK = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

  useEffect(() => {
    // Load working days and calendar events
    const loadData = async () => {
      try {
        const [daysRes, eventsRes, contactRes] = await Promise.all([
          fetch('/api/admin/working-days'),
          fetch('/api/admin/calendar-events'),
          fetch('/api/admin/business-contact'),
        ]);

        if (daysRes.ok) {
          const daysData = await daysRes.json();
          if (Array.isArray(daysData.schedule)) setWeeklySchedule(daysData.schedule);
        }

        if (eventsRes.ok) {
          const eventsData = await eventsRes.json();
          setCalendarEvents(eventsData.events || {});
        }
        if (contactRes.ok) {
          setBusinessContact(await contactRes.json());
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

  const saveWeeklySchedule = async (schedule: WeeklySchedule) => {
    setWeeklySchedule(schedule);
    setScheduleError('');
    try {
      const res = await fetch('/api/admin/working-days', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schedule }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setScheduleError(data.message || 'Die Ordinationszeiten konnten nicht gespeichert werden.');
      }
    } catch (error) {
      console.error('Error updating working hours:', error);
      setScheduleError('Die Ordinationszeiten konnten nicht gespeichert werden. Bitte versuchen Sie es erneut.');
    }
  };

  const updateDaySchedule = (dayIndex: number, update: (day: WeeklySchedule[number]) => WeeklySchedule[number]) => {
    const nextSchedule = weeklySchedule.map((day, index) => index === dayIndex ? update(day) : day);
    void saveWeeklySchedule(nextSchedule);
  };

  const saveBusinessContact = async () => {
    setSavingContact(true);
    setContactError('');
    setContactStatus('');
    try {
      const response = await fetch('/api/admin/business-contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(businessContact),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setContactError(data.message || 'Die Kontaktdaten konnten nicht gespeichert werden.');
        return;
      }
      setBusinessContact(data);
      setContactStatus('Kontaktdaten wurden gespeichert.');
    } catch (error) {
      console.error('Error saving business contact:', error);
      setContactError('Die Kontaktdaten konnten nicht gespeichert werden. Bitte versuchen Sie es erneut.');
    } finally {
      setSavingContact(false);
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
      <Stack gap={3} sx={{ maxWidth: 1200, mx: 'auto' }}>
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
              Adminbereich
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Sicherer Verwaltungsbereich
            </Typography>
          </Box>

          <Button variant="outlined" color="error" onClick={handleLogout} sx={{ whiteSpace: 'nowrap' }}>
            Abmelden
          </Button>
        </Box>

        {/* Session Info */}
        <Alert severity="success" variant="filled">
          <Stack spacing={1}>
            <Typography fontWeight={600}>
              ✓ Herzlich willkommen, Dr. Khayati!
            </Typography>
            <Typography variant="caption">
              Die Sitzung endet in {timeRemaining} Minuten ({expirationTime.toLocaleTimeString('de-AT')})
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
                  📅 Ordinationszeiten
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Legen Sie die Öffnungszeiten für jeden Wochentag fest. Für eine Mittagspause können Sie zusätzliche Zeiträume hinzufügen.
                </Typography>
                <Stack divider={<Box sx={{ borderBottom: '1px solid', borderColor: 'divider' }} />}>
                  {DAYS_OF_WEEK.map((day, dayIndex) => {
                    const daySchedule = weeklySchedule[dayIndex];
                    return (
                      <Box key={day} sx={{ py: 1.5, display: 'flex', alignItems: 'flex-start', gap: 1.5, flexWrap: 'wrap' }}>
                        <Typography sx={{ width: 96, pt: 1, fontWeight: 500 }}>{day}</Typography>
                        <FormControlLabel
                          sx={{ minWidth: 105, mr: 0, pt: 0.25 }}
                          control={
                            <Checkbox
                              checked={!daySchedule.isOpen}
                              onChange={() => updateDaySchedule(dayIndex, (current) => ({ ...current, isOpen: !current.isOpen }))}
                              inputProps={{ 'aria-label': `${day} geschlossen` }}
                            />
                          }
                          label="Geschlossen"
                        />
                        <Stack spacing={1} sx={{ flex: 1, minWidth: 220 }}>
                          {daySchedule.isOpen && daySchedule.intervals.map((interval, intervalIndex) => (
                            <Stack key={`${day}-${intervalIndex}`} direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                              <TextField
                                label="Von"
                                type="time"
                                size="small"
                                value={interval.opensAt}
                                onChange={(event) => updateDaySchedule(dayIndex, (current) => ({
                                  ...current,
                                  intervals: current.intervals.map((item, index) => index === intervalIndex ? { ...item, opensAt: event.target.value } : item),
                                }))}
                                InputLabelProps={{ shrink: true }}
                                inputProps={{ step: 300, 'aria-label': `${day}: Öffnet um` }}
                                sx={{ width: 150 }}
                              />
                              <TextField
                                label="Bis"
                                type="time"
                                size="small"
                                value={interval.closesAt}
                                onChange={(event) => updateDaySchedule(dayIndex, (current) => ({
                                  ...current,
                                  intervals: current.intervals.map((item, index) => index === intervalIndex ? { ...item, closesAt: event.target.value } : item),
                                }))}
                                InputLabelProps={{ shrink: true }}
                                inputProps={{ step: 300, 'aria-label': `${day}: Schließt um` }}
                                sx={{ width: 150 }}
                              />
                              <Button
                                size="small"
                                color="error"
                                aria-label={`Öffnungszeit für ${day} entfernen`}
                                onClick={() => updateDaySchedule(dayIndex, (current) => ({
                                  ...current,
                                  intervals: current.intervals.filter((_, index) => index !== intervalIndex),
                                }))}
                                sx={{ minWidth: 36, fontSize: 20 }}
                              >
                                −
                              </Button>
                            </Stack>
                          ))}
                          {daySchedule.isOpen && (
                            <Button
                              size="small"
                              onClick={() => updateDaySchedule(dayIndex, (current) => ({
                                ...current,
                                intervals: [...current.intervals, { opensAt: '16:00', closesAt: '20:00' }],
                              }))}
                              sx={{ alignSelf: 'flex-start', minWidth: 36, fontSize: 20, lineHeight: 1.2 }}
                              aria-label={`Öffnungszeit für ${day} hinzufügen`}
                            >
                              +
                            </Button>
                          )}
                        </Stack>
                      </Box>
                    );
                  })}
                </Stack>
                {scheduleError && <Alert severity="error" sx={{ mt: 2 }}>{scheduleError}</Alert>}
                <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
                  Die Uhrzeiten gelten in der lokalen Zeitzone Ihres Geräts. Änderungen werden automatisch gespeichert.
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Google Business Profile Card */}
          <Grid item xs={12} md={6}>
            <Card sx={{ height: '100%', boxShadow: 2 }}>
              <CardContent sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <Typography variant="h6" gutterBottom fontWeight={600}>
                  Google-Unternehmensprofil
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Kontaktdaten der Ordination
                </Typography>
                <Stack spacing={1.5} sx={{ flex: 1 }}>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">
                      Adresse
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      margin="dense"
                      value={businessContact.address}
                      onChange={(event) => {
                        setBusinessContact((current) => ({ ...current, address: event.target.value }));
                        setContactStatus('');
                      }}
                      inputProps={{ maxLength: 300 }}
                    />
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">
                      Telefonnummer
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      margin="dense"
                      type="tel"
                      value={businessContact.phone}
                      onChange={(event) => {
                        setBusinessContact((current) => ({ ...current, phone: event.target.value }));
                        setContactStatus('');
                      }}
                      inputProps={{ maxLength: 40 }}
                    />
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">
                      Zusätzliche Telefonnummer (optional)
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      margin="dense"
                      type="tel"
                      value={businessContact.additionalPhone || ''}
                      onChange={(event) => {
                        setBusinessContact((current) => ({ ...current, additionalPhone: event.target.value }));
                        setContactStatus('');
                      }}
                      inputProps={{ maxLength: 40 }}
                    />
                  </Box>
                  
                  <Typography variant="body2" color="text.secondary">
                    Zum Bearbeiten des Profils melden Sie sich mit dem zugehörigen Google-Konto an.
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    <Button variant="contained" onClick={saveBusinessContact} disabled={savingContact}>
                      {savingContact ? 'Wird gespeichert …' : 'Kontaktdaten speichern'}
                    </Button>     
                    <Button
                      variant="outlined"
                      href="https://business.google.com/locations"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Profil verwalten
                    </Button>

                  </Stack>
                  {contactError && <Alert severity="error">{contactError}</Alert>}
                  {contactStatus && <Alert severity="success">{contactStatus}</Alert>}
                  <Box sx={{ flex: 1, display: 'flex', pb: 4 }}>
                    <Box
                      component="iframe"
                      title="Karte mit der Adresse der Ordination"
                      src={`https://maps.google.com/maps?q=${encodeURIComponent(businessContact.address)}&output=embed`}
                      width="100%"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      sx={{ border: 0, borderRadius: 1, display: 'block', flex: 1, minHeight: 260, mt: 1 }}
                    />
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          {/* Calendar Section */}
          <Grid item xs={12}>
            <Card sx={{ boxShadow: 2 }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" fontWeight={600}>
                    📆 Jahreskalender und Hinweise
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                      size="small"
                      onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                    >
                      ← Zurück
                    </Button>
                    <Typography sx={{ minWidth: 150, textAlign: 'center', fontWeight: 600 }}>
                      {currentMonth.toLocaleString('de-AT', { month: 'long', year: 'numeric' })}
                    </Typography>
                    <Button
                      size="small"
                      onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                    >
                      Weiter →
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
                      const isWorkingDay = weeklySchedule[dayOfWeek]?.isOpen ?? false;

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
                  <span style={{ color: '#1976d2' }}>■</span> Ordination geöffnet • <span style={{ color: '#ffc107' }}>■</span> Hinweis vorhanden • Tag anklicken, um einen Hinweis hinzuzufügen oder zu bearbeiten
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Event Dialog */}
          <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
            <DialogTitle>
              {selectedDate ? `Hinweis für ${new Date(`${selectedDate}T00:00:00`).toLocaleDateString('de-AT')}` : 'Hinweis hinzufügen'}
            </DialogTitle>
            <DialogContent sx={{ pt: 2 }}>
              <TextField
                autoFocus
                margin="dense"
                label="Mitteilung"
                fullWidth
                multiline
                rows={4}
                value={eventMessage}
                onChange={(e) => setEventMessage(e.target.value)}
                placeholder="Geben Sie eine Mitteilung für Patientinnen und Patienten ein …"
              />
            </DialogContent>
            <DialogActions>
              {calendarEvents[selectedDate || ''] && (
                <Button onClick={handleDeleteEvent} color="error">
                  Löschen
                </Button>
              )}
              <Button onClick={() => setDialogOpen(false)}>Abbrechen</Button>
              <Button onClick={handleSaveEvent} variant="contained">
                Speichern
              </Button>
            </DialogActions>
          </Dialog>
        </Grid>

        {/* Footer */}
        <Box sx={{ mt: 4, pt: 2, borderTop: '1px solid #e0e0e0' }}>
          <Typography variant="caption" color="text.secondary" display="block">
            Dies ist ein geschützter Adminbereich. Jeder Zugriff wird protokolliert und serverseitig geprüft.
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
}
