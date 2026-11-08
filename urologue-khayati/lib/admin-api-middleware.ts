import type { NextApiRequest, NextApiResponse } from 'next';
import { isAdminAuthenticated, getSecurityHeaders } from './admin-auth';

export type AdminApiHandler = (req: NextApiRequest, res: NextApiResponse) => void | Promise<void>;

/**
 * Middleware to protect admin API routes.
 * Checks for valid admin session and sets security headers.
 */
export function withAdminAuth(handler: AdminApiHandler): AdminApiHandler {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    // Set security headers on all responses
    Object.entries(getSecurityHeaders()).forEach(([key, value]) => {
      res.setHeader(key, value);
    });

    res.setHeader('Cache-Control', 'no-store');

    // Check if user is authenticated
    if (!(await isAdminAuthenticated(req))) {
      return res.status(401).json({ message: 'Nicht angemeldet. Für diesen Bereich ist eine Admin-Anmeldung erforderlich.' });
    }

    // Call the actual handler
    return handler(req, res);
  };
}

/**
 * Middleware to only allow specific HTTP methods.
 */
export function withMethodValidation(allowedMethods: string[], handler: AdminApiHandler): AdminApiHandler {
  return (req: NextApiRequest, res: NextApiResponse) => {
    if (!allowedMethods.includes(req.method?.toUpperCase() ?? '')) {
      res.setHeader('Allow', allowedMethods.join(', '));
      return res.status(405).json({ message: `Method not allowed. Allowed: ${allowedMethods.join(', ')}` });
    }

    return handler(req, res);
  };
}

/**
 * Compose multiple middleware functions.
 */
export function compose(...middlewares: AdminApiHandler[]): AdminApiHandler {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    let index = -1;

    const dispatch = (i: number): Promise<void> => {
      if (i <= index) return Promise.resolve();
      index = i;

      if (i >= middlewares.length) {
        return Promise.resolve();
      }

      try {
        return Promise.resolve(middlewares[i](req, res)).then(() => dispatch(i + 1));
      } catch (err) {
        if (!res.headersSent) {
          res.status(500).json({ message: 'Internal server error' });
        }
        return Promise.reject(err);
      }
    };

    return dispatch(0);
  };
}
