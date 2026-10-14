/* eslint-disable */
import React from 'react';
import { motion } from 'framer-motion';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { SbcButton } from '../../../shared/components/sbc';

const TransferAction = ({
    isUploading,
    uploadProgress,
    isSuccess,
    onTransfer,
    isDisabled,
}) => {
    return (
        <div className="flex items-center gap-2 mt-auto pt-3 border-t border-gray-100 dark:border-zinc-800">
            <SbcButton
                size="sm"
                fullWidth
                className="relative flex-1 overflow-hidden"
                disabled={isUploading || isDisabled}
                loading={isUploading}
                success={isSuccess}
                onClick={onTransfer}
            >
                {isUploading && (
                    <motion.div
                        className="absolute inset-0 bg-[var(--sbc-primary-600)]/10 origin-left z-0 pointer-events-none"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: uploadProgress / 100 }}
                        transition={{ duration: 0.1 }}
                    />
                )}
                <span className="relative z-10 flex items-center gap-2">
                    {isUploading ? (
                        <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>{uploadProgress}%</span>
                        </>
                    ) : isSuccess ? (
                        <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Done!</span>
                        </>
                    ) : (
                        <span>Transfer</span>
                    )}
                </span>
            </SbcButton>
        </div>
    );
};

export default TransferAction;
