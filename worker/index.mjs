// Worker entry (M05-01-CV-01, PD-62). Runs before static assets only for
// /api/* (wrangler.jsonc assets.run_worker_first). Same-origin; no CORS.
import {
  CoverageConfigurationError,
  getCoverageByPostalCode,
  InvalidPostalCodeError,
} from './coverage.mjs';
import { handleContact } from './contact.mjs';

const LOG_PREFIX = '[Servicio Munguía Cobertura]';
const COVERAGE_PREFIX = '/api/coverage/';
const CONTACT_PATH = '/api/contact';

function json(body, status, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...extraHeaders },
  });
}

// WordPress WP_Error JSON shape: { code, message, data: { status } }.
function errorResponse(code, message, status, extraHeaders) {
  return json({ code, message, data: { status } }, status, extraHeaders);
}

const notFound = () => errorResponse('sm_not_found', 'Not Found', 404);

async function handleCoverage(env, rawSegment) {
  let segment;
  try {
    segment = decodeURIComponent(rawSegment);
  } catch {
    segment = rawSegment; // Malformed escape: fails the 5-digit check below.
  }

  try {
    const result = await getCoverageByPostalCode(env.COVERAGE_DB, segment);
    return json(result, 200, {
      'Cache-Control': 'public, max-age=300',
      'X-Robots-Tag': 'noindex, nofollow',
    });
  } catch (error) {
    if (error instanceof InvalidPostalCodeError) {
      return errorResponse('sm_invalid_postal_code', error.message, 400);
    }
    if (error instanceof CoverageConfigurationError) {
      console.error(`${LOG_PREFIX} ${error.message}`);
      return errorResponse(
        'sm_coverage_configuration_error',
        'No fue posible consultar la cobertura en este momento.',
        503,
      );
    }
    console.error(`${LOG_PREFIX} Unexpected error: ${error?.message ?? error}`);
    return errorResponse(
      'sm_coverage_internal_error',
      'Ocurrió un error inesperado al consultar la cobertura.',
      500,
    );
  }
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (!pathname.startsWith('/api/')) {
      return notFound();
    }

    if (pathname === CONTACT_PATH) {
      return handleContact(request, env);
    }

    const isCoverage =
      pathname.startsWith(COVERAGE_PREFIX) &&
      pathname.length > COVERAGE_PREFIX.length &&
      !pathname.slice(COVERAGE_PREFIX.length).includes('/');

    if (!isCoverage) {
      return notFound();
    }

    if (request.method !== 'GET') {
      return errorResponse('sm_method_not_allowed', 'Method Not Allowed', 405, { Allow: 'GET' });
    }

    return handleCoverage(env, pathname.slice(COVERAGE_PREFIX.length));
  },
};
