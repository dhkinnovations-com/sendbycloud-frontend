import sys

file = 'src/shared/components/PreviewModal.jsx'
with open(file, 'r', encoding='utf-8') as f:
    content = f.read()

return_start = content.find('return (\n        <AnimatePresence>')
return_end = content.rfind(');') + 2

if return_start == -1 or return_end == -1:
    print('Could not find return block')
    sys.exit(1)

compact_ui_start = content.find('{isLandscape && activeVideoData && displayFiles.length > 1 ? (')
compact_ui_end = content.find('</motion.div>\n                </div>\n            )}\n        </AnimatePresence>')

if compact_ui_start == -1 or compact_ui_end == -1:
    print('Could not find compactUi block')
    sys.exit(1)

mobile_block = content[compact_ui_start:compact_ui_end]

desktop_block = """                            {!isCompactUi ? (
                                <div className="flex flex-col w-[1100px] max-w-[95vw] h-[85vh] max-h-[900px] rounded-[22px] bg-[#26272d] border border-[#30313a] shadow-[0_50px_100px_-40px_rgba(0,0,0,.85)] overflow-hidden">
                                    {/* HEADER band */}
                                    <div className="flex items-center justify-between py-[14px] px-[20px] bg-[#26272d] border-b border-[#232329] shrink-0">
                                        <div className="flex items-center gap-[12px]">
                                            <button onClick={handleClose} className="w-[36px] h-[36px] rounded-full bg-[#0d0d0f] flex items-center justify-center text-white hover:bg-black transition-colors">
                                                <ChevronLeft className="w-5 h-5" />
                                            </button>
                                            <div className="text-[10px] tracking-[2.5px] font-[800] text-[#3B82F6] uppercase">
                                                PREVIEW TRANSFER &nbsp;·&nbsp; {displayFiles.length} FILES
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-[14px]">
                                            <div className="text-right">
                                                <div className="text-[16px] font-[800] text-white tracking-[-0.3px] truncate max-w-[200px] sm:max-w-[300px]">
                                                    {activeFile?.name || activeFile?.fileName}
                                                </div>
                                                <div className="text-[11.5px] text-[#9a9aa1] mt-[1px] font-[500] flex items-center justify-end gap-1">
                                                    <FilePath 
                                                        path={activeFile?.name || activeFile?.fileName} 
                                                        isFolder={activeFile?._isFolder}
                                                        isDrive={isDriveTransfer || isGoogleDriveLink(activeFile)}
                                                        className="flex items-center gap-1.5 truncate max-w-[150px]"
                                                    />
                                                    <span>· {formatBytes(activeFile?.size)}</span>
                                                    {activeVideoData?.resolution && <span>· {activeVideoData.resolution}</span>}
                                                </div>
                                            </div>
                                            {transferId && !isDownloadAble && (
                                                <button 
                                                    title="Download this file" 
                                                    onClick={() => {
                                                        const targetToDownload = activeFile || (displayFiles?.length === 1 ? displayFiles[0] : null);
                                                        if (onDownload) {
                                                            handleDownloadClick(targetToDownload?.key || targetToDownload?.objectKey);
                                                        } else {
                                                            setIsPreparing(true);
                                                            import('../services/downloadToDisk').then(({ downloadToDisk }) => {
                                                                const fileKey = targetToDownload?.key || targetToDownload?.objectKey;
                                                                const fileName = targetToDownload?.name || targetToDownload?.fileName || '';
                                                                fetch(`${BASE_URL}/api/download/download/${transferId}${password ? `?password=${encodeURIComponent(password)}` : ''}`)
                                                                    .then(res => res.json())
                                                                    .then(data => {
                                                                        if (data.status) {
                                                                            const targetFile = data.files?.find(f => f.objectKey === fileKey || f.key === fileKey);
                                                                            const targetUrl = targetFile?.url || (displayFiles?.length === 1 && displayFiles[0]?.url ? displayFiles[0].url : null);
                                                                            if (targetUrl) {
                                                                                const fullFileName = targetFile?.fileName || fileName;
                                                                                const baseName = fullFileName.includes('/') ? fullFileName.split('/').pop() : fullFileName;
                                                                                downloadToDisk({ url: targetUrl, fileName: baseName });
                                                                            }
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
                                                    {isPreparing ? <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" /> : <DownloadCloud className="w-[17px] h-[17px]" />}
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* BODY band */}
                                    <div className="flex gap-[1%] relative flex-1 min-h-0 bg-[#26272d] overflow-hidden" style={{ padding: '0 10px' }}>
                                        {/* file list sidebar */}
                                        {displayFiles.length > 1 && (
                                            <div className="flex-none w-[250px] border-r border-[#232329] rounded-[20px] bg-[#1F1F1F] relative overflow-hidden my-[10px]">
                                                <div className="absolute inset-0 overflow-y-auto no-scrollbar py-[14px] px-[12px] flex flex-col gap-[7px]">
                                                    {displayFiles.map((file, idx) => {
                                                        const isActive = idx === activeFileIndex;
                                                        const previewUrl = getPreviewUrl(file, true);
                                                        const fileIsImage = previewUrl && isImage(file);
                                                        const fileIsVideo = previewUrl && isVideo(file);

                                                        return (
                                                            <div 
                                                                key={idx} 
                                                                onClick={() => setActiveFileIndex(idx)}
                                                                className={`flex gap-[10px] items-center p-[5px] rounded-[9px] cursor-pointer transition-colors ${isActive ? 'bg-[#3a3a42]' : 'hover:bg-[#2a2a30]'}`}
                                                            >
                                                                <div className="flex-none relative w-[56px] h-[56px] rounded-[8px] overflow-hidden bg-black flex items-center justify-center">
                                                                    {fileIsImage ? (
                                                                        <img src={previewUrl} className="absolute inset-0 w-full h-full object-cover" />
                                                                    ) : fileIsVideo ? (
                                                                        <div className="absolute inset-0 w-full h-full pointer-events-none">
                                                                            <VideoThumbnail src={previewUrl} alt={file.name || file.fileName} onCapture={(dataUrl) => recordPoster(file, dataUrl)} />
                                                                        </div>
                                                                    ) : (
                                                                        <FileIcon type={file.type} name={file.name || file.fileName} className={`w-6 h-6 ${isActive ? 'text-white' : 'text-zinc-500'}`} />
                                                                    )}
                                                                </div>
                                                                <div className="min-w-0 flex-1">
                                                                    <div className={`text-[12px] truncate ${isActive ? 'font-[700] text-white' : 'font-[600] text-[#dcdce0]'}`}>
                                                                        {file.name || file.fileName}
                                                                    </div>
                                                                    <div className="text-[10px] text-[#8b8b92] mt-[1px] truncate">
                                                                        {isActive && fileIsVideo ? 'Now playing · ' : ''}{formatBytes(file.size)}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                        
                                        {/* video side / preview side */}
                                        <div className={`flex-1 min-w-0 p-[18px] flex items-stretch rounded-[20px] bg-[#191919] my-[10px] ${displayFiles.length <= 1 ? 'ml-0' : ''}`}>
                                            <div className="rounded-[14px] overflow-hidden bg-black w-full flex flex-col relative justify-center items-center">
                                                
                                        <AnimatePresence mode="wait">
                                            <motion.div
                                                key={activeFileIndex}
                                                initial={{ opacity: 0, scale: 0.98 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={{ opacity: 0, scale: 1.02 }}
                                                transition={{ duration: 0.2 }}
                                                className="w-full h-full flex flex-col items-center justify-center"
                                            >
                                                {activeImageData ? (
                                                    <img
                                                        src={activeImageData}
                                                        alt="Preview"
                                                        className="max-w-full max-h-full w-auto object-contain rounded-xl"
                                                    />
                                                ) : (activePdfData || activeDocData || activeExcelData || activeMdData) ? (
                                                    <div
                                                        ref={documentContainerRef}
                                                        className="w-full h-full relative flex flex-col bg-[#14161c] overflow-hidden"
                                                    >
                                                        <div className="flex-1 w-full min-h-0 bg-[#14161c] relative flex flex-col items-center justify-center">
                                                            {activePdfData ? (
                                                                <div className="relative w-full h-full overflow-hidden">
                                                                    <iframe
                                                                        key={isDocumentFullscreen ? 'fullscreen' : 'normal'}
                                                                        src={`${activePdfData}${isDocumentFullscreen ? '#pagemode=thumbs&view=FitH' : '#toolbar=0&view=FitH'}`}
                                                                        title="Document Preview"
                                                                        className="absolute inset-0 border-none bg-[#14161c]"
                                                                        style={{ width: 'calc(100% + 20px)', height: '100%', colorScheme: 'dark' }}
                                                                    />
                                                                </div>
                                                            ) : (isDocumentFullscreen && (activeDocData || activeExcelData || activeMdData) && isPublicUrl(activeDocData || activeExcelData || activeMdData)) ? (
                                                                <iframe
                                                                    key={isDocumentFullscreen ? 'fullscreen' : 'normal'}
                                                                    src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(activeDocData || activeExcelData || activeMdData)}`}
                                                                    title="Document Preview"
                                                                    className="w-full h-full border-none bg-white"
                                                                />
                                                            ) : activeDocData ? (
                                                                <DocxViewer url={activeDocData} />
                                                            ) : activeExcelData ? (
                                                                <ExcelViewer url={activeExcelData} />
                                                            ) : (
                                                                <MarkdownViewer url={activeMdData} />
                                                            )}
                                                        </div>
                                                        <div className="h-12 w-full bg-[#1c1e24] border-t border-white/5 flex items-center justify-between px-4 shrink-0">
                                                            <div className="flex items-center min-w-0 pr-4">
                                                                <FilePath 
                                                                    path={activeFile?.name || activeFile?.fileName} 
                                                                    isFolder={activeFile?._isFolder} 
                                                                    isDrive={isDriveTransfer || isGoogleDriveLink(activeFile)}
                                                                    className="flex items-center gap-1.5 truncate text-[12px] sm:text-[13px] text-zinc-400 font-semibold"
                                                                />
                                                            </div>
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
                                                    </div>
                                                ) : activeAudioData ? (
                                                    <div className="w-full flex items-center justify-center">
                                                        <AudioPlayer
                                                            src={activeAudioData}
                                                            title={activeFile?.name || activeFile?.fileName}
                                                            size={activeFile?.size}
                                                        />
                                                    </div>
                                                ) : activeVideoData ? (
                                                    <div className="w-full h-full flex items-center justify-center min-h-0 bg-black">
                                                        <div
                                                            className="relative w-full h-full overflow-hidden bg-transparent"
                                                        >
                                                            <VideoPlayer
                                                                src={activeVideoData.url}
                                                                title={activeVideoData.title}
                                                                resolution={activeVideoData.resolution}
                                                                qualities={activeVideoData.qualities}
                                                                poster={activeVideoData.poster}
                                                                autoFullscreenOnRotate={displayFiles.length === 1}
                                                                onClose={() => { }}
                                                                onVideoReady={(width, height) => {
                                                                    if (width > 0 && height > 0) {
                                                                        setVideoAspect(width / height);
                                                                    }
                                                                }}
                                                            />
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="flex flex-col items-center justify-center">
                                                        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-[24px] bg-[#1a1c23] sm:bg-[#323642] flex items-center justify-center mb-6 shadow-xl border border-white/5">
                                                            {isGoogleDriveLink(activeFile, isDriveTransfer) ? (
                                                                <HardDrive className="w-12 h-12 sm:w-14 sm:h-14 text-emerald-400 opacity-80" />
                                                            ) : activeFile?._isFolder ? (
                                                                <Folder className="w-12 h-12 sm:w-14 sm:h-14 text-blue-400 opacity-80" />
                                                            ) : (
                                                                <FileIcon type={activeFile?.type} name={activeFile?.name || activeFile?.fileName} className="w-10 h-10 sm:w-12 sm:h-12" />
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
                                                        <p className="text-zinc-500 font-medium text-sm sm:text-base mt-1">
                                                            {activeFile?._isFolder ?
                                                                `${activeFile.fileCount || activeFile.files?.length || 0} ${(activeFile.fileCount === 1 || activeFile.files?.length === 1) ? 'file' : 'files'}`
                                                            : isGoogleDriveLink(activeFile, isDriveTransfer) ?
                                                                "Preview unavailable for Google Drive links"
                                                            : 'Preview unavailable for this file type'
                                                            }
                                                        </p>
                                                    </div>
                                                )}
                                            </motion.div>
                                        </AnimatePresence>
                                                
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
                                                            setIsPreparing(true);
                                                            try {
                                                                const { downloadToDisk } = await import('../services/downloadToDisk');
            
                                                                // Download single file
                                                                if (displayFiles.length === 1 && !(activeFile || displayFiles[0])?._isFolder) {
                                                                    const targetToDownload = activeFile || displayFiles[0];
                                                                    const fileKey = targetToDownload?.key || targetToDownload?.objectKey;
                                                                    const fileName = targetToDownload?.name || targetToDownload?.fileName || '';
                                                                    const hasFolder = fileName.includes('/');
            
                                                                    if (hasFolder && fileKey) {
                                                                        // File lives inside a folder — preserve folder structure in ZIP
                                                                        const singleZipUrl = `${BASE_URL}/api/download/download-single-zip/${transferId}?key=${encodeURIComponent(fileKey)}${password ? `&password=${encodeURIComponent(password)}` : ''}`;
                                                                        await downloadToDisk({ url: singleZipUrl, fileName: (fileName.split('/')[0] || 'download') + '.zip' });
                                                                    } else {
                                                                        // Plain file — direct signed URL
                                                                        const response = await fetch(`${BASE_URL}/api/download/download/${transferId}${password ? `?password=${encodeURIComponent(password)}` : ''}`);
                                                                        const data = await response.json();
                                                                        if (data.status) {
                                                                            const targetFile = data.files?.find(f => f.objectKey === fileKey || f.key === fileKey);
                                                                            const targetUrl = targetFile?.url || targetToDownload?.url;
                                                                            if (targetUrl) {
                                                                                await downloadToDisk({ url: targetUrl, fileName: targetFile?.fileName || fileName });
                                                                            }
                                                                        }
                                                                    }
                                                                }
                                                                // Download all (ZIP)
                                                                else {
                                                                    const zipDownloadUrl = password
                                                                        ? `${BASE_URL}/api/download/download-zip/${transferId}?password=${encodeURIComponent(password)}`
                                                                        : `${BASE_URL}/api/download/download-zip/${transferId}`;
                                                                    await downloadToDisk({ url: zipDownloadUrl, fileName: `SendByCloud-${transferId}.zip` });
                                                                }
                                                            } catch (err) {
                                                                console.error("Failed to download native file:", err);
                                                            } finally {
                                                                setIsPreparing(false);
                                                            }
                                                        }
                                                    }}
                                                    disabled={isPreparing || isDownloadAble}
                                                    className="h-[44px] px-[24px] rounded-[13px] bg-[#3B82F6] hover:bg-blue-500 transition-colors text-white text-[14.5px] font-[800] flex items-center gap-[9px] shadow-[0_12px_26px_-8px_rgba(59,130,246,0.5)] disabled:opacity-50"
                                                >
                                                    {isPreparing ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <DownloadCloud className="w-[18px] h-[18px]" />}
                                                    {isDownloadAble ? 'Restricted' : (displayFiles.length === 1 ? 'Download' : 'Download All')}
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
""" + mobile_block + """
                                </motion.div>
                            )}"""

new_return_block = """return (
        <AnimatePresence>
            {isOpen && (
                <div className={`fixed inset-0 z-[100] flex items-center justify-center p-0 ${!isCompactUi ? 'bg-black/60 dark:bg-black/90 backdrop-blur-md' : ''}`}>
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
                    {/* Backdrop for desktop (click to close) */}
                    {!isCompactUi && (
                        <div onClick={handleClose} className="absolute inset-0 cursor-pointer" />
                    )}

                    {/* Modal Container */}
                    <motion.div
                        initial={!isCompactUi ? { opacity: 0, scale: 0.96, y: 8 } : { opacity: 1 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={!isCompactUi ? { opacity: 0, scale: 0.96, y: 8 } : { opacity: 1 }}
                        transition={{ type: 'spring', damping: 28, stiffness: 380 }}
                        className="relative z-10 flex items-center justify-center w-full h-full pointer-events-none"
                    >
                        <div className="pointer-events-auto flex items-center justify-center w-full h-full">
""" + desktop_block + """
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );"""

new_content = content[:return_start] + new_return_block + content[return_end:]

with open(file, 'w', encoding='utf-8') as f:
    f.write(new_content)
print('Successfully updated PreviewModal.jsx')
