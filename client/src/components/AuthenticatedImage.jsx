import { useEffect, useState } from 'react';
import { ImageOff, Maximize2, X } from 'lucide-react';
import { fetchAttachmentBlobUrl } from '../services/complaintService';

export function AuthenticatedImage({ complaintId, attachment }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [failed, setFailed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl = null;

    async function load() {
      try {
        objectUrl = await fetchAttachmentBlobUrl(complaintId, attachment.id);
        if (active) {
          setBlobUrl(objectUrl);
        } else {
          URL.revokeObjectURL(objectUrl);
        }
      } catch {
        if (active) setFailed(true);
      }
    }

    load();
    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [complaintId, attachment.id]);

  if (failed) {
    return (
      <div className="flex h-32 flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-400">
        <ImageOff className="h-5 w-5 mb-1" />
        <span>Preview unavailable</span>
      </div>
    );
  }

  if (!blobUrl) {
    return <div className="h-32 rounded-lg bg-slate-100 animate-pulse" />;
  }

  return (
    <>
      <div className="group relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
        <img
          src={blobUrl}
          alt={attachment.fileName}
          className="h-32 w-full object-cover transition-transform group-hover:scale-105"
        />
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label={`View ${attachment.fileName}`}
          className="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-slate-900/60 via-transparent to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <span className="truncate text-[11px] font-medium text-white">
            {attachment.fileName}
          </span>
          <Maximize2 className="h-3.5 w-3.5 text-white shrink-0" />
        </button>
      </div>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] rounded-xl bg-white p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close image preview"
              className="absolute right-3 top-3 rounded-full bg-slate-900/70 p-1.5 text-white hover:bg-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={blobUrl}
              alt={attachment.fileName}
              className="max-h-[82vh] max-w-full rounded-lg object-contain"
            />
            <p className="px-2 py-1.5 text-xs text-slate-600">{attachment.fileName}</p>
          </div>
        </div>
      )}
    </>
  );
}
