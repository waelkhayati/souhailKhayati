# Secure Admin Access System

This document outlines the secure admin authentication system with working days and calendar notifications implemented for the Urologue Khayati website.

## Features

✅ **PBKDF2 Password Hashing** - Industry-standard password hashing with 200,000 iterations
✅ **HTTP-Only Cookies** - Session tokens in secure, HTTP-only cookies (not accessible via JavaScript)
✅ **Server-Side Session Validation** - All authentication checks happen on the backend
✅ **HMAC-SHA256 Session Tokens** - Cryptographically signed session tokens
✅ **Rate Limiting** - Protection against brute-force login attacks (max 5 attempts per 15 minutes per IP)
✅ **Security Headers** - Proper security headers to prevent XSS, clickjacking, and other attacks
✅ **Session Expiration** - Sessions expire after 8 hours of inactivity
✅ **IP-Based Rate Limiting** - Attack attempts are tracked per client IP address
✅ **Dynamic Working Days Configuration** - Doctor can select which days he works
✅ **Calendar Notifications** - Add messages to specific dates that display to patients as popups
✅ **Case-Insensitive Login** - Username login accepts any case combination

## Environment Setup

### 1. Generate Required Secrets

Before running the application, generate the required environment variables:

```bash
# Generate admin password hash
node -e "const crypto=require('crypto'); const salt=crypto.randomBytes(16).toString('hex'); const hash=crypto.pbkdf2Sync('your_secure_password_here', salt, 200000, 32, 'sha256').toString('hex'); console.log(\`\${salt}:\${hash}\`);"

# Generate session secret (32 bytes of random data)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 2. Configure Environment Variables

Create a `.env.local` file in the project root with:

```env
ADMIN_USERNAME=admin
ADMIN_PASSWORD_HASH=<generated-hash-from-above>
ADMIN_SESSION_SECRET=<generated-secret-from-above>
```

**⚠️ SECURITY WARNING:**
- Never commit `.env.local` file to version control
- Use `.env.example` as a template only
- Always use a strong, unique password
- Keep the session secret private and rotate it periodically
- Use separate credentials for production and development

## Architecture

### Authentication Flow

```
1. User enters username/password → Login Page
2. Form submits to /api/admin/login → API Route
3. Rate limit check on client IP ← RateLimit Middleware
4. Username and password validation ← Auth Library
5. PBKDF2 password verification ← Crypto (with timing-safe comparison)
6. Session token creation (HMAC-signed) ← JWT-like token
7. HTTP-Only cookie set in response ← Secure Cookie
8. User redirected to /admin dashboard ← Protected Route
9. Admin page validates session server-side ← getServerSideProps
```

### Working Days & Calendar Flow

```
Admin Dashboard:
├── Working Days Configuration
│   ├── Select days (Sunday-Saturday)
│   ├── POST /api/admin/working-days
│   └── Saved to .data/working-days.json
│
├── Year Calendar with Notifications
│   ├── View full month calendar
│   ├── Click on day to add/edit message
│   ├── Working days highlighted in blue
│   ├── Days with messages highlighted in yellow
│   ├── Dialog to enter notification message
│   ├── POST /api/admin/calendar-events (save)
│   └── Saved to .data/calendar-events.json
│
Public Website:
├── NotificationPopup component loads
├── GET /api/admin/calendar-events (public, no auth)
├── Check if today has a message
└── Display popup if message exists
```

### File Structure

```
lib/
  ├── admin-auth.ts           # Core authentication logic
  └── admin-api-middleware.ts # API route protection middleware

pages/
  ├── _app.tsx                # Main app wrapper + NotificationPopup
  ├── admin.tsx               # Admin dashboard
  └── admin/
      └── login.tsx           # Login page
  
api/
  └── admin/
      ├── login.ts            # Login endpoint with rate limiting
      ├── logout.ts           # Logout endpoint
      ├── working-days.ts     # Manage doctor's working days
      └── calendar-events.ts  # Manage patient notification messages

components/
  └── NotificationPopup.tsx   # Public popup component for website

.data/ (auto-created)
  ├── working-days.json       # Stored working days configuration
  └── calendar-events.json    # Stored calendar event messages
```

## Security Considerations

### What This System Protects Against

- **Brute Force Attacks**: Rate limiting prevents multiple login attempts
- **XSS (Cross-Site Scripting)**: HTTP-only cookies prevent JavaScript access
- **CSRF**: SameSite cookie attribute configured
- **Password Cracking**: PBKDF2 with 200,000 iterations and timing-safe comparison
- **Session Hijacking**: Server-side session validation with HMAC signatures
- **Timing Attacks**: Uses `crypto.timingSafeEqual()` for constant-time comparison

### What It Doesn't Protect Against

- **Network-Level Attacks**: Use HTTPS in production (enforced via Secure cookie flag)
- **Compromised Server**: If the server is compromised, all security is lost
- **Weak Passwords**: User must choose a strong password
- **Lost Devices**: If a user's device is compromised, sessions can be stolen

## Usage

### For Users

1. Navigate to `/admin/login`
2. Enter your admin username and password
3. You'll be logged in for 8 hours
4. Click "Log out" to end your session
5. If you exceed 5 failed login attempts, you'll be rate-limited for 15 minutes

### Working Days Configuration

1. In the admin dashboard, locate the **📅 Working Days** card (left side)
2. Check/uncheck boxes for each day of the week
3. Changes are saved automatically
4. Days are displayed as:
   - **Blue background**: Working days
   - **Gray background**: Non-working days
5. Selected days appear in the summary below the checkboxes

### Calendar Notifications

1. In the admin dashboard, locate the **📆 Calendar & Notifications** section (full width)
2. Use the **Prev** and **Next** buttons to navigate months
3. Click on any day in the calendar to add/edit a notification
4. A dialog will appear where you can:
   - **Add new message**: Enter text and click "Save"
   - **Edit message**: Change text and click "Save"
   - **Delete message**: Click "Delete" button
5. Days with messages show a **📍 indicator** and yellow background
6. Messages are public (displayed on the website as popups)

### Patient Notifications

When patients visit the website:
- A popup automatically appears if there's a message for the current day
- The notification shows the doctor's message
- Patients can dismiss it with the "Dismiss" button
- Notifications only appear once per page load for the current day

### For Developers

#### Protecting API Routes

Use the middleware to protect your admin API endpoints:

```typescript
import { withAdminAuth } from '../lib/admin-api-middleware';

const handler = async (req, res) => {
  // Your protected logic here
  return res.status(200).json({ success: true });
};

export default withAdminAuth(handler);
```

#### Protecting Pages

Use `getServerSideProps` to check authentication:

```typescript
export const getServerSideProps: GetServerSideProps = async ({ req }) => {
  const token = getCookieValue(req.headers.cookie, 'admin_session');
  
  if (!token || !validateAdminSessionToken(token, secret)) {
    return {
      redirect: {
        destination: '/admin/login',
        permanent: false,
      },
    };
  }

  return { props: {} };
};
```

## Troubleshooting

### "Missing required admin env vars" Error

**Cause**: Environment variables not configured
**Solution**: Set `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, and `ADMIN_SESSION_SECRET` in `.env.local`

### "Invalid username or password" Login Error

**Cause**: Incorrect credentials
**Solution**: 
- Verify you generated the password hash correctly
- Double-check the username matches `ADMIN_USERNAME`
- Regenerate the hash if unsure

### "Too many login attempts" Error

**Cause**: More than 5 failed login attempts in 15 minutes
**Solution**: Wait 15 minutes and try again, or restart the server to clear rate limit

### Session Expires Unexpectedly

**Cause**: Session TTL is 8 hours
**Solution**: Log out and log back in to refresh the session

### Notifications Not Appearing on Website

**Cause**: Calendar events not stored or endpoint failing
**Solution**: 
- Check browser console for errors
- Verify `/api/admin/calendar-events` endpoint works
- Ensure .data/ folder exists (created automatically)
- Check file permissions on server

### Working Days Not Saving

**Cause**: API error or permission issue
**Solution**:
- Verify you're authenticated
- Check browser network tab for failed requests
- Ensure .data/ folder is writable

## Data Storage

All admin configuration is stored in the `.data/` folder:

- **`.data/working-days.json`** - Array of working day numbers (0-6, where 0=Sunday)
- **`.data/calendar-events.json`** - Map of dates to event messages

These files are:
- ✅ Created automatically on first save
- ✅ Ignored by git (.gitignore)
- ⚠️ NOT backed up automatically - back up regularly
- ⚠️ Lost if `.data/` folder is deleted

### Backup Recommendations

```bash
# Backup admin data
cp -r .data/ backups/data-$(date +%Y%m%d).backup/

# Or use your hosting provider's backup service
```

## Production Deployment

### Requirements

1. **HTTPS Only**: Always use HTTPS in production
2. **Strong Credentials**: Use a very strong admin password (20+ characters)
3. **Rotate Secrets**: Periodically rotate the session secret
4. **Environment Variables**: Use your hosting provider's secret management
5. **Monitor Logs**: Track failed login attempts for security audits
6. **Backup Access**: Maintain a backup authentication method
7. **Data Backup**: Regularly backup the `.data/` folder

### Recommended Enhancements for Production

- Add 2FA (Two-Factor Authentication)
- Implement IP whitelisting for admin access
- Add email notifications for login attempts
- Enable audit logging for all admin actions
- Use a database instead of JSON files for scalability
- Implement session revocation mechanism
- Add rate limiting at reverse proxy level (nginx/CloudFlare)
- Monitor disk space for `.data/` folder growth

## API Endpoints

### Working Days Endpoints

**GET `/api/admin/working-days`** - Get current working days
- **Auth Required**: Yes
- **Response**: `{ workingDays: [3, 5] }` (array of day numbers 0-6)

**POST `/api/admin/working-days`** - Update working days
- **Auth Required**: Yes
- **Body**: `{ workingDays: [3, 5] }`
- **Response**: `{ message: "Working days updated", workingDays: [...] }`

### Calendar Events Endpoints

**GET `/api/admin/calendar-events`** - Get all calendar events
- **Auth Required**: No (public endpoint)
- **Response**: `{ events: { "2026-09-20": { date, message, createdAt }, ... } }`

**POST `/api/admin/calendar-events`** - Add/update event
- **Auth Required**: Yes
- **Body**: `{ date: "2026-09-20", message: "Clinic closed today" }`
- **Response**: `{ message: "Event saved", event: { date, message, createdAt } }`

**DELETE `/api/admin/calendar-events`** - Delete event
- **Auth Required**: Yes
- **Body**: `{ date: "2026-09-20" }`
- **Response**: `{ message: "Event deleted successfully" }`

## Testing

To test the admin system:

1. Generate credentials:
   ```bash
   # Password: testadmin123
   node -e "const crypto=require('crypto'); const salt=crypto.randomBytes(16).toString('hex'); const hash=crypto.pbkdf2Sync('testadmin123', salt, 200000, 32, 'sha256').toString('hex'); console.log(\`\${salt}:\${hash}\`);"
   ```

2. Set in `.env.local`:
   ```env
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD_HASH=<generated-from-above>
   ADMIN_SESSION_SECRET=test-secret-32-characters-minimum
   ```

3. Run development server:
   ```bash
   npm run dev
   ```

4. Visit `http://localhost:3000/admin/login` and test:
   - Valid credentials login
   - Invalid password errors
   - Rate limiting (5 failed attempts)
   - Session persistence
   - Logout functionality

## Support

For security issues, please do not open public issues. Contact the maintainers directly.

For other issues, please provide:
- Error message
- Steps to reproduce
- Environment details (OS, Node version)
