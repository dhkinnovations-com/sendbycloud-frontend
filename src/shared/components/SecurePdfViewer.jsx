/* eslint-disable */
import React, { useState, useEffect, useRef } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { Loader2, ZoomIn, ZoomOut, Maximize, Maximize2, Minimize2 } from 'lucide-react';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';
import { fetchTransferFileBlob } from '../utils/fetchTransferFile';

// Set up the worker for pdf.js
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

export const SecurePdfViewer = ({ url, isFullscreen, onFullscreen, onTransferAccessLost }) => {
    const [numPages, setNumPages] = useState(null);
    const [scale, setScale] = useState(1.0);
    const [loading, setLoading] = useState(true);
    const [pdfUrl, setPdfUrl] = useState(url);
    const [nativePageWidth, setNativePageWidth] = useState(null);
    const containerRef = useRef(null);
    const innerContainerRef = useRef(null);

    const latestPinchScale = useRef(1.0);
    const initialDistance = useRef(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const handleTouchStart = (e) => {
            if (e.touches.length === 2) {
                const touch1 = e.touches[0];
                const touch2 = e.touches[1];
                initialDistance.current = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
            }
        };

        const handleTouchMove = (e) => {
            if (e.touches.length === 2 && initialDistance.current !== null) {
                if (e.cancelable) e.preventDefault();
                const touch1 = e.touches[0];
                const touch2 = e.touches[1];
                const currentDist = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
                const delta = currentDist / initialDistance.current;
                latestPinchScale.current = delta;
                
                if (innerContainerRef.current) {
                    innerContainerRef.current.style.transform = `scale(${delta})`;
                    innerContainerRef.current.style.transition = 'none';
                }
            }
        };

        const handleTouchEnd = (e) => {
            if (e.touches.length < 2 && initialDistance.current !== null) {
                setScale(prev => {
                    let newScale = prev * latestPinchScale.current;
                    newScale = Math.round(newScale * 20) / 20;
                    return Math.max(0.1, Math.min(newScale, 3.0));
                });
                if (innerContainerRef.current) {
                    innerContainerRef.current.style.transform = `scale(1)`;
                    innerContainerRef.current.style.transition = 'none';
                } 
                latestPinchScale.current = 1.0;
                initialDistance.current = null;
            }
        };

        container.addEventListener('touchstart', handleTouchStart, { passive: false });
        container.addEventListener('touchmove', handleTouchMove, { passive: false });
        container.addEventListener('touchend', handleTouchEnd, { passive: false });
        container.addEventListener('touchcancel', handleTouchEnd, { passive: false });

        return () => {
            container.removeEventListener('touchstart', handleTouchStart);
            container.removeEventListener('touchmove', handleTouchMove);
            container.removeEventListener('touchend', handleTouchEnd);
            container.removeEventListener('touchcancel', handleTouchEnd);
        };
    }, []);

    // Remove ResizeObserver since we now use true scale

    // Same URL resolution logic as regular PdfViewer for stream URLs
    useEffect(() => {
        let isMounted = true;
        
        let objectUrl = null;
        const resolveUrl = async () => {
            if (!url) return;
            if (url.startsWith('blob:')) {
                setPdfUrl(url);
                setLoading(false);
                return;
            }

            try {
                const blob = await fetchTransferFileBlob(url);
                if (!isMounted) return;
                if (blob) {
                    objectUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
                    setPdfUrl(objectUrl);
                } else {
                    setPdfUrl(null);
                }
            } catch (err) {
                const kind = err?.kind;
                if (kind && onTransferAccessLost) onTransferAccessLost();
                if (isMounted) setPdfUrl(null);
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

    const onDocumentLoadSuccess = ({ numPages }) => {
        setNumPages(numPages);
    };

    const handleZoomIn = () => setScale(prev => Math.min(prev + 0.1, 3.0));
    const handleZoomOut = () => setScale(prev => Math.max(prev - 0.1, 0.1));
    const handleFitToWidth = (overrideNativeWidth = nativePageWidth) => {
        if (overrideNativeWidth && containerRef.current) {
            const containerWidth = containerRef.current.clientWidth;
            const targetWidth = isFullscreen ? containerWidth : (containerWidth > 32 ? containerWidth - 32 : containerWidth);
            const newScale = targetWidth / overrideNativeWidth;
                // Round down to avoid overflow, minimum 0.1
            setScale(Math.max(0.1, Math.min(3.0, newScale)));
        } else {
            setScale(1.0);
        }
    };

    useEffect(() => {
        if (nativePageWidth) {
            handleFitToWidth();
        }
    }, [isFullscreen]);

    const onPageLoadSuccess = (page) => {
        if (page.pageNumber === 1 && !nativePageWidth) {
            setNativePageWidth(page.originalWidth);
            handleFitToWidth(page.originalWidth);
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

            onContextMenu={(e) => e.preventDefault()}
        >
            {/* PDF Viewer Area */}
            <div 
                ref={containerRef} 
                className="flex-1 w-full overflow-auto select-none touch-pan-x touch-pan-y" 
            >
                <div 
                    ref={innerContainerRef}
                    style={{ 
                        transformOrigin: 'center top', 
                        transition: 'transform 0.2s ease-out'
                    }}
                    className="w-fit min-w-full flex flex-col items-center gap-8 mx-auto"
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
                    {Array.from(new Array(numPages), (el, index) => (
                        <Page 
                            key={`page_${index + 1}`}
                            pageNumber={index + 1} 
                            scale={scale} 
                            onLoadSuccess={index === 0 ? onPageLoadSuccess : undefined}
                            renderTextLayer={false}
                            renderAnnotationLayer={false}
                            className="shadow-2xl select-none pointer-events-none mb-4 bg-white"
                        />
                    ))}
                    </Document>
                </div>
            </div>

            {/* Custom Toolbar */}
            <div className="w-full flex items-center justify-between p-3 bg-[#1e1f22] border-t border-white/5 z-10 shrink-0">
                <div className="flex items-center gap-4">
                    <span className="text-white text-sm font-medium">
                        {numPages ? `${numPages} Pages` : '--'}
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <button 
                        onClick={() => handleFitToWidth()} 
                        className="p-1.5 rounded-lg text-white hover:bg-white/10 transition-colors mr-2"
                        title="Fit to Width"
                    >
                        <Maximize className="w-5 h-5" />
                    </button>
                    <button 
                        onClick={handleZoomOut} 
                        disabled={scale <= 0.1}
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
                    {onFullscreen && (
                        <button
                            onClick={onFullscreen}
                            className="p-1.5 rounded-lg text-white hover:bg-white/10 transition-colors ml-2"
                            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                        >
                            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
