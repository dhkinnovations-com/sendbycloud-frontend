import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Helmet } from 'react-helmet-async';
import { Users, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { selectIsAuthenticated } from '../../../store/authSlice';
import {
  usePreviewTeamInviteQuery,
  useAcceptTeamInviteMutation,
} from '../../myAccount/api/teamApi';
import Toast from '../../../shared/components/Toast';
import { teamJoinPath, tryAcceptTeamInviteToken } from '../../../shared/utils/teamInviteFlow';

const TeamJoin = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const token = searchParams.get('token') || searchParams.get('invite') || '';
  const autoAcceptStarted = useRef(false);

  const { data, isLoading, isError, error } = usePreviewTeamInviteQuery(token, {
    skip: !token,
  });
  const invite = data?.invite;
  const [acceptInvite, { isLoading: accepting }] = useAcceptTeamInviteMutation();
  const [toast, setToast] = useState(null);
  const [acceptError, setAcceptError] = useState('');

  const joinPath = useMemo(() => teamJoinPath(token), [token]);

  const registerUrl = invite?.email
    ? `/register?email=${encodeURIComponent(invite.email)}&next=${encodeURIComponent(joinPath)}`
    : `/register?next=${encodeURIComponent(joinPath)}`;
  const loginUrl = invite?.email
    ? `/login?email=${encodeURIComponent(invite.email)}&next=${encodeURIComponent(joinPath)}`
    : `/login?next=${encodeURIComponent(joinPath)}`;

  const primaryIsLogin = Boolean(invite?.accountExists);
  const primaryUrl = primaryIsLogin ? loginUrl : registerUrl;
  const secondaryUrl = primaryIsLogin ? registerUrl : loginUrl;
  const primaryLabel = primaryIsLogin ? 'Sign in' : 'Create account';
  const secondaryLabel = primaryIsLogin ? 'Create account' : 'Sign in';

  useEffect(() => {
    if (!token || !isAuthenticated || autoAcceptStarted.current) return;
    autoAcceptStarted.current = true;

    (async () => {
      const result = await tryAcceptTeamInviteToken(dispatch, token);
      if (result.ok) {
        setToast({ type: 'success', message: result.message });
        navigate('/my-account/uploads', {
          replace: true,
          state: { teamMessage: result.message },
        });
        return;
      }
      setAcceptError(result.message || 'Could not join team.');
    })();
  }, [token, isAuthenticated, dispatch, navigate]);

  const handleManualAccept = async () => {
    if (!token) return;
    setAcceptError('');
    try {
      const res = await acceptInvite({ token }).unwrap();
      setToast({ type: 'success', message: res.msg || 'Joined team' });
      navigate('/my-account/uploads', { replace: true });
    } catch (err) {
      setAcceptError(err?.data?.msg || 'Could not accept invitation.');
    }
  };

  if (!token) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-6 text-center">
        <div>
          <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-white mb-2">Invalid invitation link</h1>
          <p className="text-zinc-400 text-sm mb-6">This link is missing an invitation token.</p>
          <Link to="/login" className="text-[var(--sbc-primary-600)] font-bold text-sm">
            Go to sign in
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-zinc-500">
        <Loader2 className="w-8 h-8 animate-spin mr-3" />
        Loading invitation…
      </div>
    );
  }

  if (isError || !invite) {
    const msg = error?.data?.msg || 'This invitation is invalid or has expired.';
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-6 text-center">
        <div className="max-w-md">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-white mb-2">Invitation unavailable</h1>
          <p className="text-zinc-400 text-sm">{msg}</p>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
        <Helmet>
          <title>Join team - SendByCloud</title>
          <meta name="robots" content="noindex, follow" />
        </Helmet>
        {toast && (
          <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
        )}
        <Users className="w-12 h-12 text-blue-500 mx-auto mb-4" />
        <h1 className="text-2xl font-black text-white mb-2">Join {invite.ownerName || invite.ownerEmail}&apos;s team</h1>
        <p className="text-zinc-400 text-sm mb-6 max-w-md">
          Share their {invite.userStorage || 'team'} storage pool. Use{' '}
          <strong className="text-zinc-200">{invite.email}</strong> on your account.
        </p>
        {acceptError && (
          <p className="text-red-400 text-sm mb-4 max-w-md">{acceptError}</p>
        )}
        {!acceptError && accepting && (
          <p className="text-zinc-500 text-sm mb-4 flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Joining team…
          </p>
        )}
        {acceptError && (
          <button
            type="button"
            disabled={accepting}
            onClick={handleManualAccept}
            className="sbc-btn px-6 py-3 bg-[var(--sbc-primary-600)] text-white font-bold text-sm rounded-2xl disabled:opacity-60"
          >
            {accepting ? 'Joining…' : 'Try again'}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
      <Helmet>
        <title>Team invitation - SendByCloud</title>
        <meta name="robots" content="noindex, follow" />
      </Helmet>
      <Users className="w-12 h-12 text-blue-500 mx-auto mb-4" />
      <h1 className="text-2xl font-black text-white mb-2">You&apos;re invited to a team</h1>
      <p className="text-zinc-400 text-sm mb-2 max-w-lg">
        <strong className="text-zinc-200">{invite.ownerName || invite.ownerEmail}</strong> invited you
        to collaborate and share their <strong className="text-zinc-200">{invite.userStorage || 'team'}</strong>{' '}
        storage.
      </p>
      <p className="text-zinc-500 text-xs mb-8 max-w-md">
        Use <strong className="text-zinc-300">{invite.email}</strong> when you sign up or sign in.
        {invite.hasUnverifiedAccount && !invite.accountExists
          ? ' We found an unverified signup for this email — check your inbox or finish creating your account below.'
          : null}
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center w-full max-w-sm">
        <Link
          to={primaryUrl}
          className="sbc-btn px-6 py-3 bg-[var(--sbc-primary-600)] text-white font-bold text-sm rounded-2xl text-center"
        >
          {primaryLabel}
        </Link>
        <Link
          to={secondaryUrl}
          className="px-6 py-3 rounded-2xl border border-white/10 text-zinc-200 font-bold text-sm text-center"
        >
          {secondaryLabel}
        </Link>
      </div>
      <p className="mt-8 text-zinc-600 text-xs flex items-center gap-1.5">
        <CheckCircle2 className="w-3.5 h-3.5" />
        After signing in, you&apos;ll join the team automatically.
      </p>
    </div>
  );
};

export default TeamJoin;
