/* eslint-disable */
import { motion, AnimatePresence } from 'framer-motion';
import { User, Users } from 'lucide-react';

const OPTIONS = [
    { id: 'personal', label: 'Personal', Icon: User },
    { id: 'team', label: 'Teams', Icon: Users },
];

const PEEK = 26;
const TOP_RADIUS_PX = 8;

const topOnlyRadius = {
    borderTopLeftRadius: TOP_RADIUS_PX,
    borderTopRightRadius: TOP_RADIUS_PX,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
};

const scopeLabel = (option) => {
    const { label, Icon } = option;
    return (
        <span className="flex items-center gap-2 min-w-0">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/10 text-zinc-300">
                <Icon className="w-3 h-3" strokeWidth={2.25} />
            </span>
            <span className="text-[12px] font-extrabold tracking-tight text-zinc-300">{label}</span>
        </span>
    );
};

const WalletTransferStack = ({ storageScope, setStorageScope, enabled, children }) => {
    if (!enabled) {
        return children;
    }

    const backId = storageScope === 'personal' ? 'team' : 'personal';
    const back = OPTIONS.find((o) => o.id === backId);

    return (
        <div className="relative w-full" style={{ paddingTop: PEEK }}>
            <AnimatePresence mode="wait" initial={false}>
                <motion.button
                    key={`wallet-peek-${backId}`}
                    type="button"
                    aria-label={`Switch to ${back.label}`}
                    onClick={() => setStorageScope(backId)}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-x-0 top-0 z-0 flex items-end px-4 pb-2 border border-gray-100 dark:border-white/5 border-b-0 bg-white dark:bg-[#12141a]/95 shadow-sm cursor-pointer hover:brightness-[1.03] dark:hover:bg-[#181a22] transition-[filter,background-color] !rounded-none"
                    style={{ ...topOnlyRadius, height: PEEK + 14 }}
                >
                    {scopeLabel(back)}
                </motion.button>
            </AnimatePresence>

            <motion.div
                key={storageScope}
                className="relative z-10"
                initial={{ opacity: 0.92, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 340, damping: 28 }}
            >
                {children}
            </motion.div>
        </div>
    );
};

export default WalletTransferStack;
