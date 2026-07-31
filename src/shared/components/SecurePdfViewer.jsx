import React, { useState, useEffect, useRef } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { Loader2, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

// Set up the worker for pdf.js
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

export const SecurePdfViewer = ({ url }) => {
    const [numPages, setNumPages] = useState(null);
    const [pageNumber, setPageNumber] = useState(1);
    const [scale, setScale] = useState(1.0);
    const [loading, setLoading] = useState(true);
    const [pdfUrl, setPdfUrl] = useState(url);
    const containerRef = useRef(null);
    const lastWheelTime = useRef(0);
    const [isNavigatingUp, setIsNavigatingUp] = useState(false);

    // Scroll to top when page changes (unless navigating up via scroll)
    useEffect(() => {
        if (containerRef.current && !isNavigatingUp) {
            containerRef.current.scrollTop = 0;
        }
    }, [pageNumber, isNavigatingUp]);

    // Same URL resolution logic as regular PdfViewer for stream URLs
    useEffect(() => {
        let isMounted = true;
        
        const resolveUrl = async () => {
            if (!url) return;
            if (url.startsWith('blob:')) {
                setPdfUrl(url);
                setLoading(false);
                return;
            }
            
            const controller = new AbortController();
            try {
                const response = await fetch(url, { 
                    method: 'GET',
                    signal: controller.signal
                });
                
                if (isMounted) {
                    if (response.url && response.url !== url) {
                        setPdfUrl(response.url);
                    } else {
                        setPdfUrl(url);
                    }
                }
            } catch (err) {
                if (err.name !== 'AbortError' && isMounted) {
                    setPdfUrl(url);
                }
            } finally {
                controller.abort();
                if (isMounted) setLoading(false);
            }
        };

        setLoading(true);
        resolveUrl();

        return () => { isMounted = false; };
    }, [url]);

    const onDocumentLoadSuccess = ({ numPages }) => {
        setNumPages(numPages);
        setPageNumber(1);
    };

    const handleZoomIn = () => setScale(prev => Math.min(prev + 0.25, 3.0));
    const handleZoomOut = () => setScale(prev => Math.max(prev - 0.25, 0.5));
    const handlePrevPage = (fromScroll = false) => {
        if (fromScroll === true) setIsNavigatingUp(true);
        else setIsNavigatingUp(false);
        setPageNumber(prev => Math.max(prev - 1, 1));
    };
    const handleNextPage = () => {
        setIsNavigatingUp(false);
        setPageNumber(prev => Math.min(prev + 1, numPages || 1));
    };

    const handleWheel = (e) => {
        const container = containerRef.current;
        if (!container) return;

        // Ensure vertical scrolling
        if (Math.abs(e.deltaY) < 5) return;

        const isAtBottom = Math.abs(container.scrollHeight - container.clientHeight - container.scrollTop) < 2;
        const isAtTop = container.scrollTop <= 1;
        const now = Date.now();

        if (e.deltaY > 0 && isAtBottom) {
            if (now - lastWheelTime.current > 700) {
                if (pageNumber < numPages) handleNextPage();
                lastWheelTime.current = now;
            }
        } else if (e.deltaY < 0 && isAtTop) {
            if (now - lastWheelTime.current > 700) {
                if (pageNumber > 1) handlePrevPage(true);
                lastWheelTime.current = now;
            }
        }
    };

    const handleRenderSuccess = () => {
        if (containerRef.current && isNavigatingUp) {
            containerRef.current.scrollTop = containerRef.current.scrollHeight;
        }
    };

    if (loading) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-[#14161c]">
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            </div>
        );
    }

    return (
        <div 
            className="relative w-full h-full flex flex-col items-center bg-[#2b2d31] overflow-hidden"
            // Prevent context menu to disable "Save Image As"
            onContextMenu={(e) => e.preventDefault()}
        >
            {/* Custom Toolbar */}
            <div className="w-full flex items-center justify-between p-3 bg-[#1e1f22] border-b border-white/5 z-10 shrink-0">
                <div className="flex items-center gap-4">
                    <button 
                        onClick={handlePrevPage} 
                        disabled={pageNumber <= 1}
                        className="p-1.5 rounded-lg text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <span className="text-white text-sm font-medium">
                        Page {pageNumber} of {numPages || '--'}
                    </span>
                    <button 
                        onClick={handleNextPage} 
                        disabled={pageNumber >= (numPages || 1)}
                        className="p-1.5 rounded-lg text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                        <ChevronRight className="w-5 h-5" />
                    </button>
                </div>

                <div className="flex items-center gap-2">
                    <button 
                        onClick={handleZoomOut} 
                        disabled={scale <= 0.5}
                        className="p-1.5 rounded-lg text-white hover:bg-white/10 disabled:opacity-30 transition-colors"
                        title="Zoom Out"
                    >
                        <ZoomOut className="w-5 h-5" />
                    </button>
                    <span className="text-white text-xs font-mono w-12 text-center">
                        {Math.round(scale * 100)}%
                    </span>
                    <button 
                        onClick={handleZoomIn} 
                        disabled={scale >= 3.0}
                        className="p-1.5 rounded-lg text-white hover:bg-white/10 disabled:opacity-30 transition-colors"
                        title="Zoom In"
                    >
                        <ZoomIn className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* PDF Viewer Area */}
            <div 
                ref={containerRef} 
                onWheel={handleWheel}
                className="flex-1 w-full overflow-auto flex justify-start pt-4 pb-4 select-none" 
                style={{ justifyContent: 'center' }}
            >
                <Document
                    file={pdfUrl}
                    onLoadSuccess={onDocumentLoadSuccess}
                    loading={
                        <div className="flex flex-col items-center justify-center py-20 gap-3">
                            <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                            <span className="text-sm text-gray-400 font-medium">Loading secure viewer...</span>
                        </div>
                    }
                    error={
                        <div className="text-red-400 text-sm py-10">
                            Failed to load PDF preview.
                        </div>
                    }
                >
                    <Page 
                        pageNumber={pageNumber} 
                        scale={scale} 
                        renderTextLayer={false}
                        renderAnnotationLayer={false}
                        onRenderSuccess={handleRenderSuccess}
                        className="shadow-2xl select-none pointer-events-none"
                    />
                </Document>
            </div>
        </div>
    );
};
