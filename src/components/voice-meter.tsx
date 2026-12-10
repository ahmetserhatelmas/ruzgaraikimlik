"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

function clock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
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

    async function load() {
      for (let attempt = 0; attempt < 8 && !cancelled; attempt++) {
        try {
          const res = await fetch(`/api/media/voice/${uid}`);
          if (res.status === 401) {
            setNote("Ses açılamadı.");
            return;
          }
          if (!res.ok) throw new Error("missing");
          const buffer = await res.arrayBuffer();
          if (cancelled) return;
          objectUrl = URL.createObjectURL(new Blob([buffer], { type: "video/mp4" }));
          player.src = objectUrl;
          const audio = new AudioContext();
          const decoded = await audio.decodeAudioData(buffer.slice(0));
          await audio.close();
          if (cancelled) return;
          const bars = Math.max(48, Math.floor((canvasRef.current?.clientWidth || 320) / 4));
          peaksRef.current = peaksFrom(decoded, bars);
          const canvas = canvasRef.current;
          if (canvas) paint(canvas, peaksRef.current, 0);
          return;
        } catch {
          await new Promise((resolve) => setTimeout(resolve, 2000));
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
        <canvas
          ref={canvasRef}
          onClick={seek}
          className="h-16 w-full cursor-pointer rounded-xl bg-white"
          aria-label="Ses dalgası"
        />
        <div className="mt-1 flex items-center justify-between px-1 text-xs font-medium text-black/50">
          <span>{note || clock(time)}</span>
          <span>{clock(duration)}</span>
        </div>
      </div>
    </div>
  );
}
