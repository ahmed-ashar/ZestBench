"use client";

import {
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { NumberField, Segmented, Slider } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { cn } from "@/lib/utils";

type AlgorithmId =
  | "bubble"
  | "selection"
  | "insertion"
  | "merge"
  | "quick"
  | "binary";

interface StepFrame {
  array: number[];
  comparing: number[];
  swapping: number[];
  sorted: number[];
  pivot?: number;
  found?: number;
  range?: [number, number];
  comparisons: number;
  swaps: number;
  note: string;
}

const ALGO_INFO: Record<
  AlgorithmId,
  {
    name: string;
    best: string;
    average: string;
    worst: string;
    space: string;
    summary: string;
  }
> = {
  bubble: {
    name: "Bubble Sort",
    best: "O(n)",
    average: "O(n²)",
    worst: "O(n²)",
    space: "O(1)",
    summary: "Repeatedly swaps adjacent out-of-order elements, bubbling larger values to the end.",
  },
  selection: {
    name: "Selection Sort",
    best: "O(n²)",
    average: "O(n²)",
    worst: "O(n²)",
    space: "O(1)",
    summary: "Finds the minimum element in the unsorted region and swaps it into place.",
  },
  insertion: {
    name: "Insertion Sort",
    best: "O(n)",
    average: "O(n²)",
    worst: "O(n²)",
    space: "O(1)",
    summary: "Builds a sorted prefix one item at a time by shifting larger elements right.",
  },
  merge: {
    name: "Merge Sort",
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n log n)",
    space: "O(n)",
    summary: "Divides the array into halves, sorts recursively, and merges sorted subarrays.",
  },
  quick: {
    name: "Quick Sort",
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n²)",
    space: "O(log n)",
    summary: "Partitions elements around a pivot so smaller values go left and larger go right.",
  },
  binary: {
    name: "Binary Search",
    best: "O(1)",
    average: "O(log n)",
    worst: "O(log n)",
    space: "O(1)",
    summary: "Halves a sorted search interval on every comparison until the target is located.",
  },
};

const INITIAL_ARRAY = [64, 28, 82, 19, 53, 91, 36, 74, 12, 47, 68, 25, 88, 41];

function generatePresetArray(size: number, preset: "random" | "nearly" | "reversed"): number[] {
  if (preset === "reversed") {
    return Array.from({ length: size }, (_, i) => Math.round(95 - (i * 80) / Math.max(1, size - 1)));
  }
  if (preset === "nearly") {
    const arr = Array.from({ length: size }, (_, i) => Math.round(12 + (i * 82) / Math.max(1, size - 1)));
    for (let i = 1; i < size; i += 4) {
      const tmp = arr[i];
      arr[i] = arr[i - 1];
      arr[i - 1] = tmp;
    }
    return arr;
  }
  return Array.from({ length: size }, () => Math.floor(Math.random() * 88) + 10);
}

function recordAlgorithmSteps(algo: AlgorithmId, input: number[], binaryTarget: number): StepFrame[] {
  const frames: StepFrame[] = [];
  const arr = [...input];
  let comparisons = 0;
  let swaps = 0;

  const push = (
    note: string,
    extra?: Partial<Omit<StepFrame, "array" | "comparisons" | "swaps" | "note">>,
  ) => {
    frames.push({
      array: [...arr],
      comparing: extra?.comparing ?? [],
      swapping: extra?.swapping ?? [],
      sorted: extra?.sorted ?? [],
      pivot: extra?.pivot,
      found: extra?.found,
      range: extra?.range,
      comparisons,
      swaps,
      note,
    });
  };

  if (algo === "binary") {
    arr.sort((a, b) => a - b);
    push(`Sorted array ready for Binary Search. Looking for target ${binaryTarget}.`, {
      range: [0, arr.length - 1],
    });
    let lo = 0;
    let hi = arr.length - 1;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      comparisons++;
      push(
        `Check middle index ${mid} (value ${arr[mid]}) inside [${lo}..${hi}].`,
        { comparing: [mid], range: [lo, hi] },
      );
      if (arr[mid] === binaryTarget) {
        push(`Found target ${binaryTarget} at index ${mid} in ${comparisons} comparisons!`, {
          found: mid,
          sorted: [mid],
          range: [lo, hi],
        });
        return frames;
      } else if (arr[mid] < binaryTarget) {
        push(`${arr[mid]} < ${binaryTarget} — discard left half, move low to ${mid + 1}.`, {
          comparing: [mid],
          range: [mid + 1, hi],
        });
        lo = mid + 1;
      } else {
        push(`${arr[mid]} > ${binaryTarget} — discard right half, move high to ${mid - 1}.`, {
          comparing: [mid],
          range: [lo, mid - 1],
        });
        hi = mid - 1;
      }
    }
    push(`Target ${binaryTarget} is not in the array (${comparisons} comparisons).`);
    return frames;
  }

  push(`Starting ${ALGO_INFO[algo].name} on ${arr.length} elements.`);

  if (algo === "bubble") {
    const sorted: number[] = [];
    for (let i = 0; i < arr.length; i++) {
      let swapped = false;
      for (let j = 0; j < arr.length - i - 1; j++) {
        comparisons++;
        push(`Compare index ${j} (${arr[j]}) and ${j + 1} (${arr[j + 1]}).`, {
          comparing: [j, j + 1],
          sorted: [...sorted],
        });
        if (arr[j] > arr[j + 1]) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          swaps++;
          swapped = true;
          push(`Swap ${arr[j + 1]} and ${arr[j]} so the larger value moves right.`, {
            swapping: [j, j + 1],
            sorted: [...sorted],
          });
        }
      }
      sorted.push(arr.length - i - 1);
      if (!swapped) break;
    }
    push(`Bubble Sort complete! Array is fully sorted.`, {
      sorted: arr.map((_, i) => i),
    });
    return frames;
  }

  if (algo === "selection") {
    const sorted: number[] = [];
    for (let i = 0; i < arr.length; i++) {
      let minIdx = i;
      for (let j = i + 1; j < arr.length; j++) {
        comparisons++;
        push(`Compare candidate ${arr[j]} (idx ${j}) with current min ${arr[minIdx]} (idx ${minIdx}).`, {
          comparing: [j, minIdx],
          sorted: [...sorted],
        });
        if (arr[j] < arr[minIdx]) {
          minIdx = j;
        }
      }
      if (minIdx !== i) {
        [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
        swaps++;
        push(`Place smallest value ${arr[i]} into index ${i}.`, {
          swapping: [i, minIdx],
          sorted: [...sorted],
        });
      }
      sorted.push(i);
    }
    push("Selection Sort complete!", { sorted: arr.map((_, i) => i) });
    return frames;
  }

  if (algo === "insertion") {
    for (let i = 1; i < arr.length; i++) {
      const key = arr[i];
      let j = i - 1;
      push(`Pick key ${key} at index ${i} to insert into sorted prefix [0..${i - 1}].`, {
        comparing: [i],
        sorted: Array.from({ length: i }, (_, idx) => idx),
      });
      while (j >= 0) {
        comparisons++;
        if (arr[j] > key) {
          arr[j + 1] = arr[j];
          swaps++;
          push(`Shift ${arr[j]} from index ${j} to ${j + 1}.`, {
            swapping: [j, j + 1],
            sorted: Array.from({ length: i }, (_, idx) => idx),
          });
          j--;
        } else {
          break;
        }
      }
      arr[j + 1] = key;
      push(`Insert ${key} at index ${j + 1}.`, {
        sorted: Array.from({ length: i + 1 }, (_, idx) => idx),
      });
    }
    push("Insertion Sort complete!", { sorted: arr.map((_, i) => i) });
    return frames;
  }

  if (algo === "merge") {
    const mergeSort = (l: number, r: number) => {
      if (l >= r) return;
      const m = Math.floor((l + r) / 2);
      mergeSort(l, m);
      mergeSort(m + 1, r);

      const left = arr.slice(l, m + 1);
      const right = arr.slice(m + 1, r + 1);
      let i = 0;
      let j = 0;
      let k = l;
      while (i < left.length && j < right.length) {
        comparisons++;
        push(`Merge [${l}..${m}] & [${m + 1}..${r}]: compare ${left[i]} vs ${right[j]}.`, {
          comparing: [l + i, m + 1 + j],
          range: [l, r],
        });
        if (left[i] <= right[j]) {
          arr[k] = left[i++];
        } else {
          arr[k] = right[j++];
        }
        swaps++;
        push(`Write ${arr[k]} into merged position ${k}.`, {
          swapping: [k],
          range: [l, r],
        });
        k++;
      }
      while (i < left.length) {
        arr[k] = left[i++];
        swaps++;
        push(`Copy remaining left element ${arr[k]} into index ${k}.`, {
          swapping: [k],
          range: [l, r],
        });
        k++;
      }
      while (j < right.length) {
        arr[k] = right[j++];
        swaps++;
        push(`Copy remaining right element ${arr[k]} into index ${k}.`, {
          swapping: [k],
          range: [l, r],
        });
        k++;
      }
    };
    mergeSort(0, arr.length - 1);
    push("Merge Sort complete!", { sorted: arr.map((_, i) => i) });
    return frames;
  }

  // Quick Sort
  const settled = new Set<number>();
  const quickSort = (lo: number, hi: number) => {
    if (lo > hi) return;
    if (lo === hi) {
      settled.add(lo);
      return;
    }
    const pivotVal = arr[hi];
    push(`Partition [${lo}..${hi}] using pivot ${pivotVal} at index ${hi}.`, {
      pivot: hi,
      range: [lo, hi],
      sorted: Array.from(settled),
    });
    let i = lo;
    for (let j = lo; j < hi; j++) {
      comparisons++;
      push(`Compare ${arr[j]} (idx ${j}) with pivot ${pivotVal}.`, {
        comparing: [j, hi],
        pivot: hi,
        range: [lo, hi],
        sorted: Array.from(settled),
      });
      if (arr[j] < pivotVal) {
        if (i !== j) {
          [arr[i], arr[j]] = [arr[j], arr[i]];
          swaps++;
          push(`Swap ${arr[i]} into left partition at index ${i}.`, {
            swapping: [i, j],
            pivot: hi,
            range: [lo, hi],
            sorted: Array.from(settled),
          });
        }
        i++;
      }
    }
    if (i !== hi) {
      [arr[i], arr[hi]] = [arr[hi], arr[i]];
      swaps++;
    }
    settled.add(i);
    push(`Pivot ${pivotVal} settled at final index ${i}.`, {
      swapping: [i],
      sorted: Array.from(settled),
    });
    quickSort(lo, i - 1);
    quickSort(i + 1, hi);
  };
  quickSort(0, arr.length - 1);
  push("Quick Sort complete!", { sorted: arr.map((_, i) => i) });
  return frames;
}

export function DsaVisualizerTool() {
  const [algo, setAlgo] = useState<AlgorithmId>("quick");
  const [size, setSize] = useState(INITIAL_ARRAY.length);
  const [speedMs, setSpeedMs] = useState(180);
  const [baseArray, setBaseArray] = useState<number[]>(INITIAL_ARRAY);
  const [binaryTarget, setBinaryTarget] = useState<number>(53);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const frames = useMemo(
    () => recordAlgorithmSteps(algo, baseArray, binaryTarget),
    [algo, baseArray, binaryTarget],
  );

  const safeIdx = Math.min(stepIdx, Math.max(0, frames.length - 1));
  const current = frames[safeIdx] ?? frames[0];
  const maxVal = Math.max(...(current?.array ?? [100]), 1);

  useEffect(() => {
    if (!playing) return;
    if (safeIdx >= frames.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      setStepIdx((prev) => Math.min(prev + 1, frames.length - 1));
    }, speedMs);
    return () => clearTimeout(timer);
  }, [frames.length, playing, safeIdx, speedMs]);

  const applyPreset = (preset: "random" | "nearly" | "reversed", nextSize = size) => {
    const next = generatePresetArray(nextSize, preset);
    setPlaying(false);
    setBaseArray(next);
    setBinaryTarget(next[Math.floor(next.length / 2)]);
    setStepIdx(0);
  };

  const info = ALGO_INFO[algo];

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title={`${info.name} — interactive stage`}
            meta={info.summary}
            actions={
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  className="icon-btn h-8 w-8"
                  onClick={() => {
                    setPlaying(false);
                    setStepIdx((i) => Math.max(0, i - 1));
                  }}
                  disabled={safeIdx === 0}
                  aria-label="Step backward"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    if (safeIdx >= frames.length - 1) setStepIdx(0);
                    setPlaying((p) => !p);
                  }}
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {playing ? "Pause" : safeIdx >= frames.length - 1 ? "Replay" : "Play"}
                </button>
                <button
                  type="button"
                  className="icon-btn h-8 w-8"
                  onClick={() => {
                    setPlaying(false);
                    setStepIdx((i) => Math.min(frames.length - 1, i + 1));
                  }}
                  disabled={safeIdx >= frames.length - 1}
                  aria-label="Step forward"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => applyPreset("random")}
                >
                  <Shuffle className="h-3.5 w-3.5" /> Randomize
                </button>
              </div>
            }
            footer={
              <PreviewFooter>
                Step {safeIdx + 1} / {frames.length} · {current.comparisons} comparisons · {current.swaps} swaps/writes
              </PreviewFooter>
            }
          >
            {/* Plain-English step narration */}
            <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-brand-300/60 bg-brand-50/70 px-3.5 py-2.5 dark:border-brand-500/35 dark:bg-brand-500/10">
              <p className="text-xs font-bold text-ink">{current.note}</p>
              <span className="shrink-0 font-mono text-[10.5px] font-bold text-brand-700 dark:text-brand-300">
                {safeIdx + 1}/{frames.length}
              </span>
            </div>

            {/* Animated bar chart */}
            <div className="dot-grid flex h-[280px] items-end gap-1.5 rounded-xl border border-line bg-bg px-3 pb-3 pt-6 sm:px-5">
              {current.array.map((value, idx) => {
                const isFound = current.found === idx;
                const isSwapping = current.swapping.includes(idx);
                const isComparing = current.comparing.includes(idx);
                const isPivot = current.pivot === idx;
                const isSorted = current.sorted.includes(idx);
                const outOfRange =
                  current.range && (idx < current.range[0] || idx > current.range[1]);

                const barColor = isFound
                  ? "bg-emerald-500"
                  : isSwapping
                    ? "bg-red-500"
                    : isPivot
                      ? "bg-violet-500"
                      : isComparing
                        ? "bg-brand-500"
                        : isSorted
                          ? "bg-emerald-500/80"
                          : "bg-ink/75 dark:bg-ink/70";

                return (
                  <div
                    key={idx}
                    className={cn(
                      "flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1 transition-opacity",
                      outOfRange && "opacity-30",
                    )}
                  >
                    {current.array.length <= 18 ? (
                      <span className="font-mono text-[10px] font-bold text-muted">{value}</span>
                    ) : null}
                    <div
                      className={cn("w-full rounded-t-md transition-all duration-150", barColor)}
                      style={{ height: `${Math.max(8, Math.round((value / maxVal) * 86))}%` }}
                      title={`Index ${idx}: ${value}`}
                    />
                    {current.array.length <= 18 ? (
                      <span className="font-mono text-[9px] text-muted">{idx}</span>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Scrubber & legend */}
            <div className="mt-4 space-y-3">
              <Slider
                label="Timeline step"
                value={safeIdx + 1}
                min={1}
                max={Math.max(1, frames.length)}
                step={1}
                onChange={(val) => {
                  setPlaying(false);
                  setStepIdx(val - 1);
                }}
              />
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-muted">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-brand-500" /> Comparing
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-red-500" /> Swapping / Writing
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-violet-500" /> Pivot
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Sorted / Found
                </span>
              </div>
            </div>
          </PreviewCard>

          {/* Big-O Complexity Card */}
          <PreviewCard
            title={`${info.name} — Big-O complexity`}
            meta="Time & auxiliary space complexity breakdown"
          >
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <MiniStat label="Best Case" value={info.best} />
              <MiniStat label="Average Case" value={info.average} />
              <MiniStat label="Worst Case" value={info.worst} />
              <MiniStat label="Space" value={info.space} />
            </div>
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Algorithm controls"
          subtitle="Pick algorithm, dataset & speed"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setPlaying(false);
                setStepIdx(0);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Algorithm">
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(ALGO_INFO) as AlgorithmId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setAlgo(id);
                    setPlaying(false);
                    setStepIdx(0);
                  }}
                  className={cn(
                    "rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition",
                    algo === id
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-line bg-panel text-ink hover:border-accent",
                  )}
                >
                  {ALGO_INFO[id].name}
                </button>
              ))}
            </div>
          </ControlSection>

          {algo === "binary" ? (
            <ControlSection title="Search target">
              <NumberField
                label="Target value"
                value={binaryTarget}
                min={1}
                max={100}
                onChange={(v) => {
                  setBinaryTarget(v);
                  setPlaying(false);
                  setStepIdx(0);
                }}
              />
            </ControlSection>
          ) : null}

          <ControlSection title="Array & playback">
            <Slider
              label="Array size"
              value={size}
              min={8}
              max={28}
              step={1}
              onChange={(next) => {
                setSize(next);
                applyPreset("random", next);
              }}
            />
            <Slider
              label="Step delay"
              value={speedMs}
              min={40}
              max={600}
              step={20}
              unit="ms"
              onChange={setSpeedMs}
            />
            <Segmented<"random" | "nearly" | "reversed">
              ariaLabel="Array distribution preset"
              value="random"
              onChange={(preset) => applyPreset(preset)}
              options={[
                { value: "random", label: "Random" },
                { value: "nearly", label: "Nearly Sorted" },
                { value: "reversed", label: "Reversed" },
              ]}
            />
          </ControlSection>

          <ControlSection title="Live counters">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Comparisons" value={current.comparisons} />
              <MiniStat label="Swaps / Writes" value={current.swaps} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
