import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FileText, CheckCircle2, AlertCircle, Download } from 'lucide-react';

const SAMPLE_CSV = `Name,Email,Group
Jane Doe,jane@example.com,Client
John Smith,john@example.com,Client`;

const downloadSampleCSV = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'sendbycloud-contacts-sample.csv';
    anchor.click();
    URL.revokeObjectURL(url);
};

export const parseContactsCSV = (text) => {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (!lines.length) return [];
    
    // Check if first line is a header
    const firstLine = lines[0].toLowerCase();
    const hasHeader = firstLine.includes('email') || firstLine.includes('name');
    const dataLines = hasHeader ? lines.slice(1) : lines;
    
    const results = [];
    dataLines.forEach((line, idx) => {
        // split by comma or semicolon
        const parts = line.split(/[,;\t]/).map(p => p.trim().replace(/^["']|["']$/g, ''));
        if (!parts.length) return;
        
        let name = '';
        let email = '';
        let group = 'Client';

        // Check which part looks like an email
        const emailIndex = parts.findIndex(p => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p));
        if (emailIndex !== -1) {
            email = parts[emailIndex];
            const nameCandidates = parts.filter((_, i) => i !== emailIndex && Boolean(_));
            name = nameCandidates[0] || email.split('@')[0];
            if (nameCandidates[1]) group = nameCandidates[1];
        } else if (parts[0]) {
            // fallback: first part
            email = parts[0];
            name = parts[1] || email.split('@')[0];
        }

        if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            results.push({
                id: `csv-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 4)}`,
                name: name || email.split('@')[0],
                email,
                group: group || 'Client',
                lastActivity: 'Imported',
            });
        }
    });
    return results;
};

const ImportContactsModal = ({ isOpen, onClose, onImport, target = 'contacts' }) => {
    const [step, setStep] = useState(1); // 1: Upload CSV, 2: Review, 3: Done
    const [parsedData, setParsedData] = useState([]);
    const [errorMsg, setErrorMsg] = useState('');
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);

    const resetState = () => {
        setStep(1);
        setParsedData([]);
        setErrorMsg('');
        setIsDragging(false);
    };

    const onDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const onDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const onDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        const file = e.dataTransfer?.files?.[0];
        if (file) handleFileProcess(file);
    };

    const handleClose = () => {
        resetState();
        onClose();
    };

    const handleFileProcess = (file) => {
        setErrorMsg('');
        if (!file) return;
        if (!file.name.endsWith('.csv') && file.type !== 'text/csv' && file.type !== 'application/vnd.ms-excel') {
            setErrorMsg('Please select a valid .csv file.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const text = e.target.result;
                const contacts = parseContactsCSV(text);
                if (contacts.length === 0) {
                    setErrorMsg('No valid email contacts were found in this CSV. Ensure format: Name, Email, Group.');
                    return;
                }
                setParsedData(contacts);
                setStep(2); // review step
            } catch (err) {
                setErrorMsg('Error parsing CSV file. Please verify format.');
            }
        };
        reader.readAsText(file);
    };

    const handleConfirmImport = () => {
        if (!parsedData.length) return;
        onImport(parsedData);
        setStep(3);
        setTimeout(() => {
            handleClose();
        }, 1200);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={handleClose}
                        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
                    />

                    {/* Modal Window */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 12 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="relative w-full max-w-[540px] bg-[#101217] text-white border border-white/10 rounded-[28px] p-6 sm:p-8 shadow-2xl z-10"
                    >
                        {/* Header */}
                        <div className="flex items-start justify-between gap-4 mb-2">
                            <div>
                                <span className="text-[12px] font-semibold text-gray-400">
                                    Step {step} of 3
                                </span>
                                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                                    {target === 'referrals' ? 'Import contacts for referrals' : 'Import contacts'}
                                </h3>
                            </div>
                            <button
                                onClick={handleClose}
                                className="p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <p className="text-sm text-gray-400 leading-relaxed mb-6">
                            Add people from a CSV file. Nothing will be sent until you review and confirm.
                        </p>

                        {errorMsg && (
                            <div className="mb-5 flex items-center gap-2 p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-medium">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                <span>{errorMsg}</span>
                            </div>
                        )}

                        {/* Step 1: Choose source */}
                        {step === 1 && (
                            <div>
                                <input
                                    id="sbc-import-contacts-csv"
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".csv,text/csv"
                                    className="sr-only"
                                    onChange={(e) => {
                                        if (e.target.files?.[0]) handleFileProcess(e.target.files[0]);
                                        e.target.value = '';
                                    }}
                                />

                                <div
                                    onDragOver={onDragOver}
                                    onDragLeave={onDragLeave}
                                    onDrop={onDrop}
                                    className={`w-full rounded-xl border border-dashed px-6 py-10 sm:py-12 transition-colors ${
                                        isDragging
                                            ? 'border-blue-500/60 bg-blue-500/[0.06]'
                                            : 'border-gray-600/70 bg-[#12151c]'
                                    }`}
                                >
                                    <div className="flex flex-col items-center text-center max-w-sm mx-auto">
                                        <FileText
                                            className={`w-9 h-9 mb-4 stroke-[1.25] ${
                                                isDragging ? 'text-blue-400' : 'text-gray-500'
                                            }`}
                                            aria-hidden
                                        />
                                        <p className="text-base font-semibold text-white tracking-tight">
                                            Drag and drop your CSV file here
                                        </p>
                                        <p className="mt-3 mb-5 text-sm text-gray-500">or</p>
                                        <label
                                            htmlFor="sbc-import-contacts-csv"
                                            className="inline-flex w-full max-w-[320px] cursor-pointer items-center justify-center rounded-full bg-[#2563eb] px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition-colors hover:bg-[#1d4ed8]"
                                        >
                                            Choose CSV file
                                        </label>
                                        <button
                                            type="button"
                                            onClick={downloadSampleCSV}
                                            className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-[#3b82f6] hover:text-[#60a5fa] underline underline-offset-[3px]"
                                        >
                                            <Download className="w-4 h-4 shrink-0" aria-hidden />
                                            Download sample CSV
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Step 2: Review parsed contacts */}
                        {step === 2 && (
                            <div>
                                <div className="mb-4 flex items-center justify-between">
                                    <span className="text-xs font-semibold text-gray-300">
                                        Ready to import <strong className="text-blue-400">{parsedData.length}</strong> contacts
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setStep(1)}
                                        className="text-xs text-gray-400 hover:text-white underline cursor-pointer"
                                    >
                                        Choose different file
                                    </button>
                                </div>

                                <div className="max-h-[220px] overflow-y-auto no-scrollbar space-y-2 mb-6 border border-white/5 rounded-2xl p-2 bg-[#14161d]">
                                    {parsedData.map((c, i) => (
                                        <div key={c.id || i} className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.03] text-xs">
                                            <div className="min-w-0 pr-3">
                                                <p className="font-bold text-white truncate">{c.name}</p>
                                                <p className="text-gray-400 text-[11px] truncate">{c.email}</p>
                                            </div>
                                            <span className="px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-400 text-[10px] font-bold shrink-0">
                                                {c.group}
                                            </span>
                                        </div>
                                    ))}
                                </div>

                                <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/5">
                                    <button
                                        type="button"
                                        onClick={handleClose}
                                        className="text-xs font-semibold text-gray-400 hover:text-white cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleConfirmImport}
                                        className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-colors cursor-pointer shadow-lg shadow-blue-600/30"
                                    >
                                        Import {parsedData.length} Contacts
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Step 3: Success confirmation */}
                        {step === 3 && (
                            <div className="py-8 flex flex-col items-center justify-center text-center">
                                <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4">
                                    <CheckCircle2 className="w-9 h-9" />
                                </div>
                                <h4 className="text-lg font-bold text-white mb-1">Contacts successfully imported!</h4>
                                <p className="text-xs text-gray-400">Added to your list.</p>
                            </div>
                        )}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default ImportContactsModal;
