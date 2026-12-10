"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { ProgressBar } from "@/components/progress-bar";

function clock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

function fallbackPeaks(bars: number) {
  return Array.from({ length: bars }, (_, index) => 0.28 + Math.abs(Math.sin(index / 2.4)) * 0.72);
}

function peaksFrom(buffer: AudioBuffer, bars: number) {
  const data = buffer.getChannelData(0);
  const block = Math.max(1, Math.floor(data.length / bars));
  const step = Math.max(1, Math.floor(block / 40));
  const peaks = new Array<number>(bars);
  for (let i = 0; i < bars; i++) {
    let max = 0;
    const start = i * block;
    const end = Math.min(data.length, start + block);
    for (let j = start; j < end; j += step) {
      const sample = Math.abs(data[j]);
      if (sample > max) max = sample;
    }
    peaks[i] = max;
  }
  const loudest = Math.max(...peaks, 0.01);
  return peaks.map((peak) => peak / loudest);
}

function paint(canvas: HTMLCanvasElement, peaks: number[], progress: number) {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const gap = 2;
  const barWidth = Math.max(2, (width - gap * (peaks.length - 1)) / peaks.length);
  const mid = height / 2;
  peaks.forEach((peak, index) => {
    const x = index * (barWidth + gap);
    const barHeight = Math.max(3, peak * (height - 8));
    ctx.fillStyle = x / width <= progress ? "#6d28d9" : "#ddd6fe";
    ctx.beginPath();
    ctx.roundRect(x, mid - barHeight / 2, barWidth, barHeight, 1.5);
    ctx.fill();
  });

  const playhead = Math.min(width - 1, progress * width);
  ctx.fillStyle = "#0d0a14";
  ctx.fillRect(playhead, 2, 1.5, height - 4);
}

export function VoiceMeter({ uid }: { uid: string }) {
  const mediaRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const peaksRef = useRef<number[]>([]);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [note, setNote] = useState("Hazırlanıyor…");
  const [readyPercent, setReadyPercent] = useState<number | null>(null);

  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;
    const player: HTMLVideoElement = media;
    let cancelled = false;
    let objectUrl = "";
    const onReady = () => {
      setDuration(player.duration || 0);
      setNote("");
    };
    const onTime = () => setTime(player.currentTime);
    const onEnd = () => setPlaying(false);
    player.addEventListener("loadedmetadata", onReady);
    player.addEventListener("timeupdate", onTime);
    player.addEventListener("ended", onEnd);

    async function readiness() {
      const status = await fetch(`/api/media/stream/${uid}`, { cache: "no-store" });
      if (!status.ok) return null;
      const body = (await status.json()) as { ready?: boolean; percent?: number; downloadReady?: boolean; downloadPercent?: number };
      const encoding = Math.max(0, Math.min(100, Number(body.percent) || 0));
      const download = Math.max(0, Math.min(100, Number(body.downloadPercent) || 0));
      if (!body.ready) return { percent: encoding, open: false, label: "Hazırlanıyor" };
      if (!body.downloadReady) return { percent: download, open: false, label: "Açılıyor" };
      return { percent: 100, open: true, label: "Açılıyor" };
    }

    async function load() {
      const started = Date.now();
      while (!cancelled && Date.now() - started < 600000) {
        try {
          const step = await readiness();
          if (cancelled) return;
          if (!step?.open) {
            if (step) {
              setReadyPercent(step.percent);
              setNote(step.label);
            }
            await new Promise((resolve) => setTimeout(resolve, 1000));
            continue;
          }
          setReadyPercent(100);
          setNote("Açılıyor");
          const res = await fetch(`/api/media/voice/${uid}`, { cache: "no-store" });
          if (res.status === 401) {
            setNote("Ses açılamadı.");
            return;
          }
          if (!res.ok) {
            await new Promise((resolve) => setTimeout(resolve, 1000));
            continue;
          }
          const buffer = await res.arrayBuffer();
          if (cancelled) return;
          objectUrl = URL.createObjectURL(new Blob([buffer], { type: "video/mp4" }));
          player.src = objectUrl;
          const bars = Math.max(48, Math.floor((canvasRef.current?.clientWidth || 320) / 4));
          try {
            const audio = new AudioContext();
            const decoded = await audio.decodeAudioData(buffer.slice(0));
            await audio.close();
            if (cancelled) return;
            peaksRef.current = peaksFrom(decoded, bars);
          } catch {
            peaksRef.current = fallbackPeaks(bars);
          }
          const canvas = canvasRef.current;
          if (canvas) paint(canvas, peaksRef.current, 0);
          setNote("");
          return;
        } catch {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }
      if (!cancelled) setNote("Ses henüz hazır değil.");
    }
    void load();

    return () => {
      cancelled = true;
      player.removeEventListener("loadedmetadata", onReady);
      player.removeEventListener("timeupdate", onTime);
      player.removeEventListener("ended", onEnd);
      player.pause();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [uid]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const media = mediaRef.current;
    if (!canvas || !media) return;
    let frame = 0;
    const draw = () => {
      if (peaksRef.current.length) {
        const progress = media.duration ? media.currentTime / media.duration : 0;
        paint(canvas, peaksRef.current, progress);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  async function toggle() {
    const media = mediaRef.current;
    if (!media || note) return;
    if (media.paused) {
      await media.play();
      setPlaying(true);
    } else {
      media.pause();
      setPlaying(false);
    }
  }

  function seek(event: React.MouseEvent<HTMLCanvasElement>) {
    const media = mediaRef.current;
    const canvas = canvasRef.current;
    if (!media || !canvas || !media.duration) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    media.currentTime = ratio * media.duration;
    setTime(media.currentTime);
  }

  return (
    <div className="relative flex items-center gap-3 rounded-2xl border border-black/5 bg-neon-soft px-3 py-3">
      <video ref={mediaRef} playsInline preload="auto" className="pointer-events-none absolute h-px w-px opacity-0" />
      <button
        type="button"
        onClick={toggle}
        disabled={Boolean(note)}
        aria-label={playing ? "Durdur" : "Sesi çal"}
        className="grid size-11 shrink-0 place-items-center rounded-full bg-neon text-white disabled:opacity-40"
      >
        {playing ? <Pause className="size-5" /> : <Play className="size-5 translate-x-0.5" />}
      </button>
      <div className="min-w-0 flex-1">
        <div className="relative">
          <canvas
            ref={canvasRef}
            onClick={seek}
            className={`h-16 w-full rounded-xl bg-white ${note ? "invisible" : "cursor-pointer"}`}
            aria-label="Ses dalgası"
          />
          {note && (
            <div className="absolute inset-0 flex items-center rounded-xl bg-white px-3">
              <div className="w-full">
                {readyPercent !== null && (note === "Hazırlanıyor" || note === "Açılıyor") ? (
                  <ProgressBar label={note} percent={readyPercent} />
                ) : (
                  <p className="text-sm font-medium text-black/55">{note}</p>
                )}
              </div>
            </div>
          )}
        </div>
        {!note && (
          <div className="mt-1 flex items-center justify-between px-1 text-xs font-medium text-black/50">
            <span>{clock(time)}</span>
            <span>{clock(duration)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
