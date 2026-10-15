/* eslint-disable */
import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, Home } from 'lucide-react';

import { Helmet } from 'react-helmet-async';

const NotFound = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white flex flex-col justify-between font-sans transition-colors duration-300">
      <Helmet>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div className="flex-1 flex items-center justify-center pt-24 pb-12 px-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-md w-full text-center"
        >
          <div className="w-24 h-24 bg-red-50 dark:bg-red-500/10 text-red-500 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-8 shadow-sm">
            <AlertTriangle className="w-12 h-12" />
          </div>
          
          <h1 className="text-6xl font-black mb-4 tracking-tighter">404</h1>
          <h2 className="text-2xl font-bold mb-4 text-slate-800 dark:text-zinc-200">Page not found</h2>
          
          <p className="text-slate-500 dark:text-zinc-400 mb-8 leading-relaxed font-medium">
            Sorry, we couldn't find the page you're looking for. It might have been moved, deleted, or never existed in the first place.
          </p>
          
          <Link 
            to="/" 
            className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white font-bold rounded-2xl transition-all shadow-lg hover:-translate-y-0.5 active:scale-95"
          >
            <Home className="w-5 h-5" />
            Back to Home
          </Link>
        </motion.div>
      </div>
    </div>
  );
};

export default NotFound;
