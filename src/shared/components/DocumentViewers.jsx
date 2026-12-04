import { useState, useEffect, memo, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import mammoth from 'mammoth';
import { Loader2 } from 'lucide-react';
import { fetchTransferFileBlob } from '../utils/fetchTransferFile';
import { parseSpreadsheetPreview } from '../utils/spreadsheetPreviewClient';
import { loadSpreadsheetPreviewArrayBuffer } from '../utils/spreadsheetPreviewFetch';
import {
    SPREADSHEET_PREVIEW_FAILED_MSG,
    SPREADSHEET_PREVIEW_OVERSIZED_MSG,
    SPREADSHEET_PREVIEW_PARSE_TIMEOUT_MSG,
    SPREADSHEET_PREVIEW_UI_CHUNK,
    SPREADSHEET_PREVIEW_WORKER_UNAVAILABLE_MSG,
} from '../utils/spreadsheetPreviewLimits';
import {
  fetchCredentialedTransferResponse,
  handleTransferAccessSideEffect,
  TransferAccessError,
} from '../utils/fetchCredentialedTransferMedia';
import { isTrustedTransferBackendRequestUrl } from '../utils/isTrustedStreamRequestUrl';
import {
    DOCX_PREVIEW_SAFE_ERROR_HTML,
    sanitizeDocxPreviewHtml,
    sanitizePreviewHtml,
} from '../utils/sanitizePreviewHtml';

const DOCX_IMAGE_MIME_ALLOW = new Set([
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/gif',
    'image/webp',
]);

const mammothConvertImage = mammoth.images.imgElement((image) => {
    const contentType = (image.contentType || '').toLowerCase();
    if (!DOCX_IMAGE_MIME_ALLOW.has(contentType)) {
        return { src: '' };
    }
    return image.readAsBase64String().then((imageBuffer) => ({
        src: `data:${contentType};base64,${imageBuffer}`,
    }));
});
export { SecurePdfViewer } from './SecurePdfViewer';

const ExcelRow = memo(({ row, rowIndex }) => {
    return (
        <tr className="hover:bg-zinc-100 dark:hover:bg-zinc-800/40 border-b border-zinc-200 dark:border-zinc-800">
            <td className="bg-zinc-100 dark:bg-zinc-800/80 text-center font-bold select-none text-zinc-500 border border-zinc-300 dark:border-zinc-700 px-2 py-1 w-10 shrink-0">
                {rowIndex + 1}
            </td>
            {row.map((cell, cIdx) => (
                <td key={cIdx} className="border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 whitespace-nowrap overflow-hidden max-w-[200px] text-ellipsis">
                    {cell !== null && cell !== undefined ? String(cell) : ''}
                </td>
            ))}
        </tr>
    );
});

async function loadTextFromTransferUrl(url, { signal, onTransferAccessLost } = {}) {
    if (!url) throw new Error('Missing url');
    if (isTrustedTransferBackendRequestUrl(url)) {
        const res = await fetchCredentialedTransferResponse(url, { signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
    }
    const res = await fetch(url, { credentials: 'omit', mode: 'cors', signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
}

async function loadArrayBufferFromTransferUrl(url, { signal, onTransferAccessLost } = {}) {
    if (!url) throw new Error('Missing url');
    try {
        const blob = await fetchTransferFileBlob(url);
        if (blob) return blob.arrayBuffer();
    } catch (err) {
        if (err instanceof TransferAccessError) {
            handleTransferAccessSideEffect(err.kind, onTransferAccessLost);
        }
        throw err;
    }
    if (isTrustedTransferBackendRequestUrl(url)) {
        const res = await fetchCredentialedTransferResponse(url, { signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
    }
    const res = await fetch(url, { credentials: 'omit', mode: 'cors', signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.arrayBuffer();
}

export const MarkdownViewer = ({ url, onTransferAccessLost }) => {
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const ac = new AbortController();
        const fetchContent = async () => {
            try {
                const text = await loadTextFromTransferUrl(url, {
                    signal: ac.signal,
                    onTransferAccessLost,
                });
                setContent(text);
            } catch (error) {
                if (error?.name === 'AbortError') return;
                console.error("Failed to load markdown:", error);
                setContent("Failed to load document preview.");
            } finally {
                setLoading(false);
            }
        };
        setLoading(true);
        fetchContent();
        return () => ac.abort();
    }, [url, onTransferAccessLost]);

    if (loading) {
        return (
            <div className="w-full h-full flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="w-full h-full bg-white dark:bg-[#1a1c23] rounded-xl overflow-y-auto p-8 text-black dark:text-white prose dark:prose-invert max-w-none">
            <ReactMarkdown>{content}</ReactMarkdown>
        </div>
    );
};

export const ExcelViewer = ({ url, fileName = '', onTransferAccessLost }) => {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [previewNotice, setPreviewNotice] = useState('');
    const allRowsRef = useRef([]);
    const [hasMore, setHasMore] = useState(false);
    const activeLoadIdRef = useRef(0);

    useEffect(() => {
        let isMounted = true;
        const loadId = ++activeLoadIdRef.current;

        const ac = new AbortController();
        const fetchContent = async () => {
            try {
                const arrayBuffer = await loadSpreadsheetPreviewArrayBuffer(url, {
                    signal: ac.signal,
                    onTransferAccessLost,
                });
                if (!isMounted || loadId !== activeLoadIdRef.current) return;

                const parsed = await parseSpreadsheetPreview(arrayBuffer, fileName, {
                    signal: ac.signal,
                    loadId,
                    activeLoadIdRef: activeLoadIdRef,
                });
                if (!isMounted || loadId !== activeLoadIdRef.current) return;

                allRowsRef.current = parsed.rows;
                const initialLimit = SPREADSHEET_PREVIEW_UI_CHUNK;
                setRows(parsed.rows.slice(0, initialLimit));
                setHasMore(parsed.rows.length > initialLimit);
                setPreviewNotice(
                    parsed.truncated
                        ? 'Preview limited to the first portion of this spreadsheet.'
                        : '',
                );
                setLoading(false);
            } catch (error) {
                if (error?.name === 'AbortError' || error?.message === 'SPREADSHEET_PREVIEW_ABORTED') {
                    return;
                }
                console.error('Failed to load excel:', error);
                if (!isMounted || loadId !== activeLoadIdRef.current) return;
                let message = SPREADSHEET_PREVIEW_FAILED_MSG;
                if (error?.message === 'SPREADSHEET_PREVIEW_OVERSIZED') {
                    message = SPREADSHEET_PREVIEW_OVERSIZED_MSG;
                } else if (error?.message === SPREADSHEET_PREVIEW_PARSE_TIMEOUT_MSG) {
                    message = SPREADSHEET_PREVIEW_PARSE_TIMEOUT_MSG;
                } else if (error?.message === SPREADSHEET_PREVIEW_WORKER_UNAVAILABLE_MSG) {
                    message = SPREADSHEET_PREVIEW_WORKER_UNAVAILABLE_MSG;
                }
                setPreviewNotice('');
                setRows([[message]]);
                setHasMore(false);
                setLoading(false);
            }
        };

        setLoading(true);
        setPreviewNotice('');
        setRows([]);
        setHasMore(false);
        allRowsRef.current = [];
        fetchContent();

        return () => {
            isMounted = false;
            ac.abort();
        };
    }, [url, fileName, onTransferAccessLost]);

    const handleScroll = (e) => {
        const { scrollTop, scrollHeight, clientHeight } = e.target;
        if (scrollHeight - scrollTop - clientHeight < 150) {
            loadMore();
        }
    };

    const loadMore = () => {
        if (!hasMore || allRowsRef.current.length === 0) return;

        const currentCount = rows.length;
        const nextLimit = Math.min(currentCount + 100, allRowsRef.current.length);

        if (nextLimit > currentCount) {
            const nextChunk = allRowsRef.current.slice(currentCount, nextLimit);
            setRows(prev => [...prev, ...nextChunk]);
            if (nextLimit >= allRowsRef.current.length) {
                setHasMore(false);
            }
        }
    };

    if (loading) {
        return (
            <div className="w-full h-full flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="w-full h-full bg-white dark:bg-[#1a1c23] rounded-xl overflow-hidden p-4 text-black dark:text-white flex flex-col gap-3">
            {previewNotice ? (
                <p className="text-xs text-amber-600 dark:text-amber-400 font-medium px-1">{previewNotice}</p>
            ) : null}
            <div className="flex-1 overflow-auto excel-preview" onScroll={handleScroll}>
                <table className="border-collapse w-full text-left text-xs font-mono">
                    <tbody>
                        {rows.map((row, rIdx) => (
                            <ExcelRow key={rIdx} row={row} rowIndex={rIdx} />
                        ))}
                    </tbody>
                </table>
                {hasMore && (
                    <div className="w-full flex items-center justify-center py-4 text-xs text-zinc-400 font-medium border-t border-zinc-200 dark:border-zinc-800">
                        <Loader2 className="w-4 h-4 text-green-500 animate-spin mr-2" />
                        Loading more rows...
                    </div>
                )}
            </div>
        </div>
    );
};

export const DocxViewer = ({ url, onTransferAccessLost }) => {
    const [html, setHtml] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const ac = new AbortController();
        const fetchContent = async () => {
            try {
                const arrayBuffer = await loadArrayBufferFromTransferUrl(url, {
                    signal: ac.signal,
                    onTransferAccessLost,
                });
                const result = await mammoth.convertToHtml(
                    { arrayBuffer },
                    { convertImage: mammothConvertImage },
                );
                const rawHtml = (result.value || '').trim();
                const safeHtml = sanitizeDocxPreviewHtml(rawHtml);
                if (rawHtml && !safeHtml.trim()) {
                    setHtml(DOCX_PREVIEW_SAFE_ERROR_HTML);
                } else {
                    setHtml(safeHtml);
                }
            } catch (error) {
                console.error("Failed to load docx:", error);
                setHtml(
                    sanitizePreviewHtml(
                        "<p>Failed to load document preview. Ensure it's a valid .docx file.</p>",
                    ),
                );
            } finally {
                setLoading(false);
            }
        };
        fetchContent();
        return () => ac.abort();
    }, [url, onTransferAccessLost]);

    if (loading) {
        return (
            <div className="w-full h-full flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
        );
    }

    return (
        <div className="w-full h-full bg-white dark:bg-[#1a1c23] rounded-xl overflow-y-auto p-8 text-black dark:text-white prose dark:prose-invert max-w-none">
            <div dangerouslySetInnerHTML={{ __html: html }} />
        </div>
    );
};

export const PdfViewer = ({ url, isDocumentFullscreen, onTransferAccessLost }) => {
    const [pdfUrl, setPdfUrl] = useState(url);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);

    useEffect(() => {
        let isMounted = true;
        let objectUrl = null;
        
        const resolveUrl = async () => {
            if (!url) {
                if (isMounted) {
                    setLoadError(true);
                    setLoading(false);
                }
                return;
            }
            if (url.startsWith('blob:')) {
                setPdfUrl(url);
                setLoadError(false);
                setLoading(false);
                return;
            }
            
            try {
                setLoadError(false);
                const blob = await fetchTransferFileBlob(url);
                if (isMounted && blob) {
                    const pdfBlob = new Blob([blob], { type: 'application/pdf' });
                    objectUrl = URL.createObjectURL(pdfBlob);
                    setPdfUrl(objectUrl);
                } else if (isMounted) {
                    setLoadError(true);
                }
            } catch (err) {
                handleTransferAccessSideEffect(err?.kind, onTransferAccessLost);
                console.warn('Failed to load PDF preview:', err);
                if (isMounted) setLoadError(true);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        setLoading(true);
        resolveUrl();

        return () => {
            isMounted = false;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [url, onTransferAccessLost]);

    if (loading) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-[#14161c]">
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            </div>
        );
    }

    if (loadError || !pdfUrl || !pdfUrl.startsWith('blob:')) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#14161c] px-6 text-center">
                <p className="text-sm font-semibold text-white/90">Could not load PDF preview</p>
                <p className="text-xs text-white/50 mt-2 max-w-[260px]">Try Download, or refresh and open preview again.</p>
            </div>
        );
    }

    return (
        <div className="relative w-full h-full overflow-hidden bg-[#14161c]">
            <iframe
                key={isDocumentFullscreen ? 'fullscreen' : 'normal'}
                src={`${pdfUrl}${isDocumentFullscreen ? '#pagemode=thumbs&view=FitH' : '#toolbar=0&view=FitH'}`}
                title="Document Preview"
                className="absolute inset-0 border-none bg-[#14161c]"
                style={{ 
                    width: isDocumentFullscreen ? 'calc(100% + 32px)' : 'calc(100% + 20px)', 
                    marginLeft: isDocumentFullscreen ? '-16px' : '0px',
                    height: '100%', 
                    colorScheme: 'dark' 
                }}
            />
        </div>
    );
};
