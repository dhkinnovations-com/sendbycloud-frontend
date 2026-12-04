/* eslint-disable */
import React, {
    useState,
    useEffect,
    useRef,
    useCallback,
    useMemo
} from 'react';
import { createPortal } from 'react-dom';
import {
    motion,
    AnimatePresence
} from 'framer-motion';
import {
    X,
    FileText,
    ImageIcon,
    Music,
    Video,
    File as LucideFile,
    DownloadCloud,
    Download,
    ChevronLeft,
    ChevronRight,
    Cloud,
    Folder,
    Maximize2,
    Minimize2,
    HardDrive,
    Loader2,
} from 'lucide-react';
import VideoPlayer from './VideoPlayer';
import AudioPlayer from './AudioPlayer';
import CredentialedPreviewImage from './CredentialedPreviewImage';
import { handleTransferAccessHttpResponse } from '../utils/transferAccessRequest';
import {
    MarkdownViewer,
    ExcelViewer,
    DocxViewer,
    PdfViewer,
    SecurePdfViewer
} from './DocumentViewers';
import {
    BASE_URL,
    home_url
} from '../../app/constant';
import { useSelector } from 'react-redux';
import { selectCurrentToken } from '../../store/authSlice';
import { isAwaitingVideoTranscode, isVideosUploadType } from '../utils/uploadType';
import { isPrerenderSsr } from '../utils/isPrerenderSsr';
import {
    resolveBrowserDownloadUrl,
    buildTransferStreamDownloadUrl,
    buildTransferStreamImageUrl,
    buildDownloadApiUrl,
} from '../utils/resolveBrowserDownloadUrl';

const isGoogleDriveLink = (file) => {
    if (!file) return false;
    const urlStr = file.url || file.streamUrl || file.hlsStreamUrl || '';
    const importedFrom = file.importedFrom || '';
    const sourceType = file.sourceType || '';
    const name = (file.name || file.fileName || '').toLowerCase();

    return (
        urlStr.includes('drive.google.com') ||
        urlStr.includes('docs.google.com') ||
        sourceType === 'gdrive'
    );
};

const pickSingleItemDownloadKey = (file) => {
    if (!file) return null;
    if (Array.isArray(file.qualities) && file.qualities.length > 0) {
        const original =
            file.qualities.find(q => q?.isOriginal) ||
            file.qualities.find(q => (q?.label || '').toLowerCase() === 'original');
        if (original?.key) return original.key;
    }
    return file.key || file.objectKey || null;
};

const resolvePreviewDownloadUrl = (
    targetFile,
    targetToDownload,
    fileKey,
    fileName,
    transferId,
) =>
    resolveBrowserDownloadUrl({
        url: targetFile?.url ?? targetToDownload?.url,
        streamUrl: targetFile?.streamUrl ?? targetToDownload?.streamUrl,
        objectKey:
            fileKey ||
            targetFile?.objectKey ||
            targetFile?.key ||
            targetToDownload?.objectKey ||
            targetToDownload?.key,
        fileName:
            fileName ||
            targetFile?.fileName ||
            targetToDownload?.name ||
            targetToDownload?.fileName,
        transferId,
    });

const getBaseName = (path) => {
    if (!path) return '';
    const parts = path.split('/');
    return parts[parts.length - 1];
};

const getVideoPlaybackCacheKey = (file, index, transferId) => {
    if (!file) return undefined;
    const storageKey = file.key || file.objectKey;
    if (transferId && storageKey) {
        return `preview:${transferId}:${storageKey}`;
    }
    const name = file.name || file.fileName;
    if (name) return `preview:${index}:${name}`;
    return `preview:${index}`;
};

const TruncatedFileName = ({ fullName, className, title }) => {
    const baseName = getBaseName(fullName);
    if (!baseName) return null;

    const lastDot = baseName.lastIndexOf('.');
    if (lastDot === -1 || lastDot === 0) {
        return <div className={`truncate ${className}`} title={title}>{baseName}</div>;
    }

    const namePart = baseName.substring(0, lastDot);
    const extPart = baseName.substring(lastDot);

    return (
        <div className={`flex items-center ${className}`} title={title}>
            <span className="truncate">{namePart}</span>
            <span className="shrink-0">{extPart}</span>
        </div>
    );
};

const FilePath = ({ path, isFolder, isDrive, suffix, className = "flex items-center gap-1.5 truncate", innerClass = "truncate" }) => {
    if (!path) return <span className={className}>Unknown Item{suffix}</span>;
    const parts = path.split('/');
    if (parts.length === 1) {
        return (
            <span className={className}>
                {isDrive ? <HardDrive className="h-3.5 w-3.5 text-emerald-400 shrink-0" /> : isFolder && <Folder className="h-3.5 w-3.5 text-blue-400 shrink-0" />}
                <span className={innerClass}>{parts[0]}</span>
                {suffix && <span className="shrink-0">{suffix}</span>}
            </span>
        );
    }

    return (
        <span className={className}>
            {parts.map((part, index) => (
                <React.Fragment key={index}>
                    {index < parts.length - 1 ? (
                        <span className="flex items-center gap-1 shrink-0">
                            {index === 0 && isDrive ? (
                                <HardDrive className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                            ) : (
                                <Folder className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                            )}
                            <span className={`max-w-[120px] ${innerClass}`}>{part}</span>
                            <span className="text-zinc-500">/</span>
                        </span>
                    ) : (
                        <span className={innerClass}>{part}</span>
                    )}
                </React.Fragment>
            ))}
            {suffix && <span className="shrink-0">{suffix}</span>}
        </span>
    );
};

const FileIcon = ({ name, className = '' }) => {
    const extension = (name || '').split('.').pop().toLowerCase();

    if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'heic', 'heif', 'ico'].includes(extension)) {
        return <ImageIcon className={`w-6 h-6 sm:w-7 sm:h-7 text-pink-500 ${className}`} />;
    }
    if (['mp4', 'mov', 'avi', 'webm'].includes(extension)) {
        return <Video className={`w-6 h-6 sm:w-7 sm:h-7 text-purple-500 ${className}`} />;
    }
    if (['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'opus'].includes(extension)) {
        return <Music className={`w-6 h-6 sm:w-7 sm:h-7 text-emerald-500 ${className}`} />;
    }
    if (['pdf', 'doc', 'docx', 'txt', 'ppt', 'pptx'].includes(extension)) {
        return <FileText className={`w-6 h-6 sm:w-7 sm:h-7 text-blue-500 ${className}`} />;
    }
    return <LucideFile className={`w-6 h-6 sm:w-7 sm:h-7 text-gray-500 ${className}`} />;
};


export const PreviewModal = ({
    isOpen,
    onClose,
    files,
    transferId,
    totalSizeOverride,
    onDownload,
    isDownloadAble,
    transferAccessActive = true,
    isTransferOwner = false,
    onTransferAccessLost,
    onVerifyTransferPassword,
    isDriveTransfer,
    onRemoveFile,
    status,
    uploadType = '',
}) => {
    const needsCredentialedPreview =
        !isTransferOwner && Boolean(onVerifyTransferPassword) && transferAccessActive;

    const [activeFileIndex, setActiveFileIndex] = useState(0);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [isPreparing, setIsPreparing] = useState(false);
    const [isDocumentFullscreen, setIsDocumentFullscreen] = useState(false);
    const [videoAspect, setVideoAspect] = useState(16 / 9);
    const [brokenPreviews, setBrokenPreviews] = useState({});
    const posterMapRef = useRef(new Map());
    const documentContainerRef = useRef(null);

    const [isCompactUi, setIsCompactUi] = useState(false);
    const [isLandscape, setIsLandscape] = useState(false);
    const reduxToken = useSelector(selectCurrentToken);
    const authToken = reduxToken || (typeof window !== 'undefined' ? window.localStorage.getItem('token') : null);

    const [mediaContainer] = useState(() => {
        if (typeof document !== 'undefined') {
            const div = document.createElement('div');
            div.className = "w-full h-full";
            return div;
        }
        return null;
    });
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const mqCompact = window.matchMedia('(max-width: 767px), (max-height: 520px)');
        const mqLandscape = window.matchMedia('(orientation: landscape)');

        const onChange = () => {
            setIsCompactUi(mqCompact.matches);
            setIsLandscape(mqCompact.matches && mqLandscape.matches && window.innerWidth > window.innerHeight);
        };
        onChange();
        mqCompact.addEventListener('change', onChange);
        mqLandscape.addEventListener('change', onChange);
        window.addEventListener('resize', onChange);
        return () => {
            mqCompact.removeEventListener('change', onChange);
            mqLandscape.removeEventListener('change', onChange);
            window.removeEventListener('resize', onChange);
        };
    }, []); useEffect(() => {
        if (isOpen) {
            setActiveFileIndex(0);
            document.body.classList.add('video-overlay-open');
        } else {
            document.body.classList.remove('video-overlay-open');
        }

        return () => {
            document.body.classList.remove('video-overlay-open');
        };
    }, [isOpen]);

    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsDocumentFullscreen(
                !!(document.fullscreenElement || document.webkitFullscreenElement)
            );
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
        };
    }, []);

    const handleDocumentFullscreen = () => {
        if (!isDocumentFullscreen) {
            const container = documentContainerRef.current;
            if (container) {
                if (container.requestFullscreen) {
                    container.requestFullscreen().catch(() => { });
                } else if (container.webkitRequestFullscreen) {
                    container.webkitRequestFullscreen();
                }
            }
            setIsDocumentFullscreen(true);
        } else {
            if (document.fullscreenElement || document.webkitFullscreenElement) {
                if (document.exitFullscreen) {
                    document.exitFullscreen().catch(() => { });
                } else if (document.webkitExitFullscreen) {
                    document.webkitExitFullscreen();
                }
            }
            setIsDocumentFullscreen(false);
        }
    };

    const recordPoster = useCallback((file, dataUrl) => {
        posterMapRef.current.set(file, dataUrl);
    }, []);

    const formatBytes = (bytes) => {
        const val = Number(bytes);
        if (isNaN(val) || val <= 0) return '0 B';
        if (val < 1024) return val + ' B';
        if (val < 1024 * 1024) return (val / 1024).toFixed(1) + ' KB';
        if (val < 1024 * 1024 * 1024) return (val / (1024 * 1024)).toFixed(1) + ' MB';
        return (val / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    };

    const handleDownloadClick = async (fileKey) => {
        if (!onDownload) return;

        onDownload(fileKey, true);

        setIsPreparing(true);
        setTimeout(() => setIsPreparing(false), 1000);
    };

    const flattenFiles = React.useCallback((fileList, parentPath = '', rootIndex = null) => {
        if (!Array.isArray(fileList)) return [];
        return fileList.reduce((acc, file, idx) => {
            const currentRootIndex = rootIndex !== null ? rootIndex : idx;
            if (file._isFolder) {
                const currentPath = parentPath ? `${parentPath}/${file.name}` : file.name;
                if (file.files && file.files.length > 0) {
                    return [...acc, ...flattenFiles(file.files, currentPath, currentRootIndex)];
                } else {
                    return [...acc, { ...file, name: currentPath, fileName: currentPath, originalIndex: currentRootIndex, originalSubIndex: null }];
                }
            }
            const relPath = file.webkitRelativePath || file.pathOverride || (file.name && file.name.includes('/') ? file.name : '') || (file.fileName && file.fileName.includes('/') ? file.fileName : '');
            const fullPathName = relPath || (parentPath ? `${parentPath}/${file.name || file.fileName}` : (file.name || file.fileName));
            const currentSubIndex = rootIndex !== null ? idx : null;
            if (typeof globalThis.File !== 'undefined' && file instanceof globalThis.File) {
                return [...acc, {
                    originalFile: file,
                    name: fullPathName,
                    fileName: fullPathName,
                    size: file.size,
                    type: file.type,
                    url: file.url,
                    key: file.key,
                    objectKey: file.objectKey,
                    originalIndex: currentRootIndex,
                    originalSubIndex: currentSubIndex
                }];
            }
            return [...acc, { ...file, name: fullPathName, fileName: fullPathName, originalIndex: currentRootIndex, originalSubIndex: currentSubIndex }];
        }, []);
    }, []);

    const displayFiles = useMemo(() => flattenFiles(files || []), [files, flattenFiles]);
    const totalDisplayFiles = displayFiles.length;
    const isVideosTransfer = isVideosUploadType(uploadType);
    const activeFileAwaitingTranscode = (file) =>
        isAwaitingVideoTranscode(file, uploadType) && (file?.transcodeProgress ?? 0) > 0;

    useEffect(() => {
        if (!isOpen || displayFiles.length === 0) return;

        const handleKeyDown = (e) => {
            const activeFile = displayFiles[activeFileIndex] || null;
            const fileIsImage = activeFile && (
                (activeFile.type || '').toLowerCase().startsWith('image/') ||
                ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'heic', 'heif', 'ico'].includes((activeFile.name || activeFile.fileName || '').split('.').pop().toLowerCase())
            );

            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                if (isDocumentFullscreen && fileIsImage) {
                    e.preventDefault();
                    if (e.key === 'ArrowRight') {
                        if (activeFileIndex < displayFiles.length - 1) {
                            setActiveFileIndex(activeFileIndex + 1);
                        } else {
                            if (document.exitFullscreen) {
                                document.exitFullscreen();
                            } else if (document.webkitExitFullscreen) {
                                document.webkitExitFullscreen();
                            }
                        }
                    } else if (e.key === 'ArrowLeft') {
                        if (activeFileIndex > 0) {
                            setActiveFileIndex(activeFileIndex - 1);
                        }
                    }
                }
                return;
            }

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveFileIndex((prev) => (prev + 1) % displayFiles.length);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveFileIndex((prev) => (prev - 1 + displayFiles.length) % displayFiles.length);
            } else if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, displayFiles, onClose, activeFileIndex, isDocumentFullscreen]);

    // Pause any playing media when the modal closes
    useEffect(() => {
        if (!isOpen) {
            const videos = document.querySelectorAll('video');
            const audios = document.querySelectorAll('audio');
            videos.forEach(v => {
                if (!v.paused) v.pause();
            });
            audios.forEach(a => {
                if (!a.paused) a.pause();
            });
        }
    }, [isOpen]);

    // Calculate total size
    const totalCalculatedSize = displayFiles.reduce((acc, f) => acc + (Number(f.size) || 0), 0);
    const finalSize = totalSizeOverride || totalCalculatedSize;

    const [localPreviewUrls, setLocalPreviewUrls] = useState(() => new Map());

    useEffect(() => {
        let isMounted = true;
        const syncUrls = new Map();

        displayFiles.forEach((file) => {
            if (typeof window === 'undefined') return;

            const actualFile = file.originalFile || file;
            if (typeof globalThis.File === 'undefined' || !(actualFile instanceof globalThis.File)) return;

            let mimeType = (actualFile.type || '').toLowerCase();
            const extension = (actualFile.name || file.fileName || '').split('.').pop().toLowerCase();

            if (!mimeType) {
                if (['jpg', 'jpeg'].includes(extension)) mimeType = 'image/jpeg';
                else if (extension === 'png') mimeType = 'image/png';
                else if (extension === 'gif') mimeType = 'image/gif';
                else if (extension === 'webp') mimeType = 'image/webp';
                else if (extension === 'svg') mimeType = 'image/svg+xml';
                else if (extension === 'mp4') mimeType = 'video/mp4';
                else if (['mov', 'quicktime'].includes(extension)) mimeType = 'video/quicktime';
                else if (extension === 'webm') mimeType = 'video/webm';
                else if (extension === 'pdf') mimeType = 'application/pdf';
            }

            if (
                !mimeType.startsWith('image/') &&
                !['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'heic', 'heif', 'ico'].includes(extension) &&
                !mimeType.startsWith('video/') &&
                !mimeType.startsWith('audio/') &&
                !['mp4', 'mov', 'webm', 'mp3', 'wav', 'ogg'].includes(extension) &&
                mimeType !== 'application/pdf' &&
                extension !== 'pdf' &&
                !['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'opus'].includes(extension) &&
                !['xls', 'xlsx', 'csv'].includes(extension) &&
                !['doc', 'docx'].includes(extension) &&
                !['ppt', 'pptx'].includes(extension) &&
                !['md', 'markdown', 'txt'].includes(extension)
            ) return;

            // We no longer batch convert local HEIC files here to prevent CPU freezing.
            // They will be converted on-demand in the active file effect.
            if (!['heic', 'heif'].includes(extension)) {
                let blobObj = actualFile;
                // If actualFile has no type or wrong type, wrap it in a new Blob to force the correct mimeType.
                // This prevents browsers from downloading the blob URL instead of previewing it in the iframe.
                if (mimeType && actualFile.type !== mimeType) {
                    blobObj = new Blob([actualFile], { type: mimeType });
                }
                syncUrls.set(file, URL.createObjectURL(blobObj));
            }
        });

        setLocalPreviewUrls((prev) => {
            prev.forEach((u) => URL.revokeObjectURL(u));
            return syncUrls;
        });

        return () => {
            isMounted = false;
            syncUrls.forEach((u) => URL.revokeObjectURL(u));
        };
    }, [displayFiles]);

    const [processedHeicUrls, setProcessedHeicUrls] = useState(() => new Map());

    React.useEffect(() => {
        return () => {
            // Only revoke on component unmount
            processedHeicUrls.forEach((objectUrl) => URL.revokeObjectURL(objectUrl));
        };
    }, []); // Empty dependency array so it only runs on unmount

    useEffect(() => {
        let isMounted = true;
        const activeFile = displayFiles[activeFileIndex];
        if (!activeFile) return;

        const ext = (activeFile.name || activeFile.fileName || '').split('.').pop().toLowerCase();
        if (!['heic', 'heif'].includes(ext)) return;

        if (processedHeicUrls.has(activeFile)) return;

        const isLocal = activeFile.originalFile instanceof (typeof window !== 'undefined' ? globalThis.File : Function);

        const processBlob = (blob) => {
            if (!isMounted) return;
            import('heic2any').then(({ default: heic2any }) => {
                return heic2any({ blob, toType: 'image/jpeg', quality: 0.5 });
            }).then(convertedBlob => {
                if (!isMounted) return;
                const resultBlob = Array.isArray(convertedBlob) ? convertedBlob[0] : convertedBlob;
                const url = URL.createObjectURL(resultBlob);
                setProcessedHeicUrls(prev => {
                    const next = new Map(prev);
                    next.set(activeFile, url);
                    return next;
                });
            }).catch(console.error);
        };

        if (isLocal) {
            processBlob(activeFile.originalFile || activeFile);
        } else {
            const fileKey = activeFile.key || activeFile.objectKey;
            if (!fileKey || !transferId) return;

            const downloadUrl = buildTransferStreamDownloadUrl({
                transferId,
                objectKey: fileKey,
            });
            fetch(downloadUrl, { credentials: 'include' })
                .then(async (res) => {
                    await handleTransferAccessHttpResponse(res, onTransferAccessLost);
                    if (!res.ok) throw new Error(`HEIC fetch failed (${res.status})`);
                    return res.blob();
                })
                .then(processBlob)
                .catch(console.error);
        }

        return () => {
            isMounted = false;
        };
    }, [
        activeFileIndex,
        displayFiles,
        transferId,
        transferAccessActive,
        isTransferOwner,
        onTransferAccessLost,
        processedHeicUrls,
    ]);

    const handleClose = () => {
        onClose();
    };

    const isImage = (file) => {
        const name = file?.name || file?.fileName || file || '';
        const extension = (name || '').split('.').pop().toLowerCase();
        const mimeType = (file?.type || '').toLowerCase();
        return mimeType.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'heic', 'heif', 'ico'].includes(extension);
    };

    const isVideo = (file) => {
        const name = file?.name || file?.fileName || file || '';
        const extension = (name || '').split('.').pop().toLowerCase();
        const mimeType = (file?.type || '').toLowerCase();
        return mimeType.startsWith('video/') || ['mp4', 'mov', 'avi', 'webm', 'mkv', 'm4v', '3gp'].includes(extension);
    };

    const isPdf = (file) => {
        const name = file?.name || file?.fileName || file || '';
        const extension = (name || '').split('.').pop().toLowerCase();
        const mimeType = (file?.type || '').toLowerCase();
        return mimeType === 'application/pdf' || extension === 'pdf';
    };

    const isAudio = (file) => {
        const name = file?.name || file?.fileName || file || '';
        const extension = (name || '').split('.').pop().toLowerCase();
        const mimeType = (file?.type || '').toLowerCase();
        return mimeType.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'opus'].includes(extension);
    };

    const isDoc = (file) => {
        const name = file?.name || file?.fileName || file || '';
        const extension = (name || '').split('.').pop().toLowerCase();
        return ['doc', 'docx'].includes(extension);
    };

    const isPpt = (file) => {
        const name = file?.name || file?.fileName || file || '';
        const extension = (name || '').split('.').pop().toLowerCase();
        return ['ppt', 'pptx'].includes(extension);
    };

    const isExcel = (file) => {
        const name = file?.name || file?.fileName || file || '';
        const extension = (name || '').split('.').pop().toLowerCase();
        return ['xls', 'xlsx', 'csv'].includes(extension);
    };

    const isMarkdown = (file) => {
        const name = file?.name || file?.fileName || file || '';
        const extension = (name || '').split('.').pop().toLowerCase();
        return ['md', 'markdown', 'txt'].includes(extension);
    };

    const getPreviewUrl = (file, isThumbnail = false) => {
        if (!file || status === 'destroyed') return null;

        const heicUrl = processedHeicUrls.get(file);
        if (heicUrl) return heicUrl;

        const width = isThumbnail ? 240 : 1200;
        const getStreamUrl = (key) =>
            transferId
                ? buildTransferStreamDownloadUrl({ transferId, objectKey: key })
                : null;
        const getStreamImageUrl = (key) =>
            transferId
                ? buildTransferStreamImageUrl({ transferId, objectKey: key, width })
                : null;

        const localUrl = localPreviewUrls.get(file);
        if (localUrl) return localUrl;

        const fileKey = file.key || file.objectKey;

        if (isVideo(file) && isThumbnail) {
            if (file.thumbnailUrl) return file.thumbnailUrl;
            if (file.thumbnailKey) return getStreamImageUrl(file.thumbnailKey);
        }

        if (isImage(file) && transferId && fileKey) {
            const ext = (file.name || file.fileName || '').split('.').pop().toLowerCase();
            if (ext === 'ico') {
                return getStreamUrl(fileKey);
            }
            if (['heic', 'heif'].includes(ext)) {
                if (file.thumbnailKey) {
                    return getStreamImageUrl(file.thumbnailKey);
                }
                return null;
            }
            return getStreamImageUrl(fileKey);
        }

        if (isAudio(file) && transferId && fileKey) {
            return getStreamUrl(fileKey);
        }

        if (isPdf(file) && transferId && fileKey) {
            return getStreamUrl(fileKey);
        }

        const finalUrl = file.url ||
            file.hlsStreamUrl ||
            file.streamUrl ||
            ((transferId && fileKey) ? getStreamUrl(fileKey) : null);

        // Prevent returning Google Drive HTML pages as image preview URLs
        if (finalUrl && finalUrl.includes('drive.google.com/file/d/')) {
            return null;
        }

        return finalUrl;
    };

    const activeFile = displayFiles[activeFileIndex] || null;

    let activeImageData = null;
    let activeVideoData = null;
    let activePdfData = null;
    let activeAudioData = null;
    let activeDocData = null;
    let activeExcelData = null;
    let activeMdData = null;
    const activeIsPowerPoint = Boolean(
        activeFile && status !== 'destroyed' && isPpt(activeFile),
    );

    if (activeFile && status !== 'destroyed') {
        const name = activeFile.name || activeFile.fileName;
        const url = getPreviewUrl(activeFile, false);
        if (isImage(activeFile)) {
            activeImageData = url;
        } else if (isPdf(activeFile)) {
            activePdfData = url;
        } else if (isAudio(activeFile)) {
            activeAudioData = url;
        } else if (isDoc(activeFile)) {
            activeDocData = url;
        } else if (isExcel(activeFile)) {
            activeExcelData = url;
        } else if (isMarkdown(activeFile)) {
            activeMdData = url;
        } else if (isVideo(activeFile)) {
            const getStreamUrl = (key) =>
                transferId
                    ? buildTransferStreamDownloadUrl({ transferId, objectKey: key })
                    : null;
            const getStreamImageUrl = (key, width = 1200) =>
                transferId
                    ? buildTransferStreamImageUrl({ transferId, objectKey: key, width })
                    : null;
            const hlsMaster = activeFile?.qualities?.find(q => q.label === 'HLS_Master');
            const activeKey = hlsMaster?.key || activeFile.key || activeFile.objectKey;
            const activeUrl = activeFile.hlsStreamUrl ||
                activeFile.streamUrl ||
                ((transferId && activeKey) ? getStreamUrl(activeKey) : null) ||
                localPreviewUrls.get(activeFile) ||
                activeFile.url;

            const posterUrl = activeFile.thumbnailUrl ||
                (activeFile.thumbnailKey ? getStreamImageUrl(activeFile.thumbnailKey, 1200) : null) ||
                posterMapRef.current.get(activeFile) ||
                null;

            activeVideoData = {
                url: activeUrl,
                title: name,
                resolution: activeFile.resolution || activeFile.metadata?.resolution,
                poster: posterUrl,
                qualities: (activeFile.qualities || []).map(q => ({
                    ...q,
                    url: (transferId && q.key) ? getStreamUrl(q.key) : q.url
                }))
            };
        }
    }

    const handleNext = (e) => {
        if (e) e.stopPropagation();
        if (activeFileIndex < displayFiles.length - 1) setActiveFileIndex(activeFileIndex + 1);
    };

    const handlePrev = (e) => {
        if (e) e.stopPropagation();
        if (activeFileIndex > 0) setActiveFileIndex(activeFileIndex - 1);
    };

    const touchStartX = React.useRef(null);
    const touchEndX = React.useRef(null);

    const onTouchStart = (e) => {
        touchEndX.current = null;
        touchStartX.current = e.targetTouches[0].clientX;
    };

    const onTouchMove = (e) => {
        touchEndX.current = e.targetTouches[0].clientX;
    };

    const onTouchEnd = () => {
        if (!touchStartX.current || !touchEndX.current) return;
        const distance = touchStartX.current - touchEndX.current;
        const isLeftSwipe = distance > 50;
        const isRightSwipe = distance < -50;

        if (isLeftSwipe) {
            handleNext();
        } else if (isRightSwipe) {
            handlePrev();
        }
    };



    return (
        <>

            <AnimatePresence>
                {isOpen && (
                    <div
                        className={`fixed inset-0 z-[100] flex items-center justify-center p-0 ${!isCompactUi ? 'bg-black/60 dark:bg-black/90 backdrop-blur-md' : ''}`}
                    >
                        {/* Backdrop for mobile */}
                        {isCompactUi && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={handleClose}
                                className="absolute inset-0 bg-black/60 dark:bg-black/90 backdrop-blur-md"
                            />
                        )}
                        {!isCompactUi && (
                            <div onClick={handleClose} className="absolute inset-0 cursor-pointer" />
                        )}
                        <motion.div
                            initial={!isCompactUi ? { opacity: 0, scale: 0.96, y: 8 } : { opacity: 1 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={!isCompactUi ? { opacity: 0, scale: 0.96, y: 8 } : { opacity: 1 }}
                            transition={{ type: 'spring', damping: 28, stiffness: 380 }}
                            className="relative z-10 flex items-center justify-center w-full h-full pointer-events-none"
                        >
                            <div
                                className={`pointer-events-auto flex items-center justify-center ${isCompactUi ? 'w-full h-full' : ''}`}
                                onContextMenu={(e) => { if (isDownloadAble) e.preventDefault(); }}
                            >
                                {!isCompactUi ? (
                                    <div className="flex flex-col w-[70vw] h-[80vh] rounded-[22px] bg-[#26272d] border border-[#30313a] shadow-[0_50px_100px_-40px_rgba(0,0,0,.85)] overflow-hidden">

                                        <div className="flex items-center justify-between py-[14px] px-[20px] bg-[#26272d] border-b border-[#232329] shrink-0 relative">
                                            {activeFileAwaitingTranscode(activeFile) && (
                                                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 hidden md:flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full shadow-inner">
                                                    <Loader2 className="w-3.5 h-3.5 text-blue-400 animate-spin" />
                                                    <span className="text-blue-400 font-bold text-[12px] tracking-wide uppercase">
                                                        Processing: {activeFile.transcodeProgress}%
                                                    </span>
                                                </div>
                                            )}
                                            <div className="flex items-center gap-[12px]">
                                                <button onClick={handleClose} className="w-[36px] h-[36px] rounded-full bg-[#0d0d0f] flex items-center justify-center text-white hover:bg-black transition-colors shrink-0">
                                                    <ChevronLeft className="w-5 h-5" />
                                                </button>
                                                <div className="flex flex-col items-start gap-[2px]">
                                                    <div className="text-[10px] tracking-[2.5px] font-[800] text-[#3B82F6] uppercase flex items-center gap-2">
                                                        PREVIEW TRANSFER &nbsp;·&nbsp; {displayFiles.length} FILES
                                                        {status === 'destroyed' && (
                                                            <span className="text-[9px] tracking-widest text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 px-1.5 py-0.5 rounded border border-red-100 dark:border-red-500/20">DESTROYED</span>
                                                        )}
                                                    </div>
                                                    <div className="text-[11.5px] text-[#9a9aa1] font-[500] flex items-center justify-start gap-1">
                                                        <FilePath
                                                            path={activeFile?.name || activeFile?.fileName}
                                                            isFolder={activeFile?._isFolder}
                                                            isDrive={isDriveTransfer || isGoogleDriveLink(activeFile)}
                                                            className="flex items-center gap-1.5 truncate max-w-[250px] sm:max-w-[450px]"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-[14px]">
                                                <div className="text-right flex flex-col items-end">
                                                    <TruncatedFileName
                                                        fullName={activeFile?.name || activeFile?.fileName}
                                                        className="text-[16px] font-[800] text-white tracking-[-0.3px] max-w-[200px] sm:max-w-[300px] justify-end"
                                                        title={activeFile?.name || activeFile?.fileName}
                                                    />
                                                    <div className="text-[11.5px] text-[#9a9aa1] mt-[1px] font-[500] flex items-center justify-end gap-1">
                                                        <span>{formatBytes(activeFile?.size)}</span>
                                                        {activeVideoData?.resolution && <span>· {activeVideoData.resolution}</span>}
                                                    </div>
                                                </div>
                                                {transferId && !isDownloadAble && status !== 'destroyed' && (
                                                    <button
                                                        title="Download this file"
                                                        onClick={() => {
                                                            const targetToDownload = activeFile || (displayFiles?.length === 1 ? displayFiles[0] : null);
                                                            if (onDownload) {
                                                                handleDownloadClick(pickSingleItemDownloadKey(targetToDownload));
                                                            } else {
                                                                setIsPreparing(true);
                                                                import('../services/downloadToDisk').then(({ downloadToDisk }) => {
                                                                    const fileKey = pickSingleItemDownloadKey(targetToDownload);
                                                                    const fileName = targetToDownload?.name || targetToDownload?.fileName || '';
                                                                    const queryParams = new URLSearchParams();
                                                                    if (fileKey) queryParams.append('key', fileKey);
                                                                    const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
                                                                    fetch(`${BASE_URL}/api/download/${transferId}${queryString}`, { credentials: 'include', headers: authToken ? { Authorization: `Bearer ${authToken}` } : {} })
                                                                        .then(async res => {
                                                                            if (!res.ok) throw new Error(`HTTP ${res.status}`);
                                                                            return res.json();
                                                                        })
                                                                        .then(data => {
                                                                            let finalFileName = fileName;
                                                                            let targetUrl = null;
                                                                            if (data.status) {
                                                                                const targetFile = data.files?.find(f => f.objectKey === fileKey || f.key === fileKey);
                                                                                finalFileName = targetFile?.fileName || fileName;
                                                                                const fallbackForUrl = (displayFiles?.length === 1 && displayFiles[0]?.url)
                                                                                    ? { ...targetToDownload, url: displayFiles[0].url }
                                                                                    : targetToDownload;
                                                                                targetUrl = resolvePreviewDownloadUrl(targetFile, fallbackForUrl, fileKey, finalFileName, transferId);
                                                                            } else {
                                                                                targetUrl = resolvePreviewDownloadUrl(null, targetToDownload, fileKey, fileName, transferId);
                                                                            }
                                                                            if (targetUrl) {
                                                                                const baseName = finalFileName.includes('/') ? finalFileName.split('/').pop() : finalFileName;
                                                                                downloadToDisk({
                                                                                    url: targetUrl,
                                                                                    fileName: baseName,
                                                                                    transferId,
                                                                                    objectKey: fileKey,
                                                                                    key: fileKey,
                                                                                });
                                                                            }
                                                                        })
                                                                        .catch(err => console.error("Native download failed:", err))
                                                                        .finally(() => setIsPreparing(false));
                                                                });
                                                            }
                                                        }}
                                                        disabled={isPreparing}
                                                        className="w-[36px] h-[36px] rounded-full bg-[#0d0d0f] hover:bg-black transition-colors flex items-center justify-center text-white"
                                                    >
                                                        {isPreparing ? <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" /> : <Download className="w-[17px] h-[17px]" />}
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex gap-[1%] relative flex-1 min-h-0 bg-[#26272d] overflow-hidden" style={{ padding: '0 10px' }}>
                                            {displayFiles.length > 1 && (
                                                <div className={`flex-none ${isSidebarCollapsed ? 'w-[90px] bg-[#1F1F1F] border-[#232329]' : 'w-[250px] bg-[#1F1F1F] border-[#232329]'} transition-all duration-300 ease-in-out border-r rounded-[20px] relative overflow-visible my-[10px] z-20`}>
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); setIsSidebarCollapsed(!isSidebarCollapsed); }}
                                                        className="absolute top-1/2 -right-[14px] -translate-y-1/2 w-[28px] h-[28px] bg-[#2a2a30] hover:bg-[#3a3a42] border border-[#3b3b45] rounded-full flex items-center justify-center text-[#dcdce0] hover:text-white z-50 transition-colors shadow-md"
                                                    >
                                                        {isSidebarCollapsed ? <ChevronRight className="w-[14px] h-[14px]" /> : <ChevronLeft className="w-[14px] h-[14px]" />}
                                                    </button>
                                                    <div className="absolute inset-0 overflow-y-auto overflow-x-hidden no-scrollbar py-[14px] px-[12px] flex flex-col gap-[7px]">
                                                        {displayFiles.map((file, idx) => {
                                                            const isActive = idx === activeFileIndex;
                                                            const previewUrl = getPreviewUrl(file, true);
                                                            const fileIsImage = previewUrl && isImage(file);
                                                            const fileIsVideo = previewUrl && isVideo(file);

                                                            const getStreamImageUrl = (key, width = 240) =>
                                                                transferId
                                                                    ? buildTransferStreamImageUrl({ transferId, objectKey: key, width })
                                                                    : null;
                                                            const thumbUrl = file.thumbnailUrl || (file.thumbnailKey ? getStreamImageUrl(file.thumbnailKey, 240) : null);

                                                            return (
                                                                <div
                                                                    key={idx}
                                                                    className={`group relative flex gap-[10px] items-center p-[5px] rounded-[16px] cursor-pointer transition-colors ${isActive ? 'bg-[#3a3a42]' : 'hover:bg-[#2a2a30]'}`}
                                                                    onClick={() => setActiveFileIndex(idx)}
                                                                >
                                                                    <div className="flex-none relative w-[56px] h-[56px] rounded-[12px] overflow-hidden bg-black flex items-center justify-center">
                                                                        {fileIsImage ? (
                                                                            <CredentialedPreviewImage
                                                                                src={previewUrl}
                                                                                className="absolute inset-0 w-full h-full object-cover"
                                                                                needsTransferAccess={needsCredentialedPreview}
                                                                                isTransferOwner={isTransferOwner}
                                                                                onTransferAccessLost={onTransferAccessLost}
                                                                            />
                                                                        ) : (fileIsVideo && thumbUrl) ? (
                                                                            <CredentialedPreviewImage
                                                                                src={thumbUrl}
                                                                                className="absolute inset-0 w-full h-full object-cover"
                                                                                needsTransferAccess={needsCredentialedPreview}
                                                                                isTransferOwner={isTransferOwner}
                                                                                onTransferAccessLost={onTransferAccessLost}
                                                                            />
                                                                        ) : (
                                                                            <FileIcon type={file.type} name={file.name || file.fileName} className={`w-6 h-6 ${isActive ? 'text-white' : 'text-zinc-500'}`} />
                                                                        )}
                                                                    </div>
                                                                    {!isSidebarCollapsed && (
                                                                        <div className="min-w-0 flex-1 pr-4">
                                                                            <TruncatedFileName
                                                                                fullName={file.name || file.fileName}
                                                                                className={`text-[12px] ${isActive ? 'font-[700] text-white' : 'font-[600] text-[#dcdce0]'}`}
                                                                                title={file.name || file.fileName}
                                                                            />
                                                                            <div className="text-[10px] text-[#8b8b92] mt-[1px] truncate">
                                                                                {isActive && fileIsVideo ? 'Now playing · ' : ''}{formatBytes(file.size)}
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                    {!isSidebarCollapsed && onRemoveFile && (
                                                                        <button
                                                                            className="absolute right-2 top-2 transition-opacity p-1.5 hover:bg-white/10 rounded-full text-zinc-400 hover:text-white bg-black/40 backdrop-blur-sm"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                onRemoveFile(file.originalIndex, file.originalSubIndex);
                                                                                if (idx === activeFileIndex && displayFiles.length > 1) {
                                                                                    setActiveFileIndex(Math.max(0, idx - 1));
                                                                                } else if (idx < activeFileIndex) {
                                                                                    setActiveFileIndex(activeFileIndex - 1);
                                                                                }
                                                                                if (displayFiles.length === 1) {
                                                                                    onClose();
                                                                                }
                                                                            }}
                                                                        >
                                                                            <X className="w-3.5 h-3.5" strokeWidth={3} />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}

                                            <div className={`flex-1 min-w-0 p-[18px] flex items-stretch rounded-[20px] bg-[#191919] my-[10px] ${displayFiles.length <= 1 ? 'ml-0' : ''}`}>
                                                <div ref={documentContainerRef} className={`rounded-[14px] overflow-hidden w-full flex flex-col relative justify-center items-center ${activeAudioData ? 'bg-[#191919]' : 'bg-[#1c1d21]'}`}>
                                                    <div
                                                        className="w-full h-full"
                                                        ref={(node) => {
                                                            if (node && mediaContainer && mediaContainer.parentNode !== node) {
                                                                node.appendChild(mediaContainer);
                                                            }
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* FOOTER band */}
                                        <div className="bg-[#26272d] border-t border-[#232329] py-[14px] px-[20px] shrink-0">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <div className="text-[11px] text-[#8b8b92] font-[600]">{activeFileIndex + 1} of {displayFiles.length} files</div>
                                                    <div className="text-[16px] text-white font-[800]">{formatBytes(finalSize)} total</div>
                                                </div>
                                                {transferId && (
                                                    <button
                                                        type="button"
                                                        onClick={async () => {
                                                            if (onDownload) {
                                                                if (displayFiles.length > 1) {
                                                                    handleDownloadClick(null);
                                                                } else {
                                                                    handleDownloadClick(activeFile?.key);
                                                                }
                                                            } else {
                                                                const targetToDownload = activeFile || displayFiles[0];
                                                                const fileKey = pickSingleItemDownloadKey(targetToDownload);
                                                                const fileName = targetToDownload?.name || targetToDownload?.fileName || '';
                                                                const hasFolder = fileName.includes('/');

                                                                setIsPreparing(true);
                                                                try {
                                                                    const { downloadToDisk } = await import('../services/downloadToDisk');

                                                                    if (displayFiles.length === 1 && !(activeFile || displayFiles[0])?._isFolder) {
                                                                        if (hasFolder && fileKey) {
                                                                            // File lives inside a folder — preserve folder structure in ZIP
                                                                            const singleZipUrl = buildDownloadApiUrl(
                                                                                `/api/download/download-single-zip/${encodeURIComponent(transferId)}`,
                                                                                { key: fileKey }
                                                                            );
                                                                            await downloadToDisk({ url: singleZipUrl, fileName: (fileName.split('/')[0] || 'download') + '.zip' });
                                                                        } else {
                                                                            // Plain file — direct signed URL
                                                                            try {
                                                                                const response = await fetch(
                                                                                    buildDownloadApiUrl(`/api/download/${encodeURIComponent(transferId)}`, { key: fileKey }),
                                                                                    authToken ? { headers: { Authorization: `Bearer ${authToken}` } } : {}
                                                                                );
                                                                                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                                                                                const data = await response.json();

                                                                                let finalFileName = fileName;
                                                                                let targetUrl = null;
                                                                                if (data.status) {
                                                                                    const targetFile = data.files?.find(f => f.objectKey === fileKey || f.key === fileKey);
                                                                                    finalFileName = targetFile?.fileName || fileName;
                                                                                    targetUrl = resolvePreviewDownloadUrl(targetFile, targetToDownload, fileKey, finalFileName, transferId);
                                                                                } else {
                                                                                    targetUrl = resolvePreviewDownloadUrl(null, targetToDownload, fileKey, fileName, transferId);
                                                                                }

                                                                                if (targetUrl) {
                                                                                    await downloadToDisk({
                                                                                        url: targetUrl,
                                                                                        fileName: finalFileName,
                                                                                        transferId,
                                                                                        objectKey: fileKey,
                                                                                        key: fileKey,
                                                                                    });
                                                                                }
                                                                            } catch (err) {
                                                                                console.error("Native API failed, using fallback URL:", err);
                                                                                const fallbackUrl = resolvePreviewDownloadUrl(null, targetToDownload, fileKey, fileName, transferId);
                                                                                if (fallbackUrl) {
                                                                                    await downloadToDisk({
                                                                                        url: fallbackUrl,
                                                                                        fileName,
                                                                                        transferId,
                                                                                        objectKey: fileKey,
                                                                                        key: fileKey,
                                                                                    });
                                                                                }
                                                                            }
                                                                        }
                                                                    } else {

                                                                        // Fallback: Use backend on-the-fly streaming zip
                                                                        const zipStreamUrl = `${BASE_URL}/api/download/download-zip/${transferId}`;
                                                                        await downloadToDisk({ url: zipStreamUrl, fileName: `sendbycloud-${transferId}.zip` });
                                                                        setIsPreparing(false);
                                                                    }
                                                                } catch (err) {
                                                                    console.error("Failed to download native file:", err);
                                                                } finally {
                                                                    setIsPreparing(false);
                                                                }
                                                            }
                                                        }}
                                                        disabled={isPreparing || isDownloadAble || status === 'destroyed'}
                                                        className="h-[44px] px-[24px] rounded-[13px] bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] transition-colors text-white text-[14.5px] font-[800] flex items-center gap-[9px] shadow-[0_12px_26px_-8px_rgba(46,61,142,0.5)] disabled:opacity-50"
                                                    >
                                                        {isPreparing ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <DownloadCloud className="w-[18px] h-[18px]" />}
                                                        {status === 'destroyed' ? 'Destroyed' : isDownloadAble ? 'Restricted' : (displayFiles.length === 1 ? 'Download' : 'Download All')}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.96, y: 8 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.96, y: 8 }}
                                        transition={{ type: 'spring', damping: 28, stiffness: 380 }}
                                        className="relative z-10 flex w-full h-[100dvh] flex-col overflow-hidden bg-[#14161c]"
                                    >
                                        {isLandscape ? (
                                            <div className="flex-1 flex flex-row-reverse min-h-0 bg-[#1c1d21] w-full max-w-full">
                                                {/* preview pane */}
                                                <div className="flex-1 relative min-w-0 bg-[#1c1d21] flex flex-col overflow-hidden transition-colors">

                                                    <div className="flex-none flex items-center w-full px-[24px] py-4 bg-[#1c1d21] z-50 gap-4">
                                                        {displayFiles.length === 1 && (
                                                            <button
                                                                type="button"
                                                                onClick={handleClose}
                                                                className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#2c2c33] hover:bg-[#3c3c43] text-white active:scale-95 transition-transform"
                                                            >
                                                                <ChevronLeft className="h-[19px] w-[19px]" strokeWidth={2.5} />
                                                            </button>
                                                        )}
                                                        <div className="flex-1 min-w-0 pr-4">
                                                            {(() => {
                                                                const name = activeFile?.name || activeFile?.fileName || '';
                                                                const parts = name.split('/');
                                                                if (parts.length > 1) {
                                                                    const firstFolder = parts[0];
                                                                    const rest = parts.slice(1);
                                                                    const lastPart = rest[rest.length - 1];
                                                                    const lastDot = lastPart.lastIndexOf('.');
                                                                    const baseName = lastDot !== -1 ? lastPart.substring(0, lastDot) : lastPart;
                                                                    const remaining = rest.slice(0, -1).concat([baseName]).join(' · ');
                                                                    return (
                                                                        <div className="flex items-center gap-[6px] truncate">
                                                                            <span className="text-white font-[800] text-[18px] leading-tight tracking-tight shrink-0">
                                                                                {firstFolder}
                                                                            </span>
                                                                            {remaining && (
                                                                                <span className="text-[#8a8a90] font-[500] text-[14px] truncate">
                                                                                    {remaining}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    );
                                                                } else {
                                                                    const lastDot = name.lastIndexOf('.');
                                                                    const baseName = lastDot !== -1 ? name.substring(0, lastDot) : name;
                                                                    const ext = lastDot !== -1 ? name.substring(lastDot) : '';
                                                                    return (
                                                                        <div className="flex items-baseline gap-[3px] truncate">
                                                                            <span className="text-white font-[800] text-[18px] leading-tight tracking-tight truncate">
                                                                                {baseName}
                                                                            </span>
                                                                            {ext && (
                                                                                <span className="text-[#8a8a90] font-[500] text-[14px] truncate">
                                                                                    {ext}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    );
                                                                }
                                                            })()}
                                                        </div>
                                                        <div className="flex items-center gap-4 shrink-0">
                                                            {displayFiles.length === 1 && (
                                                                <span className="text-[#8a8a90] font-[600] text-[13px] whitespace-nowrap">
                                                                    {formatBytes(activeFile?.size)}
                                                                </span>
                                                            )}
                                                            {transferId && !isDownloadAble && status !== 'destroyed' && (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        const targetToDownload = activeFile || displayFiles[0];
                                                                        if (onDownload) {
                                                                            handleDownloadClick(pickSingleItemDownloadKey(targetToDownload));
                                                                        } else {
                                                                            setIsPreparing(true);
                                                                            import('../services/downloadToDisk').then(({ downloadToDisk }) => {
                                                                                const fileKey = pickSingleItemDownloadKey(targetToDownload);
                                                                                const fileName = targetToDownload?.name || targetToDownload?.fileName || '';
                                                                                fetch(
                                                                                    buildDownloadApiUrl(`/api/download/${encodeURIComponent(transferId)}`, { key: fileKey }),
                                                                                    authToken ? { headers: { Authorization: `Bearer ${authToken}` } } : {}
                                                                                )
                                                                                    .then(async res => {
                                                                                        if (!res.ok) throw new Error(`HTTP ${res.status}`);
                                                                                        return res.json();
                                                                                    })
                                                                                    .then(data => {
                                                                                        let finalFileName = fileName;
                                                                                        let targetUrl = null;
                                                                                        if (data.status) {
                                                                                            const targetFile = data.files?.find(f => f.objectKey === fileKey || f.key === fileKey);
                                                                                            finalFileName = targetFile?.fileName || fileName;
                                                                                            targetUrl = resolvePreviewDownloadUrl(targetFile, targetToDownload, fileKey, finalFileName, transferId);
                                                                                        } else {
                                                                                            targetUrl = resolvePreviewDownloadUrl(null, targetToDownload, fileKey, fileName, transferId);
                                                                                        }
                                                                                        if (targetUrl) {
                                                                                            downloadToDisk({
                                                                                                url: targetUrl,
                                                                                                fileName: finalFileName,
                                                                                                transferId,
                                                                                                objectKey: fileKey,
                                                                                                key: fileKey,
                                                                                            });
                                                                                        }
                                                                                    })
                                                                                    .catch(err => {
                                                                                        console.error("Native API failed, using fallback URL:", err);
                                                                                        const fallbackUrl = resolvePreviewDownloadUrl(null, targetToDownload, fileKey, fileName, transferId);
                                                                                        if (fallbackUrl) {
                                                                                            downloadToDisk({
                                                                                                url: fallbackUrl,
                                                                                                fileName,
                                                                                                transferId,
                                                                                                objectKey: fileKey,
                                                                                                key: fileKey,
                                                                                            });
                                                                                        }
                                                                                    })
                                                                                    .finally(() => setIsPreparing(false));
                                                                            });
                                                                        }
                                                                    }}
                                                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#3b82f6] hover:bg-[var(--sbc-primary-700)] text-white active:scale-95 transition-all shadow-md"
                                                                    title="Download"
                                                                >
                                                                    <Download className="h-[16px] w-[16px]" strokeWidth={2.5} />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="flex-1 w-full relative flex flex-col items-center justify-center overflow-hidden min-h-0 px-[12px] pb-[16px] pt-1">
                                                        <div ref={documentContainerRef} className="w-full h-full relative rounded-[24px] overflow-hidden bg-[#1c1d21] shadow-[0_10px_40px_rgba(0,0,0,0.2)]">
                                                            <div
                                                                className="w-full h-full"
                                                                ref={(node) => {
                                                                    if (node && mediaContainer && mediaContainer.parentNode !== node) {
                                                                        node.appendChild(mediaContainer);
                                                                    }
                                                                }}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* info rail */}
                                                {displayFiles.length > 1 && (
                                                    <div className="flex-none w-[300px] flex flex-col bg-[#2c2c33] border-r border-black z-20 shadow-2xl">
                                                        {/* header */}
                                                        <div className="flex-none flex items-center gap-[12px] px-[14px] pt-[12px] pb-[10px]">
                                                            <button
                                                                type="button"
                                                                onClick={handleClose}
                                                                className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#0e0f12] hover:bg-black text-white active:scale-95 transition-transform"
                                                            >
                                                                <ChevronLeft className="h-[19px] w-[19px]" strokeWidth={2.5} />
                                                            </button>
                                                            <div className="text-[13px] font-[800] text-[#2A5BD7] tracking-[1.5px] uppercase flex items-center gap-1.5">
                                                                PREVIEW TRANSFER
                                                                <span className="text-[#2A5BD7] font-[800]">· {displayFiles.length}</span>
                                                                {status === 'destroyed' && (
                                                                    <span className="text-[9px] tracking-widest text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 px-1.5 py-0.5 rounded border border-red-100 dark:border-red-500/20">DESTROYED</span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* up next / thumbnails */}
                                                        <div className="flex-1 mt-4 min-h-0 overflow-y-auto no-scrollbar px-[12px] py-2 rounded-lg bg-[#1f1f1f] mx-2">
                                                            {displayFiles.length > 1 && (
                                                                <div className="flex flex-col gap-[12px] pb-[16px]">
                                                                    {displayFiles.map((file, idx) => {
                                                                        const isActive = idx === activeFileIndex;
                                                                        const previewUrl = getPreviewUrl(file, true);
                                                                        const fileIsImage = previewUrl && isImage(file);
                                                                        const fileIsVideo = isVideo(file);
                                                                        const getStreamImageUrl = (key, width = 240) =>
                                                                transferId
                                                                    ? buildTransferStreamImageUrl({ transferId, objectKey: key, width })
                                                                    : null;
                                                                        const thumbUrl = file.thumbnailUrl || (file.thumbnailKey ? getStreamImageUrl(file.thumbnailKey, 240) : null);
                                                                        const displayName = (file.name || file.fileName || '').split('/').pop();

                                                                        // Build metadata subtitle
                                                                        const subParts = [];
                                                                        if (fileIsVideo) {
                                                                            const dur = file.duration || file.metadata?.duration || file.durationSec;
                                                                            if (dur) {
                                                                                if (typeof dur === 'string' && dur.includes(':')) {
                                                                                    subParts.push(dur);
                                                                                } else {
                                                                                    const totalSecs = parseInt(dur, 10);
                                                                                    if (!isNaN(totalSecs)) {
                                                                                        const m = Math.floor(totalSecs / 60);
                                                                                        const s = totalSecs % 60;
                                                                                        subParts.push(`${m}:${s < 10 ? '0' : ''}${s}`);
                                                                                    }
                                                                                }
                                                                            }
                                                                            const res = file.resolution || file.metadata?.resolution;
                                                                            if (res) subParts.push(res);
                                                                        } else if (fileIsImage) {
                                                                            const w = file.width || file.metadata?.width;
                                                                            const h = file.height || file.metadata?.height;
                                                                            if (w && h) subParts.push(`${w} × ${h}`);
                                                                        }
                                                                        subParts.push(formatBytes(file.size));
                                                                        const subtitle = subParts.join(' · ');

                                                                        const hasError = brokenPreviews[idx];
                                                                        const showImg = previewUrl && !hasError;

                                                                        return (
                                                                            <div
                                                                                key={idx}
                                                                                onClick={() => setActiveFileIndex(idx)}
                                                                                className={`flex gap-[10px] items-center cursor-pointer p-[8px] rounded-[14px] transition-all duration-200 ${isActive ? 'bg-[#2c2e35]' : 'bg-transparent hover:bg-white/5'}`}
                                                                            >
                                                                                <div className="flex-none relative w-[74px] h-[48px] rounded-[8px] overflow-hidden bg-black flex items-center justify-center shadow-md">
                                                                                    {showImg ? (
                                                                                        <CredentialedPreviewImage
                                                                                            src={previewUrl}
                                                                                            className="absolute inset-0 w-full h-full object-cover"
                                                                                            onError={() => setBrokenPreviews(prev => ({ ...prev, [idx]: true }))}
                                                                                            needsTransferAccess={needsCredentialedPreview}
                                                                                            isTransferOwner={isTransferOwner}
                                                                                            onTransferAccessLost={onTransferAccessLost}
                                                                                        />
                                                                                    ) : (
                                                                                        <div className="absolute inset-0 flex items-center justify-center">
                                                                                            <FileIcon name={file.name || file.fileName} className="w-6 h-6 opacity-50" />
                                                                                        </div>
                                                                                    )}
                                                                                    {fileIsVideo && (
                                                                                        <div className="absolute inset-0 bg-black/25 flex items-center justify-center z-10">
                                                                                            <div className="w-[24px] h-[24px] rounded-full bg-black/45 backdrop-blur-sm flex items-center justify-center border border-white/10 shadow-lg">
                                                                                                <svg className="w-2.5 h-2.5 text-white fill-current ml-0.5" viewBox="0 0 24 24">
                                                                                                    <path d="M8 5v14l11-7z" />
                                                                                                </svg>
                                                                                            </div>
                                                                                        </div>
                                                                                    )}
                                                                                </div>
                                                                                <div className="min-w-0 flex-1">
                                                                                    <TruncatedFileName
                                                                                        fullName={file.name || file.fileName}
                                                                                        className="text-[12.5px] font-semibold text-white"
                                                                                        title={file.name || file.fileName}
                                                                                    />
                                                                                    <div className="text-[10.5px] text-[#8a8a90] mt-[2px] font-medium truncate">{subtitle}</div>
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* download */}
                                                        <div className="flex-none p-[11px_14px_14px] border-t border-[#3a3a41] flex items-center justify-between gap-[11px] bg-[#1c1d21]">
                                                            <div className="flex-none">
                                                                <div className="text-[10px] text-[#8a8a90] font-semibold">{activeFileIndex + 1} of {displayFiles.length} files</div>
                                                                <div className="text-[15px] text-white font-[800] tracking-tight mt-0.5">{formatBytes(activeFile?.size)}</div>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={async () => {
                                                                    if (onDownload) {
                                                                        if (displayFiles.length > 1) {
                                                                            handleDownloadClick(null);
                                                                        } else {
                                                                            handleDownloadClick(activeFile?.key);
                                                                        }
                                                                    } else {
                                                                        const targetToDownload = activeFile || displayFiles[0];
                                                                        const fileKey = pickSingleItemDownloadKey(targetToDownload);
                                                                        const fileName = targetToDownload?.name || targetToDownload?.fileName || '';

                                                                        setIsPreparing(true);
                                                                        try {
                                                                            const { downloadToDisk } = await import('../services/downloadToDisk');

                                                                            if (displayFiles.length === 1 && !(activeFile || displayFiles[0])?._isFolder) {
                                                                                const targetToDownload = activeFile || displayFiles[0];
                                                                                const fileKey = pickSingleItemDownloadKey(targetToDownload);
                                                                                const fileName = targetToDownload?.name || targetToDownload?.fileName || '';
                                                                                try {
                                                                                    const response = await fetch(
                                                                                    buildDownloadApiUrl(`/api/download/${encodeURIComponent(transferId)}`, { key: fileKey }),
                                                                                    authToken ? { headers: { Authorization: `Bearer ${authToken}` } } : {}
                                                                                );
                                                                                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                                                                                    const data = await response.json();

                                                                                    let finalFileName = fileName;
                                                                                    let targetUrl = null;
                                                                                    if (data.status) {
                                                                                        const targetFile = data.files?.find(f => f.objectKey === fileKey || f.key === fileKey);
                                                                                        finalFileName = targetFile?.fileName || fileName;
                                                                                        targetUrl = resolvePreviewDownloadUrl(targetFile, targetToDownload, fileKey, finalFileName, transferId);
                                                                                    } else {
                                                                                        targetUrl = resolvePreviewDownloadUrl(null, targetToDownload, fileKey, fileName, transferId);
                                                                                    }

                                                                                    if (targetUrl) {
                                                                                        await downloadToDisk({
                                                                                        url: targetUrl,
                                                                                        fileName: finalFileName,
                                                                                        transferId,
                                                                                        objectKey: fileKey,
                                                                                        key: fileKey,
                                                                                    });
                                                                                    }
                                                                                } catch (err) {
                                                                                    console.error("Native API failed, using fallback URL:", err);
                                                                                    const fallbackUrl = resolvePreviewDownloadUrl(null, targetToDownload, fileKey, fileName, transferId);
                                                                                    if (fallbackUrl) {
                                                                                        await downloadToDisk({
                                                                                        url: fallbackUrl,
                                                                                        fileName,
                                                                                        transferId,
                                                                                        objectKey: fileKey,
                                                                                        key: fileKey,
                                                                                    });
                                                                                    }
                                                                                }
                                                                            } else {
                                                                                const urlResponse = await fetch(`${BASE_URL}/api/download/download-urls-for-zip/${transferId}`, { credentials: 'include', headers: authToken ? { Authorization: `Bearer ${authToken}` } : {} });
                                                                                const data = await urlResponse.json();
                                                                                if (data.status && data.files) {
                                                                                    const { downloadZipClientSide } = await import('../services/downloadZipClientSide');
                                                                                    setIsPreparing(false);
                                                                                    downloadZipClientSide(data.files, `sendbycloud-${transferId}.zip`).catch(err => console.error("Zip download failed:", err));
                                                                                }
                                                                            }
                                                                        } catch (err) {
                                                                            console.error("Native download failed:", err);
                                                                        } finally {
                                                                            setIsPreparing(false);
                                                                        }
                                                                    }
                                                                }}
                                                                disabled={isPreparing || isDownloadAble || status === 'destroyed'}
                                                                className="flex-1 h-[46px] rounded-[14px] bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] text-white text-[15px] font-[800] flex items-center justify-center gap-2 shadow-[0_12px_26px_-8px_rgba(46,61,142,0.5)] active:scale-95 transition-all disabled:opacity-50"
                                                            >
                                                                {isPreparing ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <><Download className="w-[18px] h-[18px]" strokeWidth={2.2} /> {status === 'destroyed' ? 'Destroyed' : 'Download'}</>}
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <>
                                                {/* Mobile Header */}
                                                {(!isCompactUi || !isDocumentFullscreen) && (
                                                    <div className={`${!isCompactUi ? 'flex sm:hidden' : 'flex'} shrink-0 flex-col px-4 pt-5 pb-2 z-20 bg-transparent gap-4`}>
                                                        <div className="flex items-center justify-between w-full">
                                                            <button
                                                                type="button"
                                                                onClick={handleClose}
                                                                className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full bg-[#141414] hover:bg-black text-white active:scale-95 transition-transform"
                                                            >
                                                                <ChevronLeft className="h-5 w-5" strokeWidth={2.5} />
                                                            </button>
                                                            <h3 className="text-[11.5px] font-[800] text-[#3B82F6] tracking-[2px] uppercase">Preview Transfer</h3>
                                                            {transferId && !isDownloadAble && status !== 'destroyed' ? (
                                                                <button
                                                                    title="Download this file"
                                                                    onClick={() => {
                                                                        const targetToDownload = activeFile || (displayFiles?.length === 1 ? displayFiles[0] : null);
                                                                        if (onDownload) {
                                                                            handleDownloadClick(pickSingleItemDownloadKey(targetToDownload));
                                                                        } else {
                                                                            setIsPreparing(true);
                                                                            import('../services/downloadToDisk').then(({ downloadToDisk }) => {
                                                                                const fileKey = pickSingleItemDownloadKey(targetToDownload);
                                                                                const fileName = targetToDownload?.name || targetToDownload?.fileName || '';
                                                                                const queryParams = new URLSearchParams();
                                                                                if (fileKey) queryParams.append('key', fileKey);
                                                                                const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
                                                                                fetch(`${BASE_URL}/api/download/${transferId}${queryString}`, { credentials: 'include', headers: authToken ? { Authorization: `Bearer ${authToken}` } : {} })
                                                                                    .then(res => res.json())
                                                                                    .then(data => {
                                                                                        let finalFileName = fileName;
                                                                                        let targetUrl = null;
                                                                                        if (data.status) {
                                                                                            const targetFile = data.files?.find(f => f.objectKey === fileKey || f.key === fileKey);
                                                                                            finalFileName = targetFile?.fileName || fileName;
                                                                                            targetUrl = resolvePreviewDownloadUrl(targetFile, targetToDownload, fileKey, finalFileName, transferId);
                                                                                        } else {
                                                                                            targetUrl = resolvePreviewDownloadUrl(null, targetToDownload, fileKey, fileName, transferId);
                                                                                        }

                                                                                        if (targetUrl) {
                                                                                            const baseName = finalFileName.includes('/') ? finalFileName.split('/').pop() : finalFileName;
                                                                                            downloadToDisk({
                                                                                    url: targetUrl,
                                                                                    fileName: baseName,
                                                                                    transferId,
                                                                                    objectKey: fileKey,
                                                                                    key: fileKey,
                                                                                });
                                                                                        } else {
                                                                                            console.error("No valid URL found for download");
                                                                                        }
                                                                                    })
                                                                                    .catch(err => console.error("Native download failed:", err))
                                                                                    .finally(() => setIsPreparing(false));
                                                                            });
                                                                        }
                                                                    }}
                                                                    disabled={isPreparing}
                                                                    className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full bg-[#141414] hover:bg-black text-white active:scale-95 transition-transform"
                                                                >
                                                                    {isPreparing ? <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" /> : <Download className="w-[17px] h-[17px]" />}
                                                                </button>
                                                            ) : (
                                                                <div className="w-[36px] shrink-0" />
                                                            )}
                                                        </div>
                                                        <div className="flex flex-col items-center justify-center text-center w-full px-2">
                                                            <div className="text-[18px] font-[700] text-white flex justify-center w-full leading-[1.3] tracking-tight text-center">
                                                                <span className="line-clamp-2 break-all">{getBaseName(activeFile?.name || activeFile?.fileName)}</span>
                                                            </div>
                                                            <p className="text-[14px] text-[#8a8a8e] mt-[6px] font-[500]">
                                                                {formatBytes(activeFile?.size)} • {activeFileIndex + 1} of {displayFiles.length} files
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Body Container */}
                                                <div
                                                    className={`flex flex-1 flex-col overflow-hidden gap-0 ${!isCompactUi ? 'sm:flex-row sm:px-4 sm:pb-4 sm:gap-4' : ''}`}
                                                    onTouchStart={onTouchStart}
                                                    onTouchMove={onTouchMove}
                                                    onTouchEnd={onTouchEnd}
                                                >

                                                    {/* Desktop Sidebar */}
                                                    {!isCompactUi && displayFiles.length > 1 && (
                                                        <div className="hidden sm:flex w-[60px] shrink-0 flex-col gap-3 overflow-y-auto no-scrollbar py-2">
                                                            {displayFiles.map((file, idx) => {
                                                                const isActive = idx === activeFileIndex;
                                                                const fileName = file.name || file.fileName;
                                                                const previewUrl = getPreviewUrl(file, true);
                                                                const fileIsImage = previewUrl && isImage(file);
                                                                const fileIsVideo = previewUrl && isVideo(file);

                                                                return (
                                                                    <button
                                                                        key={idx}
                                                                        onClick={() => setActiveFileIndex(idx)}
                                                                        className={`w-[48px] h-[48px] shrink-0 rounded-xl overflow-hidden relative border-2 ${isActive ? 'border-[#3b82f6]' : 'border-transparent hover:border-white/10'}`}
                                                                    >
                                                                        {fileIsImage ? (
                                                                            <CredentialedPreviewImage
                                                                                src={previewUrl}
                                                                                className="w-full h-full object-cover"
                                                                                needsTransferAccess={needsCredentialedPreview}
                                                                                isTransferOwner={isTransferOwner}
                                                                                onTransferAccessLost={onTransferAccessLost}
                                                                            />
                                                                        ) : (
                                                                            <div className="w-full h-full bg-[#1c1d21] flex items-center justify-center text-[#4a4a55]">
                                                                                <FileIcon name={fileName} className="w-6 h-6" />
                                                                            </div>
                                                                        )}
                                                                        {isActive && (
                                                                            <div className="absolute right-0 w-1.5 h-1.5 rounded-full bg-[#3b82f6] shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                                                                        )}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    )}

                                                    {/* Main Content */}
                                                    <div className={`flex-1 min-h-0 bg-transparent relative flex flex-col items-center justify-center ${(isCompactUi && isDocumentFullscreen) ? 'p-0' : 'p-2'} ${!isCompactUi ? 'sm:bg-[#2a2c33] sm:rounded-2xl sm:overflow-hidden sm:flex-row sm:justify-center sm:p-0 sm:border sm:border-white/5 sm:shadow-inner' : ''}`}>


                                                        {/* Navigation Arrows (Desktop Only) */}
                                                        {!isCompactUi && activeFileIndex > 0 && (
                                                            <button onClick={handlePrev} className="hidden sm:block absolute left-6 z-40 p-3 rounded-xl bg-[#363842] hover:bg-[#40434f] text-zinc-400 hover:text-white transition-all active:scale-90 border border-white/5 shadow-lg">
                                                                <ChevronLeft className="w-5 h-5" />
                                                            </button>
                                                        )}
                                                        {!isCompactUi && activeFileIndex < displayFiles.length - 1 && (
                                                            <button onClick={handleNext} className="hidden sm:block absolute right-6 z-40 p-3 rounded-xl bg-[#363842] hover:bg-[#40434f] text-zinc-400 hover:text-white transition-all active:scale-90 border border-white/5 shadow-lg">
                                                                <ChevronRight className="w-5 h-5" />
                                                            </button>
                                                        )}

                                                        <AnimatePresence mode="wait">
                                                            <motion.div
                                                                key={activeFileIndex}
                                                                initial={{ opacity: 0, scale: 0.98 }}
                                                                animate={{ opacity: 1, scale: 1 }}
                                                                exit={{ opacity: 0, scale: 1.02 }}
                                                                transition={{ duration: 0.2 }}
                                                                className={`w-full h-full min-h-0 flex flex-col ${(isCompactUi && isDocumentFullscreen) ? 'p-0' : 'p-4'} shrink-0 ${!isCompactUi ? 'sm:p-6 sm:px-8' : 'items-center justify-center'}`}
                                                            >
                                                                {/* Desktop Header */}
                                                                {!isCompactUi && (
                                                                    <div className="hidden sm:flex items-center justify-between w-full pb-4 shrink-0">
                                                                        <div className="flex items-center min-w-0 pr-4">
                                                                            <h2 className="text-white font-[800] text-[18px] tracking-tight truncate flex items-center">
                                                                                <FilePath path={activeFile?.name || activeFile?.fileName} isFolder={activeFile?._isFolder} isDrive={isDriveTransfer || isGoogleDriveLink(activeFile)} className="flex items-center gap-2 truncate" innerClass="truncate" />
                                                                            </h2>
                                                                        </div>
                                                                        <button
                                                                            type="button"
                                                                            onClick={(e) => { e.stopPropagation(); handleDownloadClick(activeFile?.key || activeFile?.objectKey); }}
                                                                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1c1e24] hover:bg-[#2c2e36] text-white active:scale-95 transition-all shadow-md border border-white/5"
                                                                            title="Download"
                                                                        >
                                                                            <DownloadCloud className="h-5 w-5" strokeWidth={2.5} />
                                                                        </button>
                                                                    </div>
                                                                )}

                                                                <div className="w-full flex-1 flex flex-col items-center justify-center min-h-0" ref={documentContainerRef}>
                                                                    <div
                                                                        className="w-full h-full"
                                                                        ref={(node) => {
                                                                            if (node && mediaContainer && mediaContainer.parentNode !== node) {
                                                                                node.appendChild(mediaContainer);
                                                                            }
                                                                        }}
                                                                    />
                                                                </div>
                                                            </motion.div>
                                                        </AnimatePresence>
                                                    </div>

                                                    {/* Mobile Horizontal File List */}
                                                    {(!isCompactUi || !isDocumentFullscreen) && displayFiles.length > 1 && (
                                                        <div className="sm:hidden shrink-0 bg-transparent pb-3 pt-2 w-full">
                                                            <div className="flex justify-center gap-1.5 mb-3">
                                                                {displayFiles.map((_, idx) => (
                                                                    <div
                                                                        key={idx}
                                                                        className={`h-[3px] rounded-full transition-all ${idx === activeFileIndex ? 'w-5 bg-[#3b82f6]' : 'w-3 bg-[#2b2d35]'}`}
                                                                    />
                                                                ))}
                                                            </div>
                                                            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar snap-x px-4 pb-1">
                                                                {displayFiles.map((file, idx) => {
                                                                    const isActive = idx === activeFileIndex;
                                                                    const fileName = file.name || file.fileName;
                                                                    const extension = (fileName || '').split('.').pop().toUpperCase();
                                                                    const previewUrl = getPreviewUrl(file, true);
                                                                    const isGoogleDriveViewLink = previewUrl && previewUrl.includes('drive.google.com/file/d/');
                                                                    const fileIsImage = previewUrl && isImage(file) && !isGoogleDriveViewLink;
                                                                    const fileIsVideo = previewUrl && isVideo(file) && !isGoogleDriveViewLink;

                                                                    return (
                                                                        <button
                                                                            key={idx}
                                                                            onClick={(e) => { e.stopPropagation(); setActiveFileIndex(idx); }}
                                                                            className={`relative shrink-0 flex flex-col items-center justify-center w-[54px] h-[60px] rounded-[12px] overflow-hidden transition-all snap-center ${isActive
                                                                                ? 'bg-[#3b82f6]/10 border border-[#3b82f6] shadow-[0_0_15px_rgba(59,130,246,0.1)] text-[#3b82f6]'
                                                                                : 'bg-[#1a1c23] hover:bg-[#22252e] border border-transparent text-zinc-500'
                                                                                }`}
                                                                        >
                                                                            {fileIsImage ? (
                                                                                <div className="absolute inset-0 w-full h-full">
                                                                                    <CredentialedPreviewImage
                                                                                        src={previewUrl}
                                                                                        alt={fileName}
                                                                                        className="h-full w-full object-cover opacity-80"
                                                                                        loading="lazy"
                                                                                        decoding="async"
                                                                                        needsTransferAccess={needsCredentialedPreview}
                                                                                        isTransferOwner={isTransferOwner}
                                                                                        onTransferAccessLost={onTransferAccessLost}
                                                                                    />
                                                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                                                                                </div>
                                                                            ) : (fileIsVideo && file.thumbnailUrl) ? (
                                                                                <div className="absolute inset-0 w-full h-full">
                                                                                    <CredentialedPreviewImage
                                                                                        src={file.thumbnailUrl}
                                                                                        alt={fileName}
                                                                                        className="h-full w-full object-cover opacity-80"
                                                                                        loading="lazy"
                                                                                        decoding="async"
                                                                                        needsTransferAccess={needsCredentialedPreview}
                                                                                        isTransferOwner={isTransferOwner}
                                                                                        onTransferAccessLost={onTransferAccessLost}
                                                                                    />
                                                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                                                                                </div>
                                                                            ) : isGoogleDriveLink(file, isDriveTransfer) ? (
                                                                                <HardDrive className="w-6 h-6 text-emerald-400 opacity-80" />
                                                                            ) : file._isFolder ? (
                                                                                <Folder className="w-6 h-6 text-blue-400 opacity-80" />
                                                                            ) : (isPdf(file) || isDoc(file) || isExcel(file) || isMarkdown(file) || isPpt(file)) ? (
                                                                                <FileText className="w-5 h-5" />
                                                                            ) : isAudio(file) ? (
                                                                                <Music className="w-5 h-5 text-emerald-400" />
                                                                            ) : (
                                                                                <LucideFile className="w-5 h-5" />
                                                                            )}

                                                                            {(fileIsImage || fileIsVideo) ? (
                                                                                <span className="text-[10px] font-bold tracking-wider absolute bottom-2 z-10 text-white drop-shadow-md">
                                                                                    {extension.substring(0, 4)}
                                                                                </span>
                                                                            ) : (
                                                                                <span className="text-[10px] font-bold tracking-wider relative z-10">
                                                                                    {isGoogleDriveLink(file, isDriveTransfer) ? "DRIVE" : file._isFolder ? "FOLDER" : extension.substring(0, 4)}
                                                                                </span>
                                                                            )}
                                                                        </button>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Footer */}
                                                {(!isCompactUi || !isDocumentFullscreen) && (
                                                    <div className="shrink-0 sm:border-t border-white/5 bg-[#101217] sm:bg-[#212329] px-4 pt-3 pb-10 sm:py-3 sm:pb-3 flex items-center justify-between z-20">
                                                        <div className="flex items-center gap-1.5 text-zinc-400">
                                                            <Cloud className="w-4 h-4 hidden sm:block opacity-70" />
                                                            <svg className="w-4 h-4 sm:hidden opacity-70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" /></svg>
                                                            <span className="text-[12px] sm:text-[13px] font-semibold text-zinc-400 tracking-wide">
                                                                Total: <span className="text-white">{formatBytes(finalSize)}</span>
                                                            </span>
                                                        </div>

                                                        <div className="flex gap-3">
                                                            {transferId && (
                                                                <button
                                                                    type="button"
                                                                    onClick={async () => {
                                                                        if (onDownload) {
                                                                            if (displayFiles.length > 1) {
                                                                                handleDownloadClick(null);
                                                                            } else {
                                                                                handleDownloadClick(activeFile?.key);
                                                                            }
                                                                        } else {
                                                                            const targetToDownload = activeFile || displayFiles[0];
                                                                            const fileKey = pickSingleItemDownloadKey(targetToDownload);
                                                                            const fileName = targetToDownload?.name || targetToDownload?.fileName || '';

                                                                            setIsPreparing(true);
                                                                            try {
                                                                                const { downloadToDisk } = await import('../services/downloadToDisk');

                                                                                // Download single file
                                                                                if (displayFiles.length === 1 && !(activeFile || displayFiles[0])?._isFolder) {
                                                                                    if (hasFolder && fileKey) {
                                                                                        // File lives inside a folder — preserve folder structure in ZIP
                                                                                        const singleZipUrl = buildDownloadApiUrl(
                                                                                `/api/download/download-single-zip/${encodeURIComponent(transferId)}`,
                                                                                { key: fileKey }
                                                                            );
                                                                                        await downloadToDisk({ url: singleZipUrl, fileName: (fileName.split('/')[0] || 'download') + '.zip' });
                                                                                    } else {
                                                                                        // Plain file — direct signed URL
                                                                                        const response = await fetch(
                                                                                    buildDownloadApiUrl(`/api/download/${encodeURIComponent(transferId)}`, { key: fileKey }),
                                                                                    authToken ? { headers: { Authorization: `Bearer ${authToken}` } } : {}
                                                                                );
                                                                                        const data = await response.json();

                                                                                        let finalFileName = fileName;
                                                                                        let targetUrl = null;
                                                                                        if (data.status) {
                                                                                            const targetFile = data.files?.find(f => f.objectKey === fileKey || f.key === fileKey);
                                                                                            finalFileName = targetFile?.fileName || fileName;
                                                                                            targetUrl = resolvePreviewDownloadUrl(targetFile, targetToDownload, fileKey, finalFileName, transferId);
                                                                                        } else {
                                                                                            targetUrl = resolvePreviewDownloadUrl(null, targetToDownload, fileKey, fileName, transferId);
                                                                                        }

                                                                                        if (targetUrl) {
                                                                                            await downloadToDisk({
                                                                                        url: targetUrl,
                                                                                        fileName: finalFileName,
                                                                                        transferId,
                                                                                        objectKey: fileKey,
                                                                                        key: fileKey,
                                                                                    });
                                                                                        } else {
                                                                                            console.error("No valid URL found for download");
                                                                                        }
                                                                                    }
                                                                                }
                                                                                // Download all (ZIP)
                                                                                else {

                                                                                    const urlResponse = await fetch(`${BASE_URL}/api/download/download-urls-for-zip/${transferId}`, { credentials: 'include', headers: authToken ? { Authorization: `Bearer ${authToken}` } : {} });
                                                                                    const data = await urlResponse.json();
                                                                                    if (data.status && data.files) {
                                                                                        const { downloadZipClientSide } = await import('../services/downloadZipClientSide');
                                                                                        downloadZipClientSide(data.files, `sendbycloud-${transferId}.zip`).catch(err => console.error("Zip download failed:", err));
                                                                                    }
                                                                                }
                                                                            } catch (err) {
                                                                                console.error("Failed to download native file:", err);
                                                                            } finally {
                                                                                setIsPreparing(false);
                                                                            }
                                                                        }
                                                                    }}
                                                                    disabled={isPreparing || isDownloadAble}
                                                                    className="flex h-9 sm:h-9 items-center justify-center gap-1.5 shrink-0 rounded-lg sm:rounded-[10px] bg-[#4f6dff] hover:bg-[#435fdf] px-4 sm:px-5 text-[12px] sm:text-[13px] font-bold text-white shadow-lg shadow-[#4f6dff]/20 transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                                                >
                                                                    {isPreparing ? (
                                                                        <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                                                    ) : (
                                                                        <DownloadCloud className="h-3.5 w-3.5" />
                                                                    )}
                                                                    {isDownloadAble ? 'Restricted' : (displayFiles.length === 1 ? 'Download' : 'Download All')}
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        )}

                                    </motion.div>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
            {mediaContainer && !isPrerenderSsr() && createPortal(
                <AnimatePresence mode="wait">
                    {isOpen && (
                        <motion.div
                            key={activeFileIndex}
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 1.02 }}
                            transition={{ duration: 0.2 }}
                            className="w-full h-full flex flex-col items-center justify-center"
                        >
                            {activeImageData ? (
                                <div
                                    className="w-full h-full relative flex items-center justify-center overflow-hidden group rounded-xl cursor-pointer"
                                    onClick={handleDocumentFullscreen}
                                    onContextMenu={(e) => { if (isDownloadAble) e.preventDefault(); }}
                                    onTouchStart={onTouchStart}
                                    onTouchMove={onTouchMove}
                                    onTouchEnd={onTouchEnd}
                                >
                                    <CredentialedPreviewImage
                                        src={activeImageData}
                                        alt="Preview"
                                        className="max-w-full max-h-full w-auto object-contain select-none"
                                        style={isDownloadAble ? { pointerEvents: 'none' } : { pointerEvents: 'auto' }}
                                        onDragStart={(e) => { if (isDownloadAble) e.preventDefault(); }}
                                        needsTransferAccess={needsCredentialedPreview}
                                        isTransferOwner={isTransferOwner}
                                        onTransferAccessLost={onTransferAccessLost}
                                    />
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDocumentFullscreen();
                                        }}
                                        className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-xl bg-black/60 hover:bg-black/80 text-white/70 hover:text-white transition-all active:scale-90 border border-white/10 shadow-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 backdrop-blur-sm z-50"
                                        title={isDocumentFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                                    >
                                        {isDocumentFullscreen ? (
                                            <Minimize2 className="h-5 w-5" />
                                        ) : (
                                            <Maximize2 className="h-5 w-5" />
                                        )}
                                    </button>
                                </div>
                            ) : (activePdfData || activeDocData || activeExcelData || activeMdData || activeIsPowerPoint) ? (
                                <div
                                    className="w-full h-full relative flex flex-col bg-[#14161c] overflow-hidden"
                                >
                                    <div className="flex-1 w-full min-h-0 bg-[#14161c] relative flex flex-col items-center justify-center">
                                        {activePdfData ? (
                                            (isDownloadAble || (typeof window !== 'undefined' && (window.innerWidth <= 1024 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)))) ? (
                                                <SecurePdfViewer
                                                    url={activePdfData}
                                                    isFullscreen={isDocumentFullscreen}
                                                    onFullscreen={handleDocumentFullscreen}
                                                    onTransferAccessLost={onTransferAccessLost}
                                                />
                                            ) : (
                                                <PdfViewer url={activePdfData} isDocumentFullscreen={isDocumentFullscreen} onTransferAccessLost={onTransferAccessLost} />
                                            )
                                        ) : activeIsPowerPoint ? (
                                            <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-zinc-900 text-white rounded-xl">
                                                <FileText className="w-12 h-12 text-blue-500 mb-4 opacity-90" />
                                                <h3 className="text-[14px] font-bold mb-2">PowerPoint presentation</h3>
                                                <p className="text-[11px] text-zinc-400 text-center max-w-[320px] mb-3">
                                                    Preview is currently unavailable for this file type.
                                                </p>
                                                <p className="text-[12px] text-white/80 font-semibold mb-1 truncate max-w-[90%]">
                                                    {getBaseName(activeFile?.name || activeFile?.fileName || 'Presentation')}
                                                </p>
                                                {activeFile?.size ? (
                                                    <p className="text-[11px] text-zinc-500 mb-4">{formatBytes(activeFile.size)}</p>
                                                ) : null}
                                                {transferId && !isDownloadAble && status !== 'destroyed' ? (
                                                    <button
                                                        type="button"
                                                        disabled={isPreparing}
                                                        onClick={async () => {
                                                            const fileKey = pickSingleItemDownloadKey(activeFile);
                                                            if (onDownload) {
                                                                handleDownloadClick(fileKey);
                                                                return;
                                                            }
                                                            if (!fileKey) return;
                                                            setIsPreparing(true);
                                                            try {
                                                                const { downloadToDisk } = await import('../services/downloadToDisk');
                                                                const fileName = activeFile?.name || activeFile?.fileName || 'presentation.pptx';
                                                                const targetUrl = resolvePreviewDownloadUrl(
                                                                    activeFile,
                                                                    activeFile,
                                                                    fileKey,
                                                                    fileName,
                                                                    transferId,
                                                                );
                                                                if (targetUrl) {
                                                                    await downloadToDisk({
                                                                        url: targetUrl,
                                                                        fileName,
                                                                        transferId,
                                                                        objectKey: fileKey,
                                                                        key: fileKey,
                                                                    });
                                                                }
                                                            } catch (err) {
                                                                console.error('PowerPoint download failed:', err);
                                                            } finally {
                                                                setIsPreparing(false);
                                                            }
                                                        }}
                                                        className="h-[40px] px-5 rounded-[12px] bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] transition-colors text-white text-[13px] font-[800] flex items-center gap-2 disabled:opacity-50"
                                                    >
                                                        <Download className="w-4 h-4" />
                                                        Download
                                                    </button>
                                                ) : null}
                                            </div>
                                        ) : activeDocData ? (
                                            <DocxViewer url={activeDocData} onTransferAccessLost={onTransferAccessLost} />
                                        ) : activeExcelData ? (
                                            <ExcelViewer
                                                url={activeExcelData}
                                                fileName={activeFile?.name || activeFile?.fileName || ''}
                                                onTransferAccessLost={onTransferAccessLost}
                                            />
                                        ) : (
                                            <MarkdownViewer url={activeMdData} onTransferAccessLost={onTransferAccessLost} />
                                        )}
                                    </div>
                                    {!(activePdfData && (isDownloadAble || (typeof window !== 'undefined' && (window.innerWidth <= 1024 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))))) && (
                                        <div className="h-12 w-full bg-[#1c1e24] border-t border-white/5 flex items-center justify-end px-4 shrink-0">
                                            <button
                                                type="button"
                                                onClick={handleDocumentFullscreen}
                                                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 text-white transition-all active:scale-90 border border-white/5 shadow-md cursor-pointer"
                                                title={isDocumentFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                                            >
                                                {isDocumentFullscreen ? (
                                                    <Minimize2 className="h-4 w-4" />
                                                ) : (
                                                    <Maximize2 className="h-4 w-4" />
                                                )}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ) : activeAudioData ? (
                                <div className="w-full flex items-center justify-center">
                                    <AudioPlayer
                                        key={`audio-${activeFileIndex}-${activeAudioData}`}
                                        src={activeAudioData}
                                        title={getBaseName(activeFile?.name || activeFile?.fileName)}
                                        size={activeFile?.size}
                                        file={activeFile}
                                        onTransferAccessLost={onTransferAccessLost}
                                    />
                                </div>
                            ) : activeVideoData ? (
                                (isAwaitingVideoTranscode(activeFile, uploadType, isDownloadAble) && isDownloadAble) ? (
                                    <div className="w-full h-full flex flex-col items-center justify-center bg-[#1c1d21] text-white space-y-4">
                                        <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
                                        <h3 className="text-lg font-bold">Your video is processing</h3>
                                        <p className="text-sm text-gray-400 text-center max-w-sm">
                                            Transcoding is underway. The file remains available for download throughout the process.
                                        </p>
                                        {(activeFile?.transcodeProgress > 0) && (
                                            <div className="text-blue-400 font-bold text-xl mt-2">
                                                {activeFile.transcodeProgress}%
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center min-h-0 bg-[#1c1d21]">
                                        <div
                                            className="relative w-full overflow-hidden bg-transparent"
                                            style={isCompactUi ? { height: `calc(100vw / ${videoAspect})`, maxHeight: '100%' } : { height: '100%' }}
                                        >
                                            <VideoPlayer
                                                key={`video-${getVideoPlaybackCacheKey(activeFile, activeFileIndex, transferId)}`}
                                                src={activeVideoData.url}
                                                playbackCacheKey={getVideoPlaybackCacheKey(activeFile, activeFileIndex, transferId)}
                                                title={getBaseName(activeVideoData.title || activeFile?.name || activeFile?.fileName)}
                                                resolution={activeVideoData.resolution}
                                                qualities={activeVideoData.qualities}
                                                poster={activeVideoData.poster}
                                                fileSize={activeFile?.size}
                                                autoFullscreenOnRotate={displayFiles.length === 1}
                                                fullBleed={isCompactUi && isLandscape}
                                                onClose={isCompactUi ? handleClose : undefined}
                                                onTransferAccessLost={onTransferAccessLost}
                                                onVideoReady={(width, height) => {
                                                    if (width > 0 && height > 0) {
                                                        setVideoAspect(width / height);
                                                    }
                                                }}
                                            />
                                        </div>
                                    </div>
                                )
                            ) : (
                                <div className="flex flex-col items-center justify-center">
                                    <div className={`w-24 h-24 sm:w-28 sm:h-28 rounded-[24px] flex items-center justify-center mb-6 shadow-xl border ${status === 'destroyed' ? 'bg-red-500/10 border-red-500/20' : 'bg-[#1a1c23] sm:bg-[#323642] border-white/5'}`}>
                                        {isGoogleDriveLink(activeFile, isDriveTransfer) ? (
                                            <HardDrive className={`w-12 h-12 sm:w-14 sm:h-14 opacity-80 ${status === 'destroyed' ? '!text-red-500' : 'text-emerald-400'}`} />
                                        ) : activeFile?._isFolder ? (
                                            <Folder className={`w-12 h-12 sm:w-14 sm:h-14 opacity-80 ${status === 'destroyed' ? '!text-red-500' : 'text-blue-400'}`} />
                                        ) : ['heic', 'heif'].includes((activeFile?.name || activeFile?.fileName || '').split('.').pop().toLowerCase()) ? (
                                            <Loader2 className="w-10 h-10 sm:w-12 sm:h-12 text-pink-500 animate-spin" />
                                        ) : (
                                            <FileIcon type={activeFile?.type} name={activeFile?.name || activeFile?.fileName} className={`w-10 h-10 sm:w-12 sm:h-12 ${status === 'destroyed' ? '!text-red-500' : ''}`} />
                                        )}
                                    </div>
                                    <div className="mb-2 text-center max-w-[200px] sm:max-w-md flex justify-center w-full">
                                        <FilePath
                                            path={activeFile?.name || activeFile?.fileName}
                                            isFolder={activeFile?._isFolder}
                                            isDrive={isDriveTransfer || isGoogleDriveLink(activeFile)}
                                            className="flex items-center gap-1.5 truncate text-lg sm:text-xl font-bold text-white"
                                        />
                                    </div>
                                    <p className={`font-medium text-sm sm:text-base mt-1 ${status === 'destroyed' && !activeFile?._isFolder ? 'text-red-500' : 'text-zinc-500'}`}>
                                        {activeFile?._isFolder ?
                                            `${activeFile.fileCount || activeFile.files?.length || 0} ${(activeFile.fileCount === 1 || activeFile.files?.length === 1) ? 'file' : 'files'}`
                                            : status === 'destroyed' ?
                                                "Preview unavailable for destroyed transfers"
                                                : isGoogleDriveLink(activeFile, isDriveTransfer) ?
                                                    "Preview unavailable for Google Drive links"
                                                    : ['heic', 'heif'].includes((activeFile?.name || activeFile?.fileName || '').split('.').pop().toLowerCase()) ?
                                                        "Generating preview..."
                                                        : 'Preview unavailable for this file type'
                                        }
                                    </p>
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>,
                mediaContainer
            )}
        </>
    );
};

export default PreviewModal;
