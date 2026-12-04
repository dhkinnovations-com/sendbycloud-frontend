import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { frontendReferrerPolicy } from '../utils/referrerPolicy.js';

export default function RouteReferrerPolicy() {
    const { pathname, search } = useLocation();
    const policy = frontendReferrerPolicy(pathname, search);

    useLayoutEffect(() => {
        // Install only in the browser. A prerendered SPA shell can serve a different route.
        const meta = document.createElement('meta');
        meta.name = 'referrer';
        meta.content = policy;
        document.head.appendChild(meta);
        return () => meta.remove();
    }, [policy]);

    return null;
}
