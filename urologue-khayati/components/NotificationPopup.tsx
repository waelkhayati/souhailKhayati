import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';

interface CalendarEvent {
  date: string;
  message: string;
  createdAt: number;
}

function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function getActiveNotification(events: Record<string, CalendarEvent>) {
  const today = new Date();
  const todayDate = parseDateKey(formatDateKey(today));
  const reminderWindowDays = 14;

  const entries = Object.entries(events)
    .filter(([dateKey]) => {
      const eventDate = parseDateKey(dateKey);
      const diffDays = Math.round((eventDate.getTime() - todayDate.getTime()) / 86400000);
      return diffDays >= 0 && diffDays <= reminderWindowDays;
    })
    .sort(([a], [b]) => parseDateKey(a).getTime() - parseDateKey(b).getTime());

  if (!entries.length) {
    return null;
  }

  const [, event] = entries[0];
  return event;
}

export default function NotificationPopup() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Only show on public pages, not admin pages
  const isAdminPage = router.asPath.includes('/admin');

  useEffect(() => {
    // Don't check notifications on admin pages or until mounted
    if (!mounted || isAdminPage) return;

    const checkForNotification = async () => {
      try {
        const response = await fetch('/api/admin/calendar-events');
        if (!response.ok) return;

        const data = await response.json();
        const events = data.events || {};
        const activeEvent = getActiveNotification(events);

        if (activeEvent?.message) {
          setMessage(activeEvent.message);
          setOpen(true);
          return;
        }

        setOpen(false);
        setMessage('');
      } catch (error) {
        // Silently fail if API is not available
      }
    };

    checkForNotification();
  }, [mounted, isAdminPage]);

  const handleClose = () => {
    setOpen(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleClose();
    }
  };

  // Don't render until mounted to avoid hydration mismatch
  if (!mounted || isAdminPage || !open || !message) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Important notification"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1300,
      }}
      onClick={handleClose}
    >
      <div
        role="document"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        style={{
          backgroundColor: 'white',
          borderRadius: '8px',
          boxShadow: '0 3px 5px -1px rgba(0, 0, 0, 0.2)',
          maxWidth: '500px',
          width: '90%',
          maxHeight: '80vh',
          overflow: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            backgroundColor: '#2196f3',
            color: 'white',
            fontWeight: 600,
            padding: '16px',
            borderRadius: '8px 8px 0 0',
            fontSize: '18px',
          }}
        >
          📢 Important Notification
        </div>
        <div style={{ padding: '24px 16px' }}>
          <p style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
            {message}
          </p>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            padding: '16px',
            borderTop: '1px solid #e0e0e0',
            gap: '8px',
          }}
        >
          <button
            onClick={handleClose}
            style={{
              backgroundColor: '#2196f3',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              padding: '8px 16px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 500,
            }}
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
