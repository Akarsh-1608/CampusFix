import { env } from '../config/env.js';
import * as authService from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendCreated, sendSuccess } from '../utils/response.js';

const REFRESH_COOKIE_NAME = 'refreshToken';

function getCookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSecure ? 'none' : 'lax',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

function extractRequestMeta(req) {
  return {
    ipAddress: req.ip || req.socket?.remoteAddress || null,
    userAgent: req.get('user-agent') || null,
  };
}

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body, extractRequestMeta(req));

  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getCookieOptions());

  return sendCreated(
    res,
    {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    },
    'Registration successful'
  );
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body, extractRequestMeta(req));

  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getCookieOptions());

  return sendSuccess(
    res,
    {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    },
    'Login successful'
  );
});

export const refresh = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
  const result = await authService.refreshSession(rawToken, extractRequestMeta(req));

  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getCookieOptions());

  return sendSuccess(
    res,
    {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    },
    'Token refreshed'
  );
});

export const logout = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
  await authService.logoutUser(rawToken, extractRequestMeta(req));

  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSecure ? 'none' : 'lax',
    path: '/api/auth',
  });

  return sendSuccess(res, null, 'Logged out successfully');
});
