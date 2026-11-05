import { useState, useEffect, memo, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import mammoth from 'mammoth';
import { Loader2 } from 'lucide-react';
import { fetchTransferFileBlob } from '../utils/fetchTransferFile';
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

export const MarkdownViewer = ({ url }) => {
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchContent = async () => {
            try {
                const response = await fetch(url);
                const text = await response.text();
                setContent(text);
            } catch (error) {
                console.error("Failed to load markdown:", error);
                setContent("Failed to load document preview.");
            } finally {
                setLoading(false);
            }
        };
        fetchContent();
    }, [url]);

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

export const ExcelViewer = ({ url }) => {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const allRowsRef = useRef([]);
    const [hasMore, setHasMore] = useState(false);

    useEffect(() => {
        let isMounted = true;

        const fetchContent = async () => {
            try {
                const response = await fetch(url);
                const arrayBuffer = await response.arrayBuffer();
                if (!isMounted) return;

                const XLSX = await import('xlsx');
                const workbook = XLSX.read(arrayBuffer, { type: 'array' });
                if (!isMounted) return;

                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];
                const allRows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

                if (!isMounted) return;

                allRowsRef.current = allRows;
                const initialLimit = 100;
                setRows(allRows.slice(0, initialLimit));
                setHasMore(allRows.length > initialLimit);
                setLoading(false);
            } catch (error) {
                console.error("Failed to load excel:", error);
                if (isMounted) {
                    setRows([["Failed to load spreadsheet preview."]]);
                    setLoading(false);
                }
            }
        };

        setLoading(true);
        fetchContent();

        return () => {
            isMounted = false;
        };
    }, [url]);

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

export const DocxViewer = ({ url }) => {
    const [html, setHtml] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchContent = async () => {
            try {
                const response = await fetch(url);
                const arrayBuffer = await response.arrayBuffer();
                const result = await mammoth.convertToHtml({ arrayBuffer });
                setHtml(result.value);
            } catch (error) {
                console.error("Failed to load docx:", error);
                setHtml("<p>Failed to load document preview. Ensure it's a valid .docx file.</p>");
            } finally {
                setLoading(false);
            }
        };
        fetchContent();
    }, [url]);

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

export const PdfViewer = ({ url, isDocumentFullscreen }) => {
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
    }, [url]);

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
