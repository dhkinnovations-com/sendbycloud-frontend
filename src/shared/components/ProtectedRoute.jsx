import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logOut, selectIsAuthenticated } from '../../store/authSlice';
import { hasClientAuthSession } from '../utils/clientAuth';
import { invalidateLoginSession } from '../../features/auth/utils/loginSession';
import FloatingLoader from './floatingLoader';

const ProtectedRoute = ({ children }) => {
    const dispatch = useDispatch();
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const rehydrated = useSelector((state) => state._persist?.rehydrated);
    const location = useLocation();

    const session = hasClientAuthSession(isAuthenticated, rehydrated);

    const denyAccess = rehydrated === true && !session;

    useEffect(() => {
        if (!denyAccess) return;
        invalidateLoginSession();
        dispatch(logOut());
        try {
            window.localStorage.removeItem('token');
            window.localStorage.removeItem('name');
            window.localStorage.removeItem('profileImage');
        } catch {
            /* ignore */
        }
    }, [denyAccess, dispatch]);

    if (session === null) {
        return (
            <div className="w-full min-h-[50vh] flex items-center justify-center">
                <FloatingLoader type="logo" />
            </div>
        );
    }

    if (!session) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location.pathname + location.search }}
            />
        );
    }

    return children;
};

export default ProtectedRoute;
