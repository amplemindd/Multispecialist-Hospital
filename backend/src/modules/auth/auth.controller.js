const env = require('../../config/env');
const { sendSuccess } = require('../../utils/apiResponse');
const { loginSchema } = require('./auth.validation');
const authService = require('./auth.service');

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

const login = async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const result = await authService.loginUser({
      ...parsed,
      deviceInfo: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    res.cookie('refreshToken', result.refreshToken, REFRESH_COOKIE_OPTIONS);

    return sendSuccess(res, {
      message: 'Login successful',
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    });
  } catch (err) {
    next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;
    const result = await authService.refreshAccessToken(token);

    return sendSuccess(res, {
      message: 'Token refreshed',
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;
    await authService.logoutUser(token);
    res.clearCookie('refreshToken', REFRESH_COOKIE_OPTIONS);

    return sendSuccess(res, { message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};

const me = async (req, res, next) => {
  try {
    const user = await authService.getCurrentUser(req.user.userId);
    return sendSuccess(res, {
      message: 'Current user profile fetched',
      data: user,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { login, refresh, logout, me };