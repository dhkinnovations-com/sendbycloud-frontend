import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import { Loader2 } from 'lucide-react';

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
    const [html, setHtml] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchContent = async () => {
            try {
                const response = await fetch(url);
                const arrayBuffer = await response.arrayBuffer();
                const workbook = XLSX.read(arrayBuffer, { type: 'array' });
                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];
                const htmlStr = XLSX.utils.sheet_to_html(worksheet);
                setHtml(htmlStr);
            } catch (error) {
                console.error("Failed to load excel:", error);
                setHtml("<p>Failed to load spreadsheet preview.</p>");
            } finally {
                setLoading(false);
            }
        };
        fetchContent();
    }, [url]);

    if (loading) {
        return (
            <div className="w-full h-full flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="w-full h-full bg-white dark:bg-[#1a1c23] rounded-xl overflow-auto p-4 text-black dark:text-white">
            <style>{`
                .excel-preview table { border-collapse: collapse; width: 100%; color: inherit; }
                .excel-preview th, .excel-preview td { border: 1px solid #3f3f46; padding: 4px 8px; }
            `}</style>
            <div className="excel-preview" dangerouslySetInnerHTML={{ __html: html }} />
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
