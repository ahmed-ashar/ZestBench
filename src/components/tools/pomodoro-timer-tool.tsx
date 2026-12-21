"use client";

import { Check, Pause, Play, Plus, RotateCcw, Trash2, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Segmented, Slider } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { cn } from "@/lib/utils";

type TimerMode = "focus" | "short" | "long";
type NoiseType = "off" | "brown" | "pink" | "white";

interface FocusTask {
  id: number;
  text: string;
  done: boolean;
}

const STORAGE_KEY = "zb_pomodoro_tasks_v1";

function playChime() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.56);
    setTimeout(() => void ctx.close(), 700);
  } catch {
    // ignore autoplay restriction
  }
}

export function PomodoroTimerTool() {
  const [mode, setMode] = useState<TimerMode>("focus");
  const [focusMin, setFocusMin] = useState(25);
  const [shortMin, setShortMin] = useState(5);
  const [longMin, setLongMin] = useState(15);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(0);

  // Ambient Web Audio noise
  const [noise, setNoise] = useState<NoiseType>("off");
  const [volume, setVolume] = useState(25);
  const noiseCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  // Task checklist
  const [tasks, setTasks] = useState<FocusTask[]>([
    { id: 1, text: "Complete deep work block without checking notifications", done: false },
    { id: 2, text: "Review pull requests & ship build", done: false },
  ]);
  const [newTask, setNewTask] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as FocusTask[];
        if (Array.isArray(parsed) && parsed.length > 0) setTasks(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // ignore
    }
  }, [tasks]);

  const totalSeconds =
    (mode === "focus" ? focusMin : mode === "short" ? shortMin : longMin) * 60;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playChime();
          if (mode === "focus") setSessions((s) => s + 1);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [mode, running]);

  // Synthesize ambient Brown / Pink / White noise cleanly with zero external files
  useEffect(() => {
    const cleanup = () => {
      if (noiseCtxRef.current && noiseCtxRef.current.state !== "closed") {
        void noiseCtxRef.current.close();
      }
      noiseCtxRef.current = null;
      gainRef.current = null;
    };

    cleanup();
    if (noise === "off") return;

    try {
      const ctx = new AudioContext();
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);

      if (noise === "white") {
        for (let i = 0; i < bufferSize; i++) output[i] = (Math.random() * 2 - 1) * 0.35;
      } else if (noise === "brown") {
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 2.5;
        }
      } else {
        // Pink noise (Paul Kellet filter)
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
          b6 = white * 0.115926;
        }
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = (volume / 100) * 0.35;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      noiseCtxRef.current = ctx;
      gainRef.current = gain;
    } catch {
      // ignore AudioContext error
    }

    return cleanup;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noise]);

  useEffect(() => {
    if (gainRef.current) {
      gainRef.current.gain.value = (volume / 100) * 0.35;
    }
  }, [volume]);

  const switchMode = (next: TimerMode) => {
    setRunning(false);
    setMode(next);
    const mins = next === "focus" ? focusMin : next === "short" ? shortMin : longMin;
    setSecondsLeft(mins * 60);
  };

  const addTask = () => {
    const clean = newTask.trim();
    if (!clean) return;
    setTasks((prev) => [...prev, { id: Date.now(), text: clean, done: false }]);
    setNewTask("");
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const pct = totalSeconds > 0 ? Math.max(0, Math.min(1, 1 - secondsLeft / totalSeconds)) : 0;
  const radius = 92;
  const circumference = 2 * Math.PI * radius;

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Pomodoro focus timer"
            meta="Distraction-free countdown with built-in Web Audio ambient focus soundscape"
            actions={
              <button
                type="button"
                onClick={() => switchMode(mode)}
                className="btn btn-ghost btn-sm"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            }
            footer={
              <PreviewFooter>
                Synthesized offline Web Audio ambient noise · Tasks saved locally in browser
              </PreviewFooter>
            }
          >
            <div className="mb-5">
              <Segmented<TimerMode>
                ariaLabel="Timer phase"
                value={mode}
                onChange={switchMode}
                options={[
                  { value: "focus", label: `Focus (${focusMin}m)` },
                  { value: "short", label: `Short Break (${shortMin}m)` },
                  { value: "long", label: `Long Break (${longMin}m)` },
                ]}
              />
            </div>

            <div className="dot-grid flex flex-col items-center justify-center rounded-xl border border-line bg-bg py-8">
              <div className="relative flex h-56 w-56 items-center justify-center">
                <svg viewBox="0 0 220 220" className="h-full w-full -rotate-90">
                  <circle cx="110" cy="110" r={radius} fill="none" stroke="var(--line)" strokeWidth="10" />
                  <circle
                    cx="110"
                    cy="110"
                    r={radius}
                    fill="none"
                    stroke="#ea580c"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference * (1 - pct)}
                    className="transition-all duration-300"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-4xl font-extrabold tracking-tight text-ink">
                    {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
                  </span>
                  <span className="mt-1 text-[11px] font-bold uppercase tracking-widest text-muted">
                    {mode === "focus" ? "Deep Focus" : mode === "short" ? "Short Break" : "Long Break"}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (secondsLeft === 0) setSecondsLeft(totalSeconds);
                    setRunning((r) => !r);
                  }}
                  className="btn btn-primary px-6"
                >
                  {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {running ? "Pause" : "Start Session"}
                </button>
              </div>
            </div>
          </PreviewCard>

          {/* Task Checklist */}
          <PreviewCard title="Focus task checklist" meta="Stored locally in your browser">
            <div className="mb-3 flex gap-2">
              <input
                type="text"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addTask();
                }}
                placeholder="Add a task for this focus session..."
                className="input text-xs"
              />
              <button type="button" onClick={addTask} className="btn btn-primary btn-sm shrink-0">
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>

            <div className="space-y-1.5">
              {tasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line bg-panel-2 px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setTasks((prev) =>
                        prev.map((item) => (item.id === t.id ? { ...item, done: !item.done } : item)),
                      )
                    }
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
                        t.done
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : "border-line-strong bg-panel",
                      )}
                    >
                      {t.done ? <Check className="h-3 w-3" /> : null}
                    </span>
                    <span
                      className={cn(
                        "truncate text-xs font-semibold",
                        t.done ? "text-muted line-through" : "text-ink",
                      )}
                    >
                      {t.text}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTasks((prev) => prev.filter((item) => item.id !== t.id))}
                    className="icon-btn h-7 w-7 hover:!text-red-500"
                    aria-label="Delete task"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard title="Timer & ambient noise" subtitle="Durations & focus soundscape">
          <ControlSection title="Ambient noise mixer">
            <Segmented<NoiseType>
              ariaLabel="Ambient noise type"
              value={noise}
              onChange={setNoise}
              className="grid grid-cols-2"
              options={[
                { value: "off", label: "Off" },
                { value: "brown", label: "Brown Noise" },
                { value: "pink", label: "Pink Noise" },
                { value: "white", label: "White Noise" },
              ]}
            />
            <div className="flex items-center gap-2">
              {noise === "off" ? (
                <VolumeX className="h-4 w-4 shrink-0 text-muted" />
              ) : (
                <Volume2 className="h-4 w-4 shrink-0 text-accent" />
              )}
              <div className="flex-1">
                <Slider label="Volume" value={volume} min={5} max={100} unit="%" compact onChange={setVolume} />
              </div>
            </div>
          </ControlSection>

          <ControlSection title="Cycle durations">
            <Slider
              label="Focus"
              value={focusMin}
              min={5}
              max={90}
              step={5}
              unit="m"
              onChange={(v) => {
                setFocusMin(v);
                if (mode === "focus" && !running) setSecondsLeft(v * 60);
              }}
            />
            <Slider
              label="Short break"
              value={shortMin}
              min={1}
              max={20}
              step={1}
              unit="m"
              onChange={(v) => {
                setShortMin(v);
                if (mode === "short" && !running) setSecondsLeft(v * 60);
              }}
            />
            <Slider
              label="Long break"
              value={longMin}
              min={5}
              max={45}
              step={5}
              unit="m"
              onChange={(v) => {
                setLongMin(v);
                if (mode === "long" && !running) setSecondsLeft(v * 60);
              }}
            />
          </ControlSection>

          <ControlSection title="Session progress">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Completed" value={sessions} />
              <MiniStat label="Tasks done" value={`${tasks.filter((t) => t.done).length}/${tasks.length}`} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
