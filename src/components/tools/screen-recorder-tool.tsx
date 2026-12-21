"use client";

import { Circle, Download, Pause, Play, Square, Trash2, Video } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Notice, Toggle, useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { downloadBlob } from "@/lib/image";
import { formatBytes } from "@/lib/utils";

interface ClipItem {
  id: string;
  url: string;
  blob: Blob;
  durationSec: number;
  size: number;
}

function fmtClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function ScreenRecorderTool() {
  const toast = useToast();
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamsRef = useRef<MediaStream[]>([]);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const secondsRef = useRef(0);

  const [includeMic, setIncludeMic] = useState(true);
  const [includeSystemAudio, setIncludeSystemAudio] = useState(true);
  const [status, setStatus] = useState<"idle" | "recording" | "paused">("idle");
  const [elapsed, setElapsed] = useState(0);
  const [clips, setClips] = useState<ClipItem[]>([]);
  const [activeClipId, setActiveClipId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      streamsRef.current.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    };
  }, []);

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const cleanupStreams = () => {
    streamsRef.current.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    streamsRef.current = [];
  };

  const startRecording = async () => {
    setError("");
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getDisplayMedia) {
      setError("Screen recording requires a modern desktop browser supporting getDisplayMedia.");
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: includeSystemAudio,
      });
      streamsRef.current = [displayStream];

      const tracks: MediaStreamTrack[] = [...displayStream.getVideoTracks()];
      const audioTracks: MediaStreamTrack[] = [...displayStream.getAudioTracks()];

      if (includeMic && navigator.mediaDevices.getUserMedia) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamsRef.current.push(micStream);
          audioTracks.push(...micStream.getAudioTracks());
        } catch {
          toast("Microphone unavailable — recording screen without mic");
        }
      }

      if (audioTracks.length === 1) {
        tracks.push(audioTracks[0]);
      } else if (audioTracks.length > 1) {
        const audioCtx = new AudioContext();
        const dest = audioCtx.createMediaStreamDestination();
        audioTracks.forEach((track) => {
          const src = audioCtx.createMediaStreamSource(new MediaStream([track]));
          src.connect(dest);
        });
        tracks.push(...dest.stream.getAudioTracks());
      }

      const combined = new MediaStream(tracks);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";

      const recorder = new MediaRecorder(combined, { mimeType });
      chunksRef.current = [];
      secondsRef.current = 0;
      setElapsed(0);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        stopTimer();
        cleanupStreams();
        setStatus("idle");
        const blob = new Blob(chunksRef.current, { type: "video/webm" });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          const id = `clip-${Date.now()}`;
          const item: ClipItem = {
            id,
            url,
            blob,
            durationSec: secondsRef.current,
            size: blob.size,
          };
          setClips((prev) => [item, ...prev]);
          setActiveClipId(id);
          toast("Recording saved in browser memory");
        }
      };

      // Stop if user clicks the browser's built-in "Stop sharing" button
      displayStream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (recorder.state !== "inactive") recorder.stop();
      });

      recorderRef.current = recorder;
      recorder.start(500);
      setStatus("recording");
      timerRef.current = setInterval(() => {
        secondsRef.current += 1;
        setElapsed(secondsRef.current);
      }, 1000);
    } catch {
      cleanupStreams();
      setError("Screen sharing was cancelled or blocked by browser permissions.");
    }
  };

  const togglePause = () => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (status === "recording" && rec.state === "recording") {
      rec.pause();
      stopTimer();
      setStatus("paused");
    } else if (status === "paused" && rec.state === "paused") {
      rec.resume();
      setStatus("recording");
      timerRef.current = setInterval(() => {
        secondsRef.current += 1;
        setElapsed(secondsRef.current);
      }, 1000);
    }
  };

  const stopRecording = () => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop();
    }
  };

  const removeClip = (id: string) => {
    setClips((prev) => {
      const target = prev.find((c) => c.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((c) => c.id !== id);
    });
    if (activeClipId === id) setActiveClipId(null);
  };

  const activeClip = clips.find((c) => c.id === activeClipId) ?? clips[0] ?? null;

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Browser screen & mic recorder"
          meta="Capture any browser tab, app window, or full screen into local .WebM with zero uploads"
          actions={
            status === "idle" ? (
              <button type="button" onClick={startRecording} className="btn btn-primary btn-sm">
                <Circle className="h-3.5 w-3.5 fill-current" /> Start Recording
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={togglePause} className="btn btn-sm">
                  {status === "paused" ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  {status === "paused" ? "Resume" : "Pause"}
                </button>
                <button
                  type="button"
                  onClick={stopRecording}
                  className="btn btn-sm !border-red-500 !bg-red-500 !text-white"
                >
                  <Square className="h-3.5 w-3.5" /> Stop ({fmtClock(elapsed)})
                </button>
              </div>
            )
          }
          footer={
            <PreviewFooter>
              Local MediaRecorder API · Zero watermarks · Recordings stay strictly in RAM
            </PreviewFooter>
          }
        >
          {error ? (
            <Notice tone="error" className="mb-4">
              {error}
            </Notice>
          ) : null}

          {status !== "idle" ? (
            <div className="mb-4 flex items-center justify-between rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-xs font-bold text-red-600 dark:text-red-300">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
                {status === "paused" ? "Recording paused" : "Recording screen locally…"}
              </span>
              <span className="font-mono text-sm">{fmtClock(elapsed)}</span>
            </div>
          ) : null}

          {activeClip ? (
            <div className="space-y-3">
              <video
                key={activeClip.id}
                src={activeClip.url}
                controls
                className="max-h-[420px] w-full rounded-xl border border-line bg-black"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel-2 px-3.5 py-2.5">
                <span className="font-mono text-xs text-muted">
                  Duration: {fmtClock(activeClip.durationSec)} · Size: {formatBytes(activeClip.size)}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void downloadBlob(activeClip.blob, `zestbench-recording-${activeClip.id}.webm`)}
                    className="btn btn-primary btn-sm"
                  >
                    <Download className="h-3.5 w-3.5" /> Download .WebM
                  </button>
                  <button
                    type="button"
                    onClick={() => removeClip(activeClip.id)}
                    className="btn btn-ghost btn-sm hover:!text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="dot-grid flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-line bg-bg p-8 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-panel text-accent shadow-sm">
                <Video className="h-6 w-6" />
              </span>
              <p className="mt-3 font-heading text-base font-extrabold text-ink">
                Ready to record your screen
              </p>
              <p className="mt-1 max-w-[38ch] text-xs leading-relaxed text-muted">
                Click Start Recording above to select a tab, window, or full monitor. Your video never leaves your browser.
              </p>
              <button type="button" onClick={startRecording} className="btn btn-primary mt-4">
                <Circle className="h-3.5 w-3.5 fill-current" /> Start Screen Capture
              </button>
            </div>
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard title="Capture settings" subtitle="Audio sources & saved clips">
          <ControlSection title="Audio sources">
            <Toggle
              label="Include microphone"
              hint="Mix voice narration with screen video"
              checked={includeMic}
              onChange={setIncludeMic}
            />
            <Toggle
              label="Include tab/system audio"
              hint="Available when sharing a browser tab"
              checked={includeSystemAudio}
              onChange={setIncludeSystemAudio}
            />
          </ControlSection>

          <ControlSection title="Session clips">
            {clips.length > 0 ? (
              <div className="space-y-1.5">
                {clips.map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveClipId(c.id)}
                    className="flex w-full items-center justify-between rounded-xl border border-line bg-panel px-3 py-2 text-left text-xs transition hover:border-accent"
                  >
                    <span className="font-bold text-ink">Clip #{clips.length - idx}</span>
                    <span className="font-mono text-[10.5px] text-muted">
                      {fmtClock(c.durationSec)} · {formatBytes(c.size)}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted">No recordings yet in this session.</p>
            )}
          </ControlSection>

          <ControlSection title="Status">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="State" value={status.toUpperCase()} />
              <MiniStat label="Format" value="WebM" />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
