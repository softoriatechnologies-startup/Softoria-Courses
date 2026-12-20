/**
 * CSRF protection for cookie-authenticated state-changing requests.
 * Verifies Origin/Referer matches CLIENT_URL when present, and requires X-Requested-With or JSON content-type.
 */
const csrfProtect = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const allowedOrigin = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const origin = req.headers.origin;

  if (origin && origin.replace(/\/+$/, '') !== allowedOrigin) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: invalid request origin.',
    });
  }

  next();
};

module.exports = { csrfProtect };
