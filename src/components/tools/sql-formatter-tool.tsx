"use client";

import { Download, RotateCcw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CodeBlock,
  CopyButton,
  Segmented,
  Toggle,
  useToast,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { downloadText } from "@/lib/utils";

type KeywordCase = "upper" | "lower" | "preserve";
type IndentStyle = "2" | "4";

const SAMPLE_QUERIES: Array<{ name: string; sql: string }> = [
  {
    name: "Analytics JOIN + CTE",
    sql: `with active_users as (select id, name, plan from users where active = true and deleted_at is null) select u.id, u.name, count(o.id) as total_orders, sum(o.amount) as revenue from active_users u left join orders o on o.user_id = u.id where o.created_at >= '2026-01-01' and o.status in ('paid', 'settled') group by u.id, u.name having sum(o.amount) > 100 order by revenue desc limit 25;`,
  },
  {
    name: "CREATE TABLE Schema",
    sql: `create table tool_runs (id serial primary key, slug varchar(120) not null, language varchar(32) not null, duration_ms integer default 0, created_at timestamp default current_timestamp);`,
  },
  {
    name: "UPDATE with Subquery",
    sql: `update accounts set tier = 'pro', updated_at = now() where id in (select account_id from subscriptions where status = 'active' and seats >= 5);`,
  },
];

const MAJOR_CLAUSES = [
  "LEFT OUTER JOIN",
  "RIGHT OUTER JOIN",
  "FULL OUTER JOIN",
  "INNER JOIN",
  "LEFT JOIN",
  "RIGHT JOIN",
  "CROSS JOIN",
  "GROUP BY",
  "ORDER BY",
  "INSERT INTO",
  "DELETE FROM",
  "CREATE TABLE",
  "UNION ALL",
  "SELECT",
  "FROM",
  "WHERE",
  "HAVING",
  "LIMIT",
  "OFFSET",
  "VALUES",
  "UPDATE",
  "SET",
  "UNION",
  "WITH",
  "JOIN",
];

const SQL_KEYWORDS = new Set([
  "SELECT", "FROM", "WHERE", "AND", "OR", "NOT", "IN", "IS", "NULL", "AS",
  "JOIN", "INNER", "LEFT", "RIGHT", "FULL", "OUTER", "CROSS", "ON", "USING",
  "GROUP", "BY", "HAVING", "ORDER", "ASC", "DESC", "LIMIT", "OFFSET", "WITH",
  "UNION", "ALL", "DISTINCT", "CASE", "WHEN", "THEN", "ELSE", "END", "EXISTS",
  "BETWEEN", "LIKE", "ILIKE", "INSERT", "INTO", "VALUES", "UPDATE", "SET",
  "DELETE", "CREATE", "TABLE", "INDEX", "PRIMARY", "KEY", "FOREIGN", "REFERENCES",
  "DEFAULT", "VARCHAR", "INTEGER", "SERIAL", "BOOLEAN", "TIMESTAMP", "TEXT",
  "TRUE", "FALSE", "COUNT", "SUM", "AVG", "MIN", "MAX", "COALESCE", "NOW",
  "CURRENT_TIMESTAMP",
]);

function formatSqlQuery(
  raw: string,
  keywordCase: KeywordCase,
  indentSize: number,
  minify: boolean,
): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  // Extract string literals & comments into placeholders so formatting never alters them
  const literals: string[] = [];
  let protectedSql = trimmed.replace(
    /('(?:''|[^'])*'|"(?:""|[^"])*"|--[^\n]*|\/\*[\s\S]*?\*\/)/g,
    (match) => {
      const idx = literals.length;
      literals.push(match);
      return `__SQL_LIT_${idx}__`;
    },
  );

  // Normalize whitespace
  protectedSql = protectedSql.replace(/\s+/g, " ").trim();

  // Case SQL keywords
  if (keywordCase !== "preserve") {
    protectedSql = protectedSql.replace(/\b([A-Za-z_]+)\b/g, (word) => {
      if (SQL_KEYWORDS.has(word.toUpperCase())) {
        return keywordCase === "upper" ? word.toUpperCase() : word.toLowerCase();
      }
      return word;
    });
  }

  if (minify) {
    return protectedSql
      .replace(/\s*,\s*/g, ", ")
      .replace(/\(\s+/g, "(")
      .replace(/\s+\)/g, ")")
      .replace(/__SQL_LIT_(\d+)__/g, (_, i: string) => literals[Number(i)] ?? "");
  }

  const indent = " ".repeat(indentSize);

  // Insert newlines before major clauses (case-insensitive)
  for (const clause of MAJOR_CLAUSES) {
    const re = new RegExp(`(?<!^)\\s+\\b(${clause.replace(/ /g, "\\s+")})\\b`, "gi");
    protectedSql = protectedSql.replace(re, "\n$1");
  }

  // Indent AND / OR onto new lines
  protectedSql = protectedSql.replace(/\s+\b(AND|OR)\b/gi, `\n${indent}$1`);

  // Format comma-separated lists after SELECT cleanly
  const formattedLines = protectedSql.split("\n").flatMap((line) => {
    const clean = line.trim();
    if (/^SELECT\b/i.test(clean) && clean.includes(",") && !clean.includes("(")) {
      const match = clean.match(/^(SELECT(?:\s+DISTINCT)?)\s+([\s\S]+)$/i);
      if (match) {
        const cols = match[2].split(/\s*,\s*/);
        if (cols.length > 1) {
          return [match[1], ...cols.map((c, idx) => `${indent}${c}${idx < cols.length - 1 ? "," : ""}`)];
        }
      }
    }
    return [clean];
  });

  return formattedLines
    .join("\n")
    .replace(/__SQL_LIT_(\d+)__/g, (_, i: string) => literals[Number(i)] ?? "");
}

export function SqlFormatterTool() {
  const toast = useToast();
  const [sqlInput, setSqlInput] = useState(SAMPLE_QUERIES[0].sql);
  const [keywordCase, setKeywordCase] = useState<KeywordCase>("upper");
  const [indent, setIndent] = useState<IndentStyle>("2");
  const [minify, setMinify] = useState(false);

  const formatted = useMemo(
    () => formatSqlQuery(sqlInput, keywordCase, Number(indent), minify),
    [indent, keywordCase, minify, sqlInput],
  );

  const stats = useMemo(() => {
    const upper = sqlInput.toUpperCase();
    const joins = (upper.match(/\bJOIN\b/g) ?? []).length;
    const selects = (upper.match(/\bSELECT\b/g) ?? []).length;
    return {
      joins,
      selects,
      lines: formatted ? formatted.split("\n").length : 0,
      chars: formatted.length,
    };
  }, [formatted, sqlInput]);

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Raw SQL query"
            meta="Paste PostgreSQL, MySQL, or SQLite queries to beautify or minify locally"
            actions={
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSqlInput("")}>
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            }
            footer={
              <PreviewFooter>
                Preserves string literals and comments safely · 100% browser-side
              </PreviewFooter>
            }
          >
            <textarea
              value={sqlInput}
              onChange={(e) => setSqlInput(e.target.value)}
              rows={6}
              spellCheck={false}
              aria-label="Raw SQL query"
              placeholder="select * from users where active = true order by created_at desc;"
              className="input font-mono text-[12px] leading-relaxed"
            />
          </PreviewCard>

          <PreviewCard
            title={minify ? "Minified SQL" : "Formatted SQL"}
            meta="Clean clause indentation and consistent keyword casing"
            actions={
              formatted ? (
                <div className="flex items-center gap-1.5">
                  <CopyButton text={formatted} label="Copy SQL" variant="primary" />
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      downloadText(formatted, "query.sql", "application/sql");
                      toast("Downloaded query.sql");
                    }}
                  >
                    <Download className="h-3.5 w-3.5" /> .sql
                  </button>
                </div>
              ) : null
            }
          >
            <CodeBlock
              code={formatted || "-- Paste a SQL query above to format"}
              label={minify ? "MINIFIED SQL" : "FORMATTED SQL"}
              language="sql"
              maxHeight={420}
            />
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="SQL formatting"
          subtitle="Casing, indentation & samples"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setSqlInput(SAMPLE_QUERIES[0].sql);
                setKeywordCase("upper");
                setIndent("2");
                setMinify(false);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Keyword casing">
            <Segmented<KeywordCase>
              ariaLabel="SQL keyword casing"
              value={keywordCase}
              onChange={setKeywordCase}
              options={[
                { value: "upper", label: "UPPER" },
                { value: "lower", label: "lower" },
                { value: "preserve", label: "Keep" },
              ]}
            />
            <Segmented<IndentStyle>
              ariaLabel="SQL indent width"
              value={indent}
              onChange={setIndent}
              options={[
                { value: "2", label: "2 Spaces" },
                { value: "4", label: "4 Spaces" },
              ]}
            />
            <Toggle
              label="Minify to single line"
              hint="Collapses formatting for compact logs or URLs"
              checked={minify}
              onChange={setMinify}
            />
          </ControlSection>

          <ControlSection title="Starter queries">
            <div className="grid grid-cols-1 gap-1.5">
              {SAMPLE_QUERIES.map((q) => (
                <button
                  key={q.name}
                  type="button"
                  onClick={() => setSqlInput(q.sql)}
                  className="rounded-xl border border-line bg-panel px-3 py-2 text-left text-xs font-bold text-ink transition hover:border-accent hover:text-accent"
                >
                  {q.name}
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Query stats">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="SELECTs" value={stats.selects} />
              <MiniStat label="JOINs" value={stats.joins} />
              <MiniStat label="Lines" value={stats.lines} />
              <MiniStat label="Chars" value={stats.chars} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
