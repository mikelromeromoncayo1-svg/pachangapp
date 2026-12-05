import React, { useState, useEffect, useRef } from 'react';
import { X, ZoomIn, Check, RotateCcw, ShieldAlert } from 'lucide-react';
import { checkCanvasForExplicitContent } from '../utils/moderation';

interface AvatarCropModalProps {
  isOpen: boolean;
  imageSrc: string | null;
  onClose: () => void;
  onCrop: (croppedDataUrl: string) => void;
}

const CROP_SIZE = 240;
const OUTPUT_SIZE = 320;

export const AvatarCropModal: React.FC<AvatarCropModalProps> = ({
  isOpen,
  imageSrc,
  onClose,
  onCrop,
}) => {
  const [imgSize, setImgSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [moderationError, setModerationError] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    if (!isOpen || !imageSrc) return;
    setModerationError(null);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgSize({ w: img.naturalWidth, h: img.naturalHeight });
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    img.src = imageSrc;
  }, [isOpen, imageSrc]);

  if (!isOpen || !imageSrc) return null;

  const baseScale = imgSize ? Math.max(CROP_SIZE / imgSize.w, CROP_SIZE / imgSize.h) : 1;
  const totalScale = baseScale * zoom;

  const clampOffset = (nx: number, ny: number, z: number) => {
    if (!imgSize) return { x: 0, y: 0 };
    const s = baseScale * z;
    const maxOffsetX = Math.max(0, (imgSize.w * s - CROP_SIZE) / 2);
    const maxOffsetY = Math.max(0, (imgSize.h * s - CROP_SIZE) / 2);
    return {
      x: Math.min(maxOffsetX, Math.max(-maxOffsetX, nx)),
      y: Math.min(maxOffsetY, Math.max(-maxOffsetY, ny)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset(clampOffset(dragStartRef.current.ox + dx, dragStartRef.current.oy + dy, zoom));
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const handleZoomChange = (newZoom: number) => {
    setZoom(newZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, newZoom));
  };

  const handleApply = () => {
    const img = imgRef.current;
    if (!img || !imgSize) return;

    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ratio = OUTPUT_SIZE / CROP_SIZE;
    const drawW = imgSize.w * totalScale * ratio;
    const drawH = imgSize.h * totalScale * ratio;
    const drawX = OUTPUT_SIZE / 2 + offset.x * ratio - drawW / 2;
    const drawY = OUTPUT_SIZE / 2 + offset.y * ratio - drawH / 2;

    ctx.fillStyle = '#090b0e';
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    const check = checkCanvasForExplicitContent(canvas);
    if (!check.safe) {
      setModerationError(check.reason || 'Imagen no permitida.');
      return;
    }

    onCrop(canvas.toDataURL('image/jpeg', 0.85));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0c0f14] border border-zinc-800 rounded-3xl w-full max-w-sm p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-2.5 border-b border-zinc-800">
          <h3 className="text-sm font-black uppercase tracking-wider text-white m-0">
            Ajustar y recortar foto
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[11px] text-zinc-400 text-center m-0">
          Arrastra la foto para centrarla y ajusta el zoom
        </p>

        {/* Área interactiva de recorte */}
        <div className="flex justify-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: CROP_SIZE, height: CROP_SIZE }}
            className="relative rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800 touch-none cursor-grab active:cursor-grabbing select-none flex items-center justify-center"
          >
            {imgSize && (
              <img
                src={imageSrc}
                alt="Recorte"
                draggable={false}
                style={{
                  width: imgSize.w * totalScale,
                  height: imgSize.h * totalScale,
                  maxWidth: 'none',
                  transform: `translate(${offset.x}px, ${offset.y}px)`,
                }}
                className="pointer-events-none select-none"
              />
            )}
            {/* Guía circular */}
            <div className="absolute inset-0 pointer-events-none rounded-full ring-2 ring-[var(--accent)] shadow-[0_0_0_9999px_rgba(9,11,14,0.55)]" />
          </div>
        </div>

        {/* Control de Zoom */}
        <div className="flex items-center gap-2.5 px-1">
          <ZoomIn className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => handleZoomChange(Number(e.target.value))}
            className="flex-1 accent-[var(--accent)] cursor-pointer"
          />
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
            className="p-1.5 rounded-lg bg-zinc-800 text-zinc-300 hover:text-white cursor-pointer"
            title="Centrar"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {moderationError ? (
          <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-[11px] font-bold flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{moderationError}</span>
          </div>
        ) : (
          <p className="text-[10px] text-zinc-500 text-center m-0">
            Solo fotos aptas para todos los públicos (sin contenido +18 u ofensivo).
          </p>
        )}

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="w-1/2 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="w-1/2 py-2.5 rounded-xl bg-[var(--accent)] hover:brightness-110 text-black text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>Aplicar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
