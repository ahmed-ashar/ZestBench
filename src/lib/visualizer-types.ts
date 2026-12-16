export type TraceValue = {
  type: string;
  val: unknown;
};

export type TraceFrame = {
  func: string;
  line: number;
  locals: Record<string, TraceValue>;
};

export type TraceStep = {
  line: number;
  event: "line" | "call" | "return" | "exception";
  func: string;
  stack: TraceFrame[];
  stdout: string;
  ret?: unknown;
  error?: string;
};

export type VisualizeResponse = {
  steps: TraceStep[];
  truncated?: boolean;
  engine: string;
  error?: string;
};

export const VISUALIZABLE_SLUGS = new Set([
  "python-online-compiler",
  "javascript-online-compiler",
  "c-online-compiler",
  "cpp-online-compiler",
  "java-online-compiler",
  "ruby-online-compiler",
]);
