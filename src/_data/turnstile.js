// Turnstile site key for the booking assistant (M05-11-CT-01, PD-80).
// CommonJS Eleventy data file, exposed to templates as `turnstile.sitekey`.
// The site key is public. The Turnstile secret key never appears here or
// anywhere else in the repository.
module.exports = {
  sitekey: process.env.TURNSTILE_SITEKEY || '1x00000000000000000000AA',
};
