import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsAuthenticated } from '../../store/authSlice';
import { hasClientAuthSession } from '../utils/clientAuth';
import FloatingLoader from './floatingLoader';

const ProtectedRoute = ({ children }) => {
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const rehydrated = useSelector((state) => state._persist?.rehydrated);
    const location = useLocation();

    const session = hasClientAuthSession(isAuthenticated, rehydrated);

    if (session === null) {
        return (
            <div className="w-full min-h-[50vh] flex items-center justify-center">
                <FloatingLoader type="logo" />
            </div>
        );
    }

    if (!session) {
        return <Navigate to="/" replace state={{ from: location.pathname }} />;
    }

    return children;
};

export default ProtectedRoute;
