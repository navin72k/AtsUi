import React from "react";

function DocumentViewerModal({ isOpen, url, fileName, subtitle, onClose, onDownload }) {
    if (!isOpen || !url) return null;

    const fileNameStr = (fileName || "").toLowerCase();
    const isDocxFile = fileNameStr.endsWith(".docx") || fileNameStr.endsWith(".doc");
    const isPreviewable = !isDocxFile;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden border border-slate-200">
                
                {/* Modal Header */}
                <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white">
                    <div className="flex flex-col max-w-[70%]">
                        <h3 className="text-sm font-semibold truncate leading-snug">{fileName}</h3>
                        {subtitle && <p className="text-[10px] text-slate-400 truncate">{subtitle}</p>}
                    </div>
                    
                    <div className="flex items-center gap-3">
                        {/* Download Action Button */}
                        <button
                            onClick={onDownload}
                            title="Download Document"
                            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all duration-150 cursor-pointer"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                        </button>
                        
                        {/* Close Window Button */}
                        <button
                            onClick={onClose}
                            title="Close Preview"
                            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all duration-150 cursor-pointer"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Content Area */}
                <div className="flex-1 bg-slate-100 p-2 relative flex items-center justify-center">
                    {isPreviewable ? (
                        <iframe
                            src={url}
                            title="Document Preview Viewer"
                            className="w-full h-full rounded border-0 bg-white shadow-inner"
                        />
                    ) : (
                        /* Word Document Fallback View */
                        <div className="text-center p-8 max-w-sm bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col items-center gap-4">
                            <div className="p-4 bg-blue-50 text-blue-600 rounded-full border border-blue-100">
                                <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                </svg>
                            </div>
                            <div>
                                <h4 className="text-sm font-bold text-slate-900">Word Document Preview Unavailable</h4>
                                <p className="text-xs text-slate-500 mt-1">Direct interactive browser rendering is only supported for PDF files.</p>
                            </div>
                            <button
                                onClick={onDownload}
                                className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg shadow-sm transition-all duration-150 cursor-pointer w-full"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                </svg>
                                <span>Download & Open File</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default DocumentViewerModal;