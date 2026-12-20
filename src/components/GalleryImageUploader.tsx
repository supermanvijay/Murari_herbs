import { useRef, useState } from 'react';
import { GripVertical, ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { supabaseAuthFetch } from '../lib/supabaseAuth';

const MAX_DIMENSION = 1200;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

async function compressImageForUpload(
  file: File
): Promise<{ dataBase64: string; contentType: string }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Selected photo is too large. Please pick a photo under 10 MB.');
  }

  if (file.type === 'image/gif' || file.size <= 350 * 1024) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read the selected image.'));
      reader.readAsDataURL(file);
    });
    const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    return { dataBase64: base64, contentType: file.type };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to load the selected photo.'));
      el.src = objectUrl;
    });

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
      if (width >= height) {
        height = Math.round((height * MAX_DIMENSION) / width);
        width = MAX_DIMENSION;
      } else {
        width = Math.round((width * MAX_DIMENSION) / height);
        height = MAX_DIMENSION;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Unable to process the selected image.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const dataUrl = canvas.toDataURL(outputType, 0.84);
    const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    return { dataBase64: base64, contentType: outputType };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function uploadSingleFile(
  file: File,
  folder: 'products' | 'campaigns'
): Promise<string> {
  const { dataBase64, contentType } = await compressImageForUpload(file);
  const res = await supabaseAuthFetch('/api/admin/upload-image', {
    method: 'POST',
    body: JSON.stringify({ dataBase64, contentType, folder }),
  });
  const data = await res.json();
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Could not upload photo. Please try again.');
  }
  return String(data.url);
}

interface GalleryImageUploaderProps {
  label: string;
  value: string;
  folder: 'products' | 'campaigns';
  onChange: (url: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

export function GalleryImageUploader({
  label,
  value,
  folder,
  onChange,
  onUploadingChange,
}: GalleryImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setBusy = (busy: boolean) => {
    setUploading(busy);
    onUploadingChange?.(busy);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setBusy(true);
    try {
      const url = await uploadSingleFile(file, folder);
      onChange(url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Photo upload failed. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <label className="block font-semibold text-[#222222]">{label}</label>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="sr-only"
        aria-label={label}
      />
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 bg-[#FAFAFA] border border-[#E5E5E5]">
        <div className="w-20 h-20 bg-white border border-[#E5E5E5] flex items-center justify-center overflow-hidden shrink-0">
          {value ? (
            <img
              src={value}
              alt="Selected preview"
              className="w-full h-full object-cover"
            />
          ) : (
            <ImagePlus className="w-6 h-6 text-[#AAAAAA]" strokeWidth={1.6} aria-hidden="true" />
          )}
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#17795E] hover:bg-[#125E49] text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {uploading ? 'Uploading...' : value ? 'Change Photo' : 'Upload from Gallery'}
              </span>
            </button>
            {value && !uploading && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setError(null);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-2 border border-[#E5E5E5] bg-white hover:border-red-300 hover:text-red-700 text-[#555555] text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            )}
          </div>
          <p className="text-[11px] text-[#777777]">
            Choose a photo directly from your gallery. Syncs live across all phones via Supabase Storage.
          </p>
        </div>
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          if (error) setError(null);
        }}
        placeholder="Uploaded photo link appears here (or paste an https:// image link)"
        className="w-full h-9 px-3 bg-white border border-[#E5E5E5] text-[11px] text-[#555555] focus:outline-none focus:border-[#17795E]"
      />
      {error && (
        <p role="alert" className="text-[11px] font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

interface MultiGalleryImageUploaderProps {
  label: string;
  images: string[];
  folder: 'products' | 'campaigns';
  onChange: (images: string[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

export function MultiGalleryImageUploader({
  label,
  images,
  folder,
  onChange,
  onUploadingChange,
}: MultiGalleryImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [urlInput, setUrlInput] = useState('');

  const setBusy = (busy: boolean) => {
    setUploading(busy);
    onUploadingChange?.(busy);
  };

  const handleFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (fileList.length === 0) return;

    setError(null);
    setBusy(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of fileList.slice(0, 6)) {
        const url = await uploadSingleFile(file, folder);
        uploadedUrls.push(url);
      }
      onChange([...images, ...uploadedUrls]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Photo upload failed. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
  };

  const handleDrop = (targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      return;
    }
    const next = [...images];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(targetIndex, 0, moved);
    onChange(next);
    setDragIndex(null);
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('/src/assets/images/')) {
      setError('Please enter a valid https:// image link.');
      return;
    }
    setError(null);
    onChange([...images, trimmed]);
    setUrlInput('');
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block font-semibold text-[#222222]">{label}</label>
        <span className="text-[11px] text-[#777777]">
          {images.length > 1
            ? 'Drag photos to reorder (first photo is main thumbnail)'
            : 'Upload one or multiple photos directly from your gallery'}
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFilesChange}
        className="sr-only"
        aria-label={label}
      />

      <div className="p-3 bg-[#FAFAFA] border border-[#E5E5E5] space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#17795E] hover:bg-[#125E49] text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {uploading
                ? 'Uploading...'
                : images.length > 0
                ? 'Add More from Gallery'
                : 'Upload from Gallery'}
            </span>
          </button>
        </div>

        {images.length > 0 ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {images.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(idx)}
                onDragEnd={() => setDragIndex(null)}
                className={`relative group bg-white border overflow-hidden cursor-move ${
                  dragIndex === idx
                    ? 'border-[#17795E] opacity-70'
                    : idx === 0
                    ? 'border-[#17795E]'
                    : 'border-[#E5E5E5]'
                }`}
              >
                <img
                  src={url}
                  alt={`Product photo ${idx + 1}`}
                  className="w-full aspect-square object-cover"
                />
                {idx === 0 && (
                  <span className="absolute top-1 left-1 bg-[#17795E] text-white text-[9px] font-bold uppercase px-1.5 py-0.5">
                    Main
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 left-1 bg-white/90 text-[#555555] p-0.5 border border-[#EAEAEA]"
                >
                  <GripVertical className="w-3 h-3" />
                </span>
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  aria-label={`Remove photo ${idx + 1}`}
                  className="absolute top-1 right-1 bg-white/95 hover:bg-red-600 hover:text-white text-[#555555] p-1 border border-[#EAEAEA] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-[#777777] py-2">
            <ImagePlus className="w-4 h-4 text-[#AAAAAA]" aria-hidden="true" />
            <span>No photos selected yet.</span>
          </div>
        )}

        <div className="flex gap-2">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Or paste an https:// image link"
            className="flex-1 h-9 px-3 bg-white border border-[#E5E5E5] text-[11px] focus:outline-none focus:border-[#17795E]"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="px-3 h-9 border border-[#E5E5E5] bg-white hover:border-[#17795E] text-[11px] font-bold uppercase cursor-pointer"
          >
            Add
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-[11px] font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
