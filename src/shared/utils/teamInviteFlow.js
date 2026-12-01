import teamApi from '../../features/myAccount/api/teamApi';
import { sanitizeAuthRedirect } from './authRedirect';

/** Same-origin relative path only (post-login / post-verify redirect). */
export function sanitizeAuthNext(next) {
  if (!next || typeof next !== 'string') return '';
  const trimmed = next.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '';
  if (trimmed.length > 512) return '';
  return trimmed;
}

export function teamJoinPath(token) {
  if (!token) return '';
  return `/team/join?token=${encodeURIComponent(token)}`;
}

export function extractInviteTokenFromNext(next) {
  const safe = sanitizeAuthNext(next);
  if (!safe) return '';
  try {
    const url = new URL(safe, 'http://localhost');
    const fromToken = url.searchParams.get('token');
    if (fromToken) return fromToken.trim();
    const legacyInvite = url.searchParams.get('invite');
    if (legacyInvite) return legacyInvite.trim();
  } catch {
    /* fall through to regex */
  }
  const tokenMatch = safe.match(/[?&]token=([^&]+)/);
  if (tokenMatch) return decodeURIComponent(tokenMatch[1]).trim();
  const inviteMatch = safe.match(/[?&]invite=([^&]+)/);
  if (inviteMatch) return decodeURIComponent(inviteMatch[1]).trim();
  return '';
}

export function extractInviteTokenFromSearchParams(searchParams) {
  if (!searchParams) return '';
  const direct = searchParams.get('token');
  if (direct?.trim()) return direct.trim();
  const legacy = searchParams.get('invite');
  if (legacy?.trim()) return legacy.trim();
  return extractInviteTokenFromNext(searchParams.get('next') || '');
}

export function isTeamInviteNext(next) {
  const safe = sanitizeAuthNext(next);
  if (!safe) return false;
  return safe.includes('/team/join') || safe.includes('/sub-users');
}

export async function tryAcceptTeamInviteToken(dispatch, token) {
  if (!token?.trim() || !dispatch) {
    return { ok: false, message: 'Missing invite token.' };
  }
  const result = await dispatch(
    teamApi.endpoints.acceptTeamInvite.initiate({ token: token.trim() })
  );
  if (result.error) {
    const message =
      result.error?.data?.msg ||
      result.error?.data?.message ||
      'Could not accept invitation.';
    return { ok: false, message };
  }
  return {
    ok: true,
    message: result.data?.msg || 'You joined the team.',
  };
}

/**
 * After login / verify: auto-accept team invite when `next` or `token` is present.
 */
export async function resolvePostAuthNavigation(searchParams, dispatch) {
  const rawNext = searchParams?.get?.('next') || '';
  const crossApp = sanitizeAuthRedirect(rawNext);
  const next = sanitizeAuthNext(rawNext);
  const inviteToken = extractInviteTokenFromSearchParams(searchParams);

  if (inviteToken && dispatch) {
    const accept = await tryAcceptTeamInviteToken(dispatch, inviteToken);
    if (accept.ok) {
      return {
        path: '/my-account/uploads',
        teamMessage: accept.message,
      };
    }
    if (crossApp?.type === 'absolute') {
      return { path: crossApp.url, external: true, teamError: accept.message };
    }
    if (next) {
      return { path: next, teamError: accept.message };
    }
    return { path: teamJoinPath(inviteToken), teamError: accept.message };
  }

  if (crossApp?.type === 'absolute') {
    return { path: crossApp.url, external: true };
  }

  return { path: next || '/' };
}
