import React, { useEffect, useRef, useState } from 'react';
import { X, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import Button from '../ui/Button';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export default function PdfPreviewModal({ isOpen, onClose, previewData }) {
  const canvasRef = useRef(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [renderError, setRenderError] = useState('');

  const allowedPages = previewData?.approvedPreviewPages || [];

  useEffect(() => {
    if (!isOpen || !previewData?.previewPdfUrl) {
      setPdfDoc(null);
      setPageIdx(0);
      setRenderError('');
      return;
    }

    let cancelled = false;
    const apiBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/api$/, '');
    const resolvedUrl = previewData.previewPdfUrl.startsWith('/')
      ? `${apiBase}${previewData.previewPdfUrl}`
      : previewData.previewPdfUrl;

    pdfjsLib
      .getDocument(resolvedUrl)
      .promise.then((doc) => {
        if (!cancelled) setPdfDoc(doc);
      })
      .catch(() => {
        if (!cancelled) setRenderError('Unable to load sample PDF preview.');
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, previewData]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current || allowedPages.length === 0) return;
    const targetPage = allowedPages[pageIdx] || 1;

    pdfDoc.getPage(targetPage).then((page) => {
      const viewport = page.getViewport({ scale: 1.25 });
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      page.render({ canvasContext: ctx, viewport });
    });
  }, [pdfDoc, pageIdx, allowedPages]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Course PDF Sample Preview"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-brand-border bg-brand-surface">
        <div className="flex items-center justify-between border-b border-brand-border px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-brand-gold" />
            <h2 className="text-base font-bold text-brand-text">
              Sample Preview — {previewData?.title || 'Course'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Preview"
            className="rounded-lg p-1.5 text-brand-muted hover:bg-brand-bg hover:text-brand-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {renderError && <p className="text-sm text-red-400">{renderError}</p>}

          {pdfDoc && allowedPages.length > 0 ? (
            <div className="flex flex-col items-center gap-4">
              <canvas ref={canvasRef} className="max-w-full rounded border border-brand-border" />
              <div className="flex items-center gap-3">
                <Button
                  variant="secondary"
                  disabled={pageIdx <= 0}
                  onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
                  className="px-3 py-1.5 text-xs"
                >
                  <ChevronLeft className="h-4 w-4" /> Prev
                </Button>
                <span className="text-xs text-brand-muted">
                  Sample Page {pageIdx + 1} of {allowedPages.length}
                </span>
                <Button
                  variant="secondary"
                  disabled={pageIdx >= allowedPages.length - 1}
                  onClick={() => setPageIdx((i) => Math.min(allowedPages.length - 1, i + 1))}
                  className="px-3 py-1.5 text-xs"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-brand-muted">
                Approved sample pages ({allowedPages.length ? allowedPages.join(', ') : 'None configured yet'}) • Total PDF length: {previewData?.pageCount || '—'} pages.
              </p>
              {previewData?.sampleTopics?.length > 0 && (
                <div className="rounded-lg border border-brand-border bg-brand-bg p-4">
                  <h3 className="mb-2 text-sm font-semibold text-brand-gold">
                    Included Sample Outline
                  </h3>
                  <ul className="space-y-1.5 text-sm text-brand-text">
                    {previewData.sampleTopics.map((topic, idx) => (
                      <li key={idx}>• {topic}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="text-xs text-brand-muted">
                Full PDF access is unlocked securely after purchase in your learning dashboard.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
