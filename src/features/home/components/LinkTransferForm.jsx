/* eslint-disable */
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';
import { useSelector } from 'react-redux';
import { selectIsAuthenticated } from '../../../store/authSlice';
import { useUpload } from '../../../shared/context/UploadContext';

const LinkTransferForm = ({
    message,
    setMessage,
    password,
    setPassword,
    selfDestruct,
    setSelfDestruct,
    isDownloadAble,
    setIsDownloadAble,
    expiresIn,
    setExpiresIn,
    transferType,
    price,
    setPrice,
    isSellMode,
    setIsSellMode,
    onExpiryWarning,
    onViewOnlyUpsell,
    isReferralBonusActive: propsIsReferralBonusActive,
    maxFileExpiryDays: propsMaxFileExpiryDays
}) => {
    const uploadCtx = useUpload() || {};
    const isBonusActive = propsIsReferralBonusActive ?? uploadCtx.isReferralBonusActive;
    const maxExpiryDays = propsMaxFileExpiryDays ?? uploadCtx.maxFileExpiryDays ?? (isBonusActive ? 30 : 7);
    const [showPassword, setShowPassword] = useState(false);
    const isAuthenticated = useSelector(selectIsAuthenticated);
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="w-full mb-2 pt-2"
        >
            <div className="flex flex-col gap-4">
                <div className="relative group/input">
                    <div className="absolute inset-0 bg-gradient-to-b from-gray-50 to-gray-100 dark:from-zinc-900 dark:to-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl transition-all group-focus-within/input:ring-4 group-focus-within/input:ring-blue-100 dark:group-focus-within/input:ring-blue-900/40 group-focus-within/input:border-blue-400 dark:group-focus-within/input:border-blue-500 group-focus-within/input:bg-white dark:group-focus-within/input:bg-zinc-900 group-hover/input:border-gray-300 dark:group-hover/input:border-zinc-600" />
                    <textarea
                        placeholder="Message"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="relative w-full bg-transparent outline-none text-[12px] text-gray-800 dark:text-zinc-200 placeholder-gray-400 dark:placeholder-zinc-500 font-medium px-2.5 py-1.5 z-10 resize-none h-[50px]"
                    />
                </div>

                <motion.div
                    animate={{
                        boxShadow: selfDestruct ? '0 0 0 3px rgba(239,68,68,0.08)' : '0 0 0 0px rgba(239,68,68,0)',
                    }}
                    transition={{ duration: 0.3 }}
                    className={`flex items-center justify-between border rounded-xl px-2.5 py-2 cursor-pointer transition-colors duration-300 ${selfDestruct ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/50' : 'bg-gray-50/80 dark:bg-zinc-800 border-gray-100 dark:border-zinc-700'}`}
                    onClick={() => setSelfDestruct(prev => !prev)}
                >
                    <div className="flex items-center gap-2">
                        <motion.div
                            animate={selfDestruct ? { scale: [1, 1.3, 1], rotate: [-5, 5, -5, 0] } : { scale: 1, rotate: 0 }}
                            transition={{ duration: 0.5 }}
                            className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm shrink-0 transition-colors duration-300 ${selfDestruct ? 'bg-red-100 dark:bg-red-500/20' : 'bg-gray-100 dark:bg-zinc-700'}`}
                        >
                            🔥
                        </motion.div>
                        <div className="flex flex-col">
                            <span className={`text-[11px] font-bold transition-colors duration-300 ${selfDestruct ? 'text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-zinc-300'}`}>
                                Self destruct
                            </span>
                            <span className="text-[9px] text-gray-400 dark:text-zinc-500 font-medium">Delete after first download</span>
                        </div>
                    </div>
                    <div className={`relative w-9 h-5 rounded-full transition-colors duration-300 shrink-0 ${selfDestruct ? 'bg-gradient-to-r from-red-400 to-orange-400 dark:from-red-500 dark:to-orange-500 shadow-[0_0_8px_rgba(239,68,68,0.4)] dark:shadow-[0_0_8px_rgba(239,68,68,0.6)]' : 'bg-gray-200 dark:bg-zinc-700'}`}>
                        <motion.div
                            animate={{ x: selfDestruct ? 16 : 2 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                            className="absolute top-[2px] w-4 h-4 bg-white dark:bg-zinc-100 rounded-full shadow-md"
                        />
                    </div>
                </motion.div>

                <motion.div
                    animate={{
                        boxShadow: isDownloadAble ? '0 0 0 3px rgba(59,130,246,0.08)' : '0 0 0 0px rgba(59,130,246,0)',
                    }}
                    transition={{ duration: 0.3 }}
                    className={`flex items-center justify-between border rounded-xl px-2.5 py-2 cursor-pointer transition-colors duration-300 ${isDownloadAble ? 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/50' : 'bg-gray-50/80 dark:bg-zinc-800 border-gray-100 dark:border-zinc-700'}`}
                    onClick={() => {
                        if (!isDownloadAble && !isAuthenticated) {
                            if (onViewOnlyUpsell) onViewOnlyUpsell();
                            return;
                        }
                        setIsDownloadAble(prev => !prev);
                    }}
                >
                    <div className="flex items-center gap-2">
                        <motion.div
                            animate={isDownloadAble ? { scale: [1, 1.2, 1] } : { scale: 1 }}
                            transition={{ duration: 0.5 }}
                            className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm shrink-0 transition-colors duration-300 ${isDownloadAble ? 'bg-blue-100 dark:bg-blue-500/20' : 'bg-gray-100 dark:bg-zinc-700'}`}
                        >
                            🚫
                        </motion.div>
                        <div className="flex flex-col">
                            <span className={`text-[11px] font-bold transition-colors duration-300 ${isDownloadAble ? 'text-[#2e3d8e] dark:text-blue-400' : 'text-gray-700 dark:text-zinc-300'}`}>
                                View Only
                            </span>
                            <span className="text-[9px] text-gray-400 dark:text-zinc-500 font-medium">Disable downloads</span>
                        </div>
                    </div>
                    <div className={`relative w-9 h-5 rounded-full transition-colors duration-300 shrink-0 ${isDownloadAble ? 'bg-gradient-to-r from-blue-400 to-indigo-400 dark:from-[#2e3d8e] dark:to-[#1f295e] shadow-[0_0_8px_rgba(59,130,246,0.4)] dark:shadow-[0_0_8px_rgba(59,130,246,0.6)]' : 'bg-gray-200 dark:bg-zinc-700'}`}>
                        <motion.div
                            animate={{ x: isDownloadAble ? 16 : 2 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                            className="absolute top-[2px] w-4 h-4 bg-white dark:bg-zinc-100 rounded-full shadow-md"
                        />
                    </div>
                </motion.div>

                <div className="mt-1">
                    <div className="flex items-center justify-between mb-1.5">
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">⏰ Expires in</p>
                        {isBonusActive ? (
                            <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/20 px-1.5 py-0.5 rounded-md">
                                Referral Perk Active
                            </span>
                        ) : null}
                    </div>
                    <div className="relative flex items-center bg-gray-100 dark:bg-zinc-800 rounded-xl p-[3px] gap-[2px]">
                        {[
                            { v: '1', l: '1d' },
                            { v: '3', l: '3d' },
                            { v: '7', l: '7d' },
                            { 
                                v: '30', 
                                l: '30d', 
                                isPerk: true, 
                                disabled: !isBonusActive && maxExpiryDays !== 30 
                            }
                        ].map(({ v, l, isPerk, disabled }) => (
                            <button
                                key={v}
                                type="button"
                                onClick={() => {
                                    if (disabled) {
                                        if (!isAuthenticated) {
                                            if (onExpiryWarning) onExpiryWarning(30);
                                            else alert("Please sign in or use a referral to get 30 days expiry.");
                                        } else {
                                            alert("30-Day Expiry is a Referral Perk! Refer friends to unlock 30-day link expiry and 30 GB bonus storage.");
                                        }
                                        return;
                                    }
                                    setExpiresIn(v);
                                    if ((v === '3' || v === '7') && !isAuthenticated) {
                                        if (onExpiryWarning) {
                                            onExpiryWarning(v);
                                        } else {
                                            alert("Please sign in to get more days expiry.");
                                        }
                                    }
                                }}
                                className={`relative flex-1 text-center text-[10px] font-bold py-1 rounded-lg z-10 transition-colors duration-200 ${disabled ? 'opacity-40 cursor-pointer' : 'cursor-pointer'}`}
                                style={{ color: expiresIn === v ? '#fff' : '#9ca3af' }}
                                title={disabled ? "Referral Perk: Refer friends to unlock 30 days expiry" : isPerk ? "30 Days - Referral Perk" : `${l} expiry`}
                            >
                                {expiresIn === v && (
                                    <motion.span
                                        layoutId="expiry-pill-link"
                                        className="absolute inset-0 rounded-lg bg-[#2e3d8e] shadow-[0_2px_8px_rgba(43,58,140,0.4)]"
                                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                                    />
                                )}
                                <span className="relative z-10 flex items-center justify-center gap-0.5">
                                    {l}
                                    {isPerk && (
                                        <span className={`text-[8px] px-1 py-0.2 rounded font-black ${expiresIn === v ? 'bg-amber-300 text-slate-900' : 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'}`}>
                                            Perk
                                        </span>
                                    )}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                <div>
                    <p className="text-[10px] text-gray-500 mb-1.5 mt-1">
                        Protect the upload with a password
                    </p>
                    <div className="relative group/input">
                        <div className="absolute inset-0 bg-gradient-to-b from-gray-50 to-gray-100 dark:from-zinc-900 dark:to-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl transition-all group-focus-within/input:ring-4 group-focus-within/input:ring-blue-100 dark:group-focus-within/input:ring-blue-900/40 group-focus-within/input:border-blue-400 dark:group-focus-within/input:border-blue-500 group-focus-within/input:bg-white dark:group-focus-within/input:bg-zinc-900 group-hover/input:border-gray-300 dark:group-hover/input:border-zinc-600" />
                        <div className="relative flex items-center z-10 w-full">
                            <input
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="new-password"
                                name="transfer-password-link"
                                placeholder="password"
                                className="w-full bg-transparent outline-none text-[12px] text-gray-800 dark:text-zinc-200 placeholder-gray-400 dark:placeholder-zinc-500 font-semibold px-2.5 py-1.5"
                            />
                            {password && (
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-300 transition-colors"
                                >
                                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Sell Mode Toggle */}
                {/* <motion.div
                    animate={{
                        boxShadow: isSellMode ? '0 0 0 3px rgba(34,197,94,0.08)' : '0 0 0 0px rgba(34,197,94,0)',
                    }}
                    transition={{ duration: 0.3 }}
                    className={`flex items-center justify-between border rounded-xl px-2.5 py-2 cursor-pointer transition-colors duration-300 ${isSellMode ? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-900/50' : 'bg-gray-50/80 dark:bg-zinc-800 border-gray-100 dark:border-zinc-700'}`}
                    onClick={() => {
                        setIsSellMode(!isSellMode);
                        if (!isSellMode === false) setPrice('0');
                    }}
                >
                    <div className="flex items-center gap-2">
                        <motion.div
                            animate={isSellMode ? { scale: [1, 1.2, 1] } : { scale: 1 }}
                            transition={{ duration: 0.5 }}
                            className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm shrink-0 transition-colors duration-300 ${isSellMode ? 'bg-green-100 dark:bg-green-500/20' : 'bg-gray-100 dark:bg-zinc-700'}`}
                        >
                            💰
                        </motion.div>
                        <div className="flex flex-col">
                            <span className={`text-[11px] font-bold transition-colors duration-300 ${isSellMode ? 'text-green-600 dark:text-green-400' : 'text-gray-700 dark:text-zinc-300'}`}>
                                Sell Link
                            </span>
                            <span className="text-[9px] text-gray-400 dark:text-zinc-500 font-medium">Earn money from this transfer</span>
                        </div>
                    </div>
                    <div className={`relative w-9 h-5 rounded-full transition-colors duration-300 shrink-0 ${isSellMode ? 'bg-gradient-to-r from-green-400 to-emerald-400 dark:from-green-500 dark:to-emerald-500 shadow-[0_0_8px_rgba(34,197,94,0.4)] dark:shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-gray-200 dark:bg-zinc-700'}`}>
                        <motion.div
                            animate={{ x: isSellMode ? 16 : 2 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                            className="absolute top-[2px] w-4 h-4 bg-white dark:bg-zinc-100 rounded-full shadow-md"
                        />
                    </div>
                </motion.div> */}

                {/* Price Input Section */}
                <AnimatePresence>
                    {isSellMode && (
                        <motion.div
                            initial={{ height: 0, opacity: 0, marginBottom: 0 }}
                            animate={{ height: 'auto', opacity: 1, marginBottom: 8 }}
                            exit={{ height: 0, opacity: 0, marginBottom: 0 }}
                            className="overflow-hidden px-1"
                        >
                            <div className="flex items-center justify-between mb-1.5">
                                <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest pl-1">Set Price</p>
                                <span className="text-[9px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-bold">MONETIZE</span>
                            </div>
                            <div className="relative group/input">
                                <div className="absolute inset-0 bg-gradient-to-b from-gray-50 to-gray-100 dark:from-zinc-900 dark:to-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl transition-all group-focus-within/input:ring-4 group-focus-within/input:ring-green-100 dark:group-focus-within/input:ring-green-900/40 group-focus-within/input:border-green-400 dark:group-focus-within/input:border-green-500 group-focus-within/input:bg-white dark:group-focus-within/input:bg-zinc-900 group-hover/input:border-gray-300 dark:group-hover/input:border-zinc-600" />
                                <div className="relative flex items-center z-10 w-full">
                                    <span className="pl-3 text-[12px] font-bold text-gray-500">$</span>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        autoFocus
                                        value={price}
                                        onChange={(e) => setPrice(e.target.value)}
                                        placeholder="0.00"
                                        className="w-full bg-transparent outline-none text-[12px] text-gray-800 dark:text-zinc-200 placeholder-gray-400 dark:placeholder-zinc-500 font-bold px-1.5 py-1.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                    />
                                </div>
                            </div>
                            <p className="text-[9px] text-zinc-400 mt-2 pl-1 italic">Recipient must pay this amount before they can access the files.</p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </motion.div>
    );
};

export default LinkTransferForm;
