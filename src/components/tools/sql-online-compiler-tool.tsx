"use client";

import {
  Database,
  Download,
  History,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Share2,
  Table2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { CompilerSwitcherBar } from "@/components/tools/compiler-nav";
import { CopyButton, Spinner, useToast } from "@/components/ui";
import { buildShareUrl, readShareFromHash } from "@/lib/code-share";
import { cn, copyText, downloadText } from "@/lib/utils";

type QueryResultSet = {
  columns: string[];
  values: unknown[][];
};

type SchemaTable = {
  name: string;
  columns: Array<{ name: string; type: string }>;
  rowCount: number;
};

type SqlJsDatabase = {
  run: (sql: string) => void;
  exec: (sql: string) => QueryResultSet[];
  close: () => void;
};

const SEED_SQL = `
CREATE TABLE Customers (
  customer_id INTEGER PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  age INTEGER,
  country TEXT
);

INSERT INTO Customers VALUES
  (1, 'John', 'Doe', 31, 'USA'),
  (2, 'Robert', 'Luna', 22, 'USA'),
  (3, 'David', 'Robinson', 22, 'UK'),
  (4, 'John', 'Reinhardt', 25, 'UK'),
  (5, 'Betty', 'Doe', 28, 'UAE');

CREATE TABLE Orders (
  order_id INTEGER PRIMARY KEY,
  item TEXT NOT NULL,
  amount INTEGER NOT NULL,
  customer_id INTEGER
);

INSERT INTO Orders VALUES
  (1, 'Keyboard', 400, 4),
  (2, 'Mouse', 300, 4),
  (3, 'Monitor', 12000, 3),
  (4, 'Keyboard', 400, 1),
  (5, 'Mousepad', 250, 2);

CREATE TABLE Shippings (
  shipping_id INTEGER PRIMARY KEY,
  status TEXT NOT NULL,
  customer INTEGER
);

INSERT INTO Shippings VALUES
  (1, 'Pending', 2),
  (2, 'Pending', 4),
  (3, 'Delivered', 3),
  (4, 'Pending', 5),
  (5, 'Delivered', 1);
`;

const SAMPLE_QUERIES: Array<{ label: string; sql: string }> = [
  {
    label: "All Customers",
    sql: `SELECT customer_id, first_name, last_name, age, country\nFROM Customers;`,
  },
  {
    label: "INNER JOIN Orders",
    sql: `SELECT c.first_name, c.country, o.item, o.amount\nFROM Customers c\nINNER JOIN Orders o ON c.customer_id = o.customer_id\nORDER BY o.amount DESC;`,
  },
  {
    label: "GROUP BY Country",
    sql: `SELECT c.country, COUNT(o.order_id) AS order_count, SUM(o.amount) AS total_spent\nFROM Customers c\nLEFT JOIN Orders o ON c.customer_id = o.customer_id\nGROUP BY c.country\nORDER BY total_spent DESC;`,
  },
  {
    label: "Pending Shippings",
    sql: `SELECT s.shipping_id, c.first_name || ' ' || c.last_name AS customer, s.status\nFROM Shippings s\nJOIN Customers c ON s.customer = c.customer_id\nWHERE s.status = 'Pending';`,
  },
  {
    label: "INSERT + SELECT",
    sql: `INSERT INTO Customers (customer_id, first_name, last_name, age, country)\nVALUES (6, 'Zara', 'Khan', 26, 'PK');\n\nSELECT * FROM Customers;`,
  },
];

function readSchema(db: SqlJsDatabase): SchemaTable[] {
  const res = db.exec(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;",
  );
  if (!res.length) return [];
  return res[0].values.map((row) => {
    const name = String(row[0]);
    const info = db.exec(`PRAGMA table_info("${name.replace(/"/g, '""')}");`);
    const columns = info.length
      ? info[0].values.map((c) => ({ name: String(c[1]), type: String(c[2] || "TEXT") }))
      : [];
    const countRes = db.exec(`SELECT COUNT(*) FROM "${name.replace(/"/g, '""')}";`);
    const rowCount = countRes.length ? Number(countRes[0].values[0][0]) : 0;
    return { name, columns, rowCount };
  });
}

function toCsv(set: QueryResultSet): string {
  const escape = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [
    set.columns.map(escape).join(","),
    ...set.values.map((row) => row.map(escape).join(",")),
  ].join("\n");
}

export function SqlOnlineCompilerTool() {
  const toast = useToast();
  const dbRef = useRef<SqlJsDatabase | null>(null);
  const sqlInitRef = useRef<(() => SqlJsDatabase) | null>(null);

  const [query, setQuery] = useState(SAMPLE_QUERIES[0].sql);
  const [loadingEngine, setLoadingEngine] = useState(true);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [schema, setSchema] = useState<SchemaTable[]>([]);
  const [results, setResults] = useState<QueryResultSet[]>([]);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>("Ready");
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [queryHistory, setQueryHistory] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const executeQuery = useCallback((sqlText: string, db?: SqlJsDatabase | null) => {
    const target = db ?? dbRef.current;
    if (!target) return;
    setQueryError(null);
    const started = performance.now();
    try {
      const sets = target.exec(sqlText);
      const ms = Math.max(0.1, Math.round((performance.now() - started) * 10) / 10);
      setElapsedMs(ms);
      setResults(sets);
      setSchema(readSchema(target));
      setQueryHistory((prev) =>
        [sqlText.trim(), ...prev.filter((q) => q !== sqlText.trim())].slice(0, 8),
      );
      if (sets.length === 0) {
        setStatusMessage("Query executed successfully (0 rows returned).");
      } else {
        const totalRows = sets.reduce((sum, s) => sum + s.values.length, 0);
        setStatusMessage(`Returned ${totalRows} row${totalRows === 1 ? "" : "s"} in ${ms} ms`);
      }
    } catch (err) {
      setQueryError(err instanceof Error ? err.message : String(err));
      setResults([]);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const mod = await import("sql.js");
        const initSqlJs = mod.default;
        const SQL = await initSqlJs({
          locateFile: () => "/sql-wasm.wasm",
        });
        if (!active) return;

        const createFresh = () => {
          const instance = new SQL.Database() as unknown as SqlJsDatabase;
          instance.run(SEED_SQL);
          return instance;
        };

        sqlInitRef.current = createFresh;
        const db = createFresh();
        dbRef.current = db;
        setSchema(readSchema(db));
        const shared = readShareFromHash();
        const initialSql = shared?.sql?.trim() || SAMPLE_QUERIES[0].sql;
        setQuery(initialSql);
        executeQuery(initialSql, db);
        setLoadingEngine(false);
      } catch (err) {
        if (!active) return;
        setEngineError(
          err instanceof Error ? err.message : "Unable to load SQLite WebAssembly engine.",
        );
        setLoadingEngine(false);
      }
    })();

    return () => {
      active = false;
      dbRef.current?.close();
      dbRef.current = null;
    };
  }, [executeQuery]);

  const handleResetDb = () => {
    if (!sqlInitRef.current) return;
    dbRef.current?.close();
    const fresh = sqlInitRef.current();
    dbRef.current = fresh;
    setSchema(readSchema(fresh));
    setQuery(SAMPLE_QUERIES[0].sql);
    executeQuery(SAMPLE_QUERIES[0].sql, fresh);
    toast("Database reset to initial tables");
  };

  const handleShare = async () => {
    const url = buildShareUrl({ sql: query });
    if (!url) return;
    window.history.replaceState(null, "", url);
    const ok = await copyText(url);
    toast(ok ? "Shareable SQL link copied!" : "URL hash updated");
  };

  const firstResult = results[0];

  return (
    <div className={cn("space-y-4", fullscreen && "fixed inset-0 z-50 flex flex-col overflow-auto bg-bg p-3 sm:p-4")}>
      {!fullscreen ? <CompilerSwitcherBar activeSlug="sql-online-compiler" /> : null}

      <section className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
        {/* Left Sidebar: Live Schema Inspector */}
        <aside className="min-w-0 overflow-hidden rounded-2xl border border-line bg-panel shadow-soft">
          <div className="flex items-center justify-between border-b border-line bg-panel-2/70 px-4 py-3">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-brand-500" />
              <span className="text-[12.5px] font-extrabold text-ink">SQLite Tables</span>
            </div>
            <button
              type="button"
              onClick={handleResetDb}
              className="icon-btn h-7 w-7"
              title="Reset sample database"
              aria-label="Reset sample database"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-line p-3">
            {loadingEngine ? (
              <div className="flex items-center gap-2 py-6 text-xs text-muted">
                <Spinner className="h-4 w-4 text-brand-500" /> Loading SQLite WASM…
              </div>
            ) : schema.length === 0 ? (
              <p className="py-4 text-xs text-muted">No tables in current database.</p>
            ) : (
              schema.map((tbl) => (
                <div key={tbl.name} className="py-2.5 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => {
                      const q = `SELECT * FROM ${tbl.name};`;
                      setQuery(q);
                      executeQuery(q);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left transition hover:bg-panel-2"
                  >
                    <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-bold text-ink">
                      <Table2 className="h-3.5 w-3.5 text-brand-500" />
                      {tbl.name}
                    </span>
                    <span className="rounded bg-panel-2 px-1.5 py-0.5 font-mono text-[10px] text-muted">
                      {tbl.rowCount} rows
                    </span>
                  </button>
                  <ul className="mt-1.5 space-y-1 pl-4">
                    {tbl.columns.map((col) => (
                      <li
                        key={col.name}
                        className="flex items-center justify-between font-mono text-[11px] text-muted"
                      >
                        <span className="truncate text-ink/85">{col.name}</span>
                        <span className="text-[9.5px] uppercase text-muted">{col.type}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Main SQL Query Editor & Result Table */}
        <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-panel shadow-soft">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line bg-panel-2/70 px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {SAMPLE_QUERIES.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    setQuery(sample.sql);
                    executeQuery(sample.sql);
                  }}
                  className="rounded-lg border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-muted transition hover:border-brand-400 hover:text-ink"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              {queryHistory.length > 1 ? (
                <button
                  type="button"
                  className={cn(
                    "btn btn-sm",
                    showHistory && "!border-brand-500 !text-brand-600 dark:!text-brand-300",
                  )}
                  onClick={() => setShowHistory((v) => !v)}
                  title="Query history"
                >
                  <History className="h-3.5 w-3.5" /> {queryHistory.length}
                </button>
              ) : null}
              <CopyButton text={query} label="Copy SQL" />
              <button
                type="button"
                className="btn btn-sm"
                onClick={handleShare}
                title="Share SQL query link"
              >
                <Share2 className="h-3.5 w-3.5" /> Share
              </button>
              <button
                type="button"
                className="icon-btn h-8 w-8"
                onClick={() => setFullscreen((v) => !v)}
                title={fullscreen ? "Exit fullscreen (Esc)" : "Fullscreen"}
              >
                {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                disabled={loadingEngine}
                onClick={() => executeQuery(query)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand-600 px-4 font-heading text-xs font-bold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5 fill-current" /> Run SQL
              </button>
            </div>
          </div>

          {showHistory && queryHistory.length > 0 ? (
            <div className="border-b border-line bg-panel-2/60 px-4 py-2.5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-muted">
                  Recent SQL queries
                </span>
                <button
                  type="button"
                  className="text-[11px] font-semibold text-muted hover:text-ink"
                  onClick={() => setShowHistory(false)}
                >
                  Close
                </button>
              </div>
              <div className="space-y-1.5">
                {queryHistory.map((q, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setQuery(q);
                      executeQuery(q);
                      setShowHistory(false);
                    }}
                    className="block w-full truncate rounded-lg border border-line bg-panel px-2.5 py-1.5 text-left font-mono text-[11px] text-ink hover:border-brand-500/50"
                  >
                    {q.replace(/\s+/g, " ")}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* SQL Input */}
          <div className="border-b border-line bg-[#0f1117]">
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                  e.preventDefault();
                  executeQuery(query);
                }
              }}
              rows={7}
              spellCheck={false}
              aria-label="SQL query editor"
              className="w-full resize-y border-0 bg-transparent p-4 font-mono text-[13.5px] leading-relaxed text-zinc-100 !outline-none focus:!outline-none focus-visible:!outline-none focus:ring-0"
              placeholder="SELECT * FROM Customers;"
            />
          </div>

          {/* Results Section */}
          <div className="p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-extrabold text-ink">Query Output</span>
                <span className="font-mono text-[11px] text-muted">
                  {elapsedMs !== null ? statusMessage : "Run a SQL query"}
                </span>
              </div>

              {firstResult ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      downloadText(toCsv(firstResult), "zestbench-query.csv", "text/csv");
                      toast("Downloaded CSV");
                    }}
                  >
                    <Download className="h-3.5 w-3.5" /> CSV
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      const objects = firstResult.values.map((row) =>
                        Object.fromEntries(firstResult.columns.map((c, idx) => [c, row[idx]])),
                      );
                      downloadText(
                        JSON.stringify(objects, null, 2),
                        "zestbench-query.json",
                        "application/json",
                      );
                      toast("Downloaded JSON");
                    }}
                  >
                    <Download className="h-3.5 w-3.5" /> JSON
                  </button>
                </div>
              ) : null}
            </div>

            {engineError ? (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-300">
                {engineError}
              </div>
            ) : queryError ? (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 font-mono text-xs text-red-600 dark:text-red-300">
                SQLite Error: {queryError}
              </div>
            ) : results.length > 0 ? (
              <div className="space-y-4">
                {results.map((set, setIdx) => (
                  <div
                    key={setIdx}
                    className="overflow-x-auto rounded-xl border border-line bg-panel-2/40"
                  >
                    <table className="w-full border-collapse text-left font-mono text-[12px]">
                      <thead>
                        <tr className="border-b border-line bg-panel-2">
                          {set.columns.map((col) => (
                            <th
                              key={col}
                              className="whitespace-nowrap px-3.5 py-2.5 text-[11px] font-extrabold uppercase tracking-wider text-muted"
                            >
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {set.values.map((row, rowIdx) => (
                          <tr key={rowIdx} className="hover:bg-panel-2/60">
                            {row.map((cell, cellIdx) => (
                              <td
                                key={cellIdx}
                                className="whitespace-nowrap px-3.5 py-2 text-ink"
                              >
                                {cell === null ? (
                                  <span className="italic text-muted">NULL</span>
                                ) : (
                                  String(cell)
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-line bg-panel-2/50 p-6 text-center text-xs text-muted">
                {statusMessage}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-panel-2 px-4 py-2.5 text-[11px] text-muted">
            <span>Powered by local SQLite WebAssembly (sql.js) · Zero server uploads</span>
            <span>Shortcut: Ctrl+Enter to run query</span>
          </div>
        </div>
      </section>
    </div>
  );
}
