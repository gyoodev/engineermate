'use client';

import React, { useRef, useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  PenTool,
  ArrowUpRight,
  Square,
  Type,
  RotateCcw,
  Upload,
  Check,
  Trash2,
  Download,
  Image as ImageIcon
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

type ToolType = 'pen' | 'arrow' | 'rect' | 'text';

interface SchematicMarkupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaveMarkup: (imageDataUrl: string) => void;
}

const COLORS = [
  { id: '#ef4444', label: 'Red' },
  { id: '#eab308', label: 'Yellow' },
  { id: '#3b82f6', label: 'Blue' },
  { id: '#22c55e', label: 'Green' },
  { id: '#a855f7', label: 'Purple' },
];

export function SchematicMarkupDialog({
  open,
  onOpenChange,
  onSaveMarkup,
}: SchematicMarkupDialogProps) {
  const ui = useUiText();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedTool, setSelectedTool] = useState<ToolType>('pen');
  const [selectedColor, setSelectedColor] = useState('#ef4444');
  const [lineWidth, setLineWidth] = useState(3);
  const [textInput, setTextInput] = useState('');
  const [hasImage, setHasImage] = useState(false);
  const [history, setHistory] = useState<ImageData[]>([]);
  const isDrawingRef = useRef(false);
  const startPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const snapshotRef = useRef<ImageData | null>(null);

  const { toast } = useToast();
  const { t } = useTranslation('community');

  const saveStateToHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const current = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setHistory((prev) => [...prev.slice(-10), current]);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const newHistory = [...history];
    const prev = newHistory.pop();
    setHistory(newHistory);

    if (prev) {
      ctx.putImageData(prev, 0, 0);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Scale to fit canvas dimensions nicely
        const maxW = 750;
        const maxH = 450;
        let w = img.width;
        let h = img.height;

        if (w > maxW || h > maxH) {
          const ratio = Math.min(maxW / w, maxH / h);
          w = w * ratio;
          h = h * ratio;
        }

        canvas.width = w;
        canvas.height = h;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        setHasImage(true);
        setHistory([]);
        saveStateToHistory();
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const coords = getCanvasCoords(e);
    startPosRef.current = coords;
    isDrawingRef.current = true;
    snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);

    if (selectedTool === 'text') {
      if (!textInput.trim()) {
        toast({
          title: t('markup.enterTextPrompt') || 'Enter Text Label',
          description: t('markup.enterTextPromptDesc') || 'Please type your annotation text in the toolbar first.',
        });
        return;
      }
      ctx.save();
      ctx.font = 'bold 14px monospace';
      ctx.fillStyle = selectedColor;
      ctx.fillText(textInput, coords.x, coords.y);
      ctx.restore();
      saveStateToHistory();
      isDrawingRef.current = false;
      return;
    }

    if (selectedTool === 'pen') {
      ctx.beginPath();
      ctx.moveTo(coords.x, coords.y);
      ctx.strokeStyle = selectedColor;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const coords = getCanvasCoords(e);

    if (selectedTool === 'pen') {
      ctx.lineTo(coords.x, coords.y);
      ctx.stroke();
    } else if (selectedTool === 'arrow' || selectedTool === 'rect') {
      if (snapshotRef.current) {
        ctx.putImageData(snapshotRef.current, 0, 0);
      }
      ctx.strokeStyle = selectedColor;
      ctx.fillStyle = selectedColor;
      ctx.lineWidth = lineWidth;

      if (selectedTool === 'rect') {
        const w = coords.x - startPosRef.current.x;
        const h = coords.y - startPosRef.current.y;
        ctx.strokeRect(startPosRef.current.x, startPosRef.current.y, w, h);
      } else if (selectedTool === 'arrow') {
        const fromX = startPosRef.current.x;
        const fromY = startPosRef.current.y;
        const toX = coords.x;
        const toY = coords.y;
        const headlen = 12;
        const angle = Math.atan2(toY - fromY, toX - fromX);

        ctx.beginPath();
        ctx.moveTo(fromX, fromY);
        ctx.lineTo(toX, toY);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(toX, toY);
        ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
      }
    }
  };

  const stopDrawing = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    saveStateToHistory();
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    onSaveMarkup(dataUrl);
    onOpenChange(false);
    toast({
      title: t('markup.savedTitle') || 'Annotated Schematic Attached',
      description: t('markup.savedDesc') || 'Your markup has been attached to the post.',
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[95vw] max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PenTool className="w-5 h-5 text-primary" />
            {t('markup.title') || 'Schematic & Wiring Markup Tool'}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {t('markup.description') || 'Upload a schematic or terminal photo, highlight fault lines, draw arrows, and add engineering callout pins.'}
          </DialogDescription>
        </DialogHeader>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-muted/40 rounded-xl border border-border/80">
          <div className="flex items-center gap-1.5 flex-wrap">
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="h-8 text-xs font-semibold gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              {t('markup.uploadSchematic') || 'Upload Image'}
            </Button>

            <div className="h-4 w-px bg-border mx-1" />

            {/* Tool Selection */}
            {[
              { id: 'pen' as ToolType, icon: PenTool, label: t('markup.pen') || 'Pen' },
              { id: 'arrow' as ToolType, icon: ArrowUpRight, label: t('markup.arrow') || 'Arrow' },
              { id: 'rect' as ToolType, icon: Square, label: t('markup.box') || 'Box' },
              { id: 'text' as ToolType, icon: Type, label: t('markup.text') || 'Text' },
            ].map((tool) => {
              const Icon = tool.icon;
              return (
                <Button
                  key={tool.id}
                  variant={selectedTool === tool.id ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setSelectedTool(tool.id)}
                  className="h-8 px-2.5 text-xs gap-1"
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tool.label}</span>
                </Button>
              );
            })}

            {/* Colors */}
            <div className="flex items-center gap-1 ml-2">
              {COLORS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedColor(c.id)}
                  style={{ backgroundColor: c.id }}
                  className={cn(
                    'w-5 h-5 rounded-full border-2 transition-transform',
                    selectedColor === c.id ? 'scale-125 border-foreground shadow-xs' : 'border-transparent opacity-80 hover:opacity-100'
                  )}
                  title={c.label}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {selectedTool === 'text' && (
              <Input
                placeholder={t('markup.labelPlaceholder') || 'e.g. TB2-24V fault'}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                className="h-8 w-40 text-xs"
              />
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleUndo}
              disabled={history.length === 0}
              className="h-8 text-xs gap-1"
              title={ui("Undo last stroke")}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t('markup.undo') || 'Undo'}
            </Button>
          </div>
        </div>

        {/* Canvas Area */}
        <div className="flex items-center justify-center p-4 bg-muted/20 rounded-xl border border-dashed min-h-[350px] overflow-auto">
          {!hasImage ? (
            <div className="text-center space-y-3 py-12">
              <ImageIcon className="w-12 h-12 text-muted-foreground/40 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  {t('markup.noImageTitle') || 'No Schematic Loaded'}
                </p>
                <p className="text-xs text-muted-foreground max-w-sm">
                  {t('markup.noImageDesc') || 'Upload a wiring diagram, control loop schematic, or equipment photo to start annotating.'}
                </p>
              </div>
              <Button size="sm" onClick={() => fileInputRef.current?.click()} className="font-semibold gap-1.5">
                <Upload className="w-3.5 h-3.5" /> {t('markup.uploadSchematic') || 'Select Image File'}
              </Button>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              className="border shadow-md rounded-lg bg-white cursor-crosshair max-w-full"
            />
          )}
        </div>

        <DialogFooter className="flex sm:justify-between items-center gap-2 pt-2 border-t">
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            {t('markup.cancel') || 'Cancel'}
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={!hasImage}
            className="font-semibold gap-1.5"
          >
            <Check className="w-4 h-4" /> {t('markup.attachToPost') || 'Attach Markup to Post'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
