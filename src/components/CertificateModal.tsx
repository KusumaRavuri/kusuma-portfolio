import { useEffect, useState } from 'react';
import { ArrowUpRight, Download, FileWarning, X } from 'lucide-react';

export interface CertificatePreview {
  title: string;
  issuer?: string;
  url: string;
  label?: string;
}

interface CertificateModalProps {
  cert: CertificatePreview | null;
  onClose: () => void;
}

function isPdfUrl(url: string): boolean {
  const clean = url.split('?')[0]?.split('#')[0]?.toLowerCase() ?? '';
  return clean.endsWith('.pdf');
}

export function CertificateModal({ cert, onClose }: CertificateModalProps) {
  const [imageError, setImageError] = useState(false);
  const [pdfMissing, setPdfMissing] = useState(false);

  const certUrl = cert?.url ?? '';
  const isPdf = certUrl ? isPdfUrl(certUrl) : false;

  useEffect(() => {
    setImageError(false);
    setPdfMissing(false);
    if (!certUrl || !isPdf) return;

    let cancelled = false;
    fetch(certUrl, { method: 'HEAD' })
      .then((res) => {
        if (cancelled) return;
        const contentType = res.headers.get('content-type') ?? '';
        if (!res.ok || contentType.includes('text/html')) {
          setPdfMissing(true);
        }
      })
      .catch(() => {
        // Ignore network/CORS errors on external PDFs so the iframe can still try loading
      });

    return () => {
      cancelled = true;
    };
  }, [certUrl, isPdf]);

  if (!cert) return null;

  const expectedFile = cert.url.split('/').pop()?.split('?')[0] ?? 'certificate.pdf';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${cert.label ?? 'Certificate'}: ${cert.title}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050811]/86 p-4 md:p-6"
      onClick={onClose}
    >
      <div
        className="animate-fade-up flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#287BFF]/40 bg-[#070d1d] text-[#F5F7FF] shadow-[0_24px_80px_rgba(0,0,0,0.8)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 md:px-6">
          <div className="min-w-0">
            <p className="text-xs tracking-wide text-[#65C7FF]">
              {cert.label ?? 'Certificate'}
            </p>
            <h2 className="mt-0.5 truncate font-display text-lg font-semibold tracking-tight text-[#F5F7FF] md:text-xl">
              {cert.title}
            </h2>
            {cert.issuer && (
              <p className="mt-0.5 truncate text-xs text-[#F5F7FF]/60">{cert.issuer}</p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close certificate viewer"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 text-[#F5F7FF]/75 transition-colors hover:border-[#65C7FF]/50 hover:text-[#F5F7FF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Viewer body */}
        <div className="spatial-scroll flex min-h-[260px] flex-1 items-center justify-center overflow-auto bg-[#050811]/60 p-4 md:p-6">
          {isPdf && !pdfMissing ? (
            <iframe
              src={cert.url}
              title={cert.title}
              className="h-[64vh] w-full rounded-lg border border-white/10 bg-white"
            />
          ) : imageError || pdfMissing ? (
            <div className="flex max-w-md flex-col items-center gap-3 rounded-lg border border-white/10 bg-[#0B1224] px-6 py-8 text-center">
              <FileWarning className="h-6 w-6 text-[#65C7FF]" />
              <p className="text-sm font-medium text-[#F5F7FF]">
                Certificate file not added yet.
              </p>
              <p className="text-xs leading-relaxed text-[#F5F7FF]/65">
                Add <span className="font-mono text-[#65C7FF]">{expectedFile}</span> inside{' '}
                <span className="font-mono text-[#65C7FF]">public/certificates/</span> (or update{' '}
                <span className="font-mono text-[#65C7FF]">certificateUrl</span> in{' '}
                <span className="font-mono text-[#65C7FF]">src/data/portfolioData.ts</span>).
              </p>
            </div>
          ) : (
            <img
              src={cert.url}
              alt={`${cert.title} certificate`}
              onError={() => setImageError(true)}
              className="max-h-[64vh] w-auto max-w-full rounded-lg border border-white/10 object-contain"
            />
          )}
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-3.5 text-xs md:px-6">
          <p className="text-[#F5F7FF]/55">
            {isPdf
              ? 'If the PDF preview is blank on mobile, use Open in New Tab or Download.'
              : 'Press Escape or click outside to close.'}
          </p>
          <div className="flex items-center gap-2.5">
            <a
              href={cert.url}
              download
              className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 font-medium text-[#F5F7FF]/85 transition-colors hover:border-[#65C7FF]/50 hover:text-[#F5F7FF]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </a>
            <a
              href={cert.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-lg bg-[#287BFF] px-3.5 py-2 font-medium text-[#F5F7FF] transition-colors hover:bg-[#3f8aff]"
            >
              <span>Open in New Tab</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
