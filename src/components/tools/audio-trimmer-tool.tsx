"use client";

import { Download, Mic, Play, RotateCcw, Square, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Notice, Slider, useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { downloadBlob } from "@/lib/image";

function encodeWavBlob(buffer: AudioBuffer, startSec: number, endSec: number): Blob {
  const sampleRate = buffer.sampleRate;
  const startSample = Math.max(0, Math.floor(startSec * sampleRate));
  const endSample = Math.min(buffer.length, Math.floor(endSec * sampleRate));
  const frameCount = Math.max(1, endSample - startSample);
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const dataLength = frameCount * numChannels * 2;
  const out = new ArrayBuffer(44 + dataLength);
  const view = new DataView(out);

  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataLength, true);

  const channels = Array.from({ length: numChannels }, (_, c) => buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < frameCount; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][startSample + i] ?? 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([out], { type: "audio/wav" });
}

function fmtTime(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}:${rem.toFixed(1).padStart(4, "0")}`;
}

export function AudioTrimmerTool() {
  const toast = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [trackName, setTrackName] = useState("");
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");

  const duration = audioBuffer?.duration ?? 0;

  const stopPlayback = () => {
    try {
      sourceRef.current?.stop();
    } catch {
      // already stopped
    }
    sourceRef.current = null;
    setPlaying(false);
  };

  useEffect(() => {
    return () => {
      stopPlayback();
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  // Draw waveform onto canvas whenever audioBuffer or trim range changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!audioBuffer) {
      ctx.strokeStyle = "rgba(148,163,184,0.35)";
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
      return;
    }

    const data = audioBuffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / w));
    const selStartX = duration > 0 ? (startSec / duration) * w : 0;
    const selEndX = duration > 0 ? (endSec / duration) * w : w;

    // Selection highlight backdrop
    ctx.fillStyle = "rgba(234, 88, 12, 0.14)";
    ctx.fillRect(selStartX, 0, Math.max(2, selEndX - selStartX), h);

    for (let x = 0; x < w; x += 2) {
      let min = 1;
      let max = -1;
      const base = x * step;
      for (let j = 0; j < step && base + j < data.length; j++) {
        const v = data[base + j];
        if (v < min) min = v;
        if (v > max) max = v;
      }
      const inRange = x >= selStartX && x <= selEndX;
      ctx.fillStyle = inRange ? "#ea580c" : "rgba(120, 125, 138, 0.45)";
      const yTop = ((1 - max) / 2) * h;
      const barH = Math.max(2, ((max - min) / 2) * h);
      ctx.fillRect(x, yTop, 1.5, barH);
    }

    // Trim markers
    ctx.fillStyle = "#ea580c";
    ctx.fillRect(selStartX, 0, 2, h);
    ctx.fillRect(Math.max(0, selEndX - 2), 0, 2, h);
  }, [audioBuffer, duration, endSec, startSec]);

  const decodeAudioBlob = async (blob: Blob, name: string) => {
    setError("");
    stopPlayback();
    try {
      const ctx = audioCtxRef.current ?? new AudioContext();
      audioCtxRef.current = ctx;
      const arr = await blob.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      setAudioBuffer(decoded);
      setTrackName(name);
      setStartSec(0);
      setEndSec(Number(decoded.duration.toFixed(1)));
      toast(`Loaded ${name} (${fmtTime(decoded.duration)})`);
    } catch {
      setError("Could not decode this audio format in your browser. Try MP3, WAV, or OGG.");
    }
  };

  const toggleRecord = async () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    setError("");
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("Microphone recording is not available in this browser context.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        void decodeAudioBlob(blob, "voice-recording.wav");
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
      toast("Recording microphone…");
    } catch {
      setError("Microphone access was denied or unavailable.");
    }
  };

  const handlePlaySelection = async () => {
    if (!audioBuffer) return;
    if (playing) {
      stopPlayback();
      return;
    }
    const ctx = audioCtxRef.current ?? new AudioContext();
    audioCtxRef.current = ctx;
    if (ctx.state === "suspended") await ctx.resume();
    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(ctx.destination);
    const clipLen = Math.max(0.1, endSec - startSec);
    src.onended = () => setPlaying(false);
    sourceRef.current = src;
    setPlaying(true);
    src.start(0, startSec, clipLen);
  };

  const handleExportWav = async () => {
    if (!audioBuffer) return;
    const wav = encodeWavBlob(audioBuffer, startSec, endSec);
    const base = (trackName || "audio").replace(/\.[^.]+$/, "");
    await downloadBlob(wav, `${base}-trimmed.wav`);
    toast("Exported 16-bit PCM .WAV");
  };

  const clipDuration = Math.max(0, endSec - startSec);

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Audio waveform & trim editor"
          meta="Upload MP3/WAV/OGG or record your microphone, trim visually, and export clean .WAV"
          actions={
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={toggleRecord}
                className={recording ? "btn btn-sm !border-red-500 !bg-red-500 !text-white" : "btn btn-sm"}
              >
                {recording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                {recording ? "Stop Mic" : "Record Mic"}
              </button>
              {audioBuffer ? (
                <>
                  <button type="button" onClick={handlePlaySelection} className="btn btn-sm">
                    {playing ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {playing ? "Stop" : "Play Trim"}
                  </button>
                  <button type="button" onClick={handleExportWav} className="btn btn-primary btn-sm">
                    <Download className="h-3.5 w-3.5" /> Export .WAV
                  </button>
                </>
              ) : null}
            </div>
          }
          footer={
            <PreviewFooter>
              100% browser Web Audio API decoding & PCM WAV encoding · Zero uploads
            </PreviewFooter>
          }
        >
          <label className="uploader mb-4 cursor-pointer !py-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-panel text-ink shadow-sm">
              <Upload className="h-4 w-4" />
            </span>
            <span className="space-y-0.5">
              <span className="block text-sm font-bold">
                {trackName || "Drop an audio file (MP3, WAV, OGG, M4A) or click Record Mic"}
              </span>
              <span className="block text-[11px] text-muted">
                {audioBuffer
                  ? `Duration: ${fmtTime(duration)} · ${audioBuffer.sampleRate} Hz · ${audioBuffer.numberOfChannels}ch`
                  : "All trimming and WAV encoding runs locally in browser memory"}
              </span>
            </span>
            <input
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                if (picked) void decodeAudioBlob(picked, picked.name);
                e.target.value = "";
              }}
            />
          </label>

          {error ? (
            <Notice tone="error" className="mb-4">
              {error}
            </Notice>
          ) : null}

          <div className="overflow-hidden rounded-xl border border-line bg-panel-2 p-3">
            <canvas
              ref={canvasRef}
              width={760}
              height={170}
              className="h-[170px] w-full rounded-lg bg-bg"
            />
            <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-muted">
              <span>Start: {fmtTime(startSec)}</span>
              <span className="font-bold text-accent">Selected: {fmtTime(clipDuration)}</span>
              <span>End: {fmtTime(endSec)}</span>
            </div>
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="Trim controls"
          subtitle="Start/end selection & export"
          actions={
            audioBuffer ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setStartSec(0);
                  setEndSec(Number(duration.toFixed(1)));
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Full
              </button>
            ) : null
          }
        >
          <ControlSection title="Selection range">
            <Slider
              label="Trim start"
              value={startSec}
              min={0}
              max={Math.max(0.1, Number((endSec - 0.1).toFixed(1)))}
              step={0.1}
              unit="s"
              onChange={setStartSec}
            />
            <Slider
              label="Trim end"
              value={endSec}
              min={Math.min(duration, Number((startSec + 0.1).toFixed(1)))}
              max={Math.max(0.1, Number(duration.toFixed(1)))}
              step={0.1}
              unit="s"
              onChange={setEndSec}
            />
            <button
              type="button"
              disabled={!audioBuffer}
              onClick={handleExportWav}
              className="btn btn-primary w-full"
            >
              <Download className="h-4 w-4" /> Download Trimmed .WAV
            </button>
          </ControlSection>

          <ControlSection title="Audio stats">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Original" value={duration ? fmtTime(duration) : "—"} />
              <MiniStat label="Trimmed" value={clipDuration ? fmtTime(clipDuration) : "—"} />
              <MiniStat label="Sample Rate" value={audioBuffer ? `${audioBuffer.sampleRate}` : "—"} />
              <MiniStat label="Channels" value={audioBuffer ? audioBuffer.numberOfChannels : "—"} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
