"use client";
import { useState, useRef, useEffect } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { useLanguage } from "@/hooks/use-translation";

export function BarcodeScanner({ onScan }: { onScan: (id: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream>();
  const [camera, setCamera] = useState(false);
  const [manual, setManual] = useState("");
  const [message, setMessage] = useState("");
  const bg = useLanguage().lang === "bg";
  const stop = () =>
    stream.current?.getTracks().forEach((track) => track.stop());
  useEffect(() => () => stop(), []);
  async function start() {
    try {
      stop();
      const source = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      if (!video.current) {
        source.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = source;
      video.current.srcObject = source;
      setCamera(true);
      setMessage("");
    } catch {
      setMessage(bg ? "Камерата е недостъпна." : "Camera unavailable.");
    }
  }
  function submit(code: string) {
    if (!code.trim() || code.length > 256) {
      setMessage(bg ? "Невалиден код" : "Invalid ID");
      return;
    }
    stop();
    setCamera(false);
    setMessage("");
    onScan(code.trim());
  }
  async function decode(file?: File) {
    let bitmap: ImageBitmap | undefined;
    try {
      if (file) bitmap = await createImageBitmap(file);
      const source = bitmap || video.current!;
      const canvas = document.createElement("canvas");
      canvas.width = bitmap?.width || video.current!.videoWidth;
      canvas.height = bitmap?.height || video.current!.videoHeight;
      canvas.getContext("2d")!.drawImage(source, 0, 0);
      const z = await import("@zxing/library");
      const reader = new z.MultiFormatReader();
      const pixels = new z.HTMLCanvasElementLuminanceSource(canvas);
      submit(
        reader
          .decode(new z.BinaryBitmap(new z.HybridBinarizer(pixels)))
          .getText(),
      );
    } catch {
      setMessage(
        bg
          ? "Кодът не е разчетен. Опитайте отново."
          : "No readable code. Try another angle.",
      );
    } finally {
      bitmap?.close();
    }
  }
  return (
    <section className="space-y-3">
      <video
        ref={video}
        hidden={!camera}
        className="w-full rounded-lg"
        autoPlay
        playsInline
        muted
      />
      <Button onClick={() => (camera ? decode() : start())}>
        {camera
          ? bg
            ? "Сканирай"
            : "Scan frame"
          : bg
            ? "Включи камера"
            : "Start camera"}
      </Button>
      <Input
        aria-label="Barcode photo"
        type="file"
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void decode(f);
          e.target.value = "";
        }}
      />
      <div className="flex gap-2">
        <Input
          value={manual}
          placeholder={bg ? "Въведете код" : "Enter code"}
          onChange={(e) => setManual(e.target.value)}
        />
        <Button variant="outline" onClick={() => submit(manual)}>
          {bg ? "Търси" : "Look up"}
        </Button>
      </div>
      <p role="status">{message}</p>
    </section>
  );
}
