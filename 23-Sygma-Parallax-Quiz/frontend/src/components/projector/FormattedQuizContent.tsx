import { Fragment } from 'react';

type Segment =
  | { type: 'text'; value: string }
  | { type: 'inline-code'; value: string }
  | { type: 'code-block'; value: string; lang?: string };

// Conservative detection for unfenced multi-line or clearly syntax-heavy code snippets.
const CODE_HINT_REGEX =
  /(?:=>|\{\s*$|\}\s*$|;\s*$|\b(?:const|let|var|function|return|import|export|class|def|elif|print|console\.|SELECT|FROM|WHERE|public|private|void|#include)\b|\b[a-zA-Z_]\w*\s*\([^)]*\)\s*[{:]?)/m;

export function hasFencedCode(content: string): boolean {
  return /```[\s\S]*?```/.test(content);
}

export function looksLikePlainCodeBlock(content: string): boolean {
  const lines = content.split('\n');
  if (lines.length < 2) return false;
  const trimmed = content.trim();
  if (!trimmed) return false;
  const indentedLines = lines.filter((line) => /^(?: {2,}|\t)/.test(line)).length;
  return indentedLines >= 1 || CODE_HINT_REGEX.test(trimmed);
}

export function looksLikeShortCode(content: string): boolean {
  const trimmed = content.trim();
  if (!trimmed || trimmed.includes('\n')) return false;
  // Detect compact code/expression options without treating normal English parentheticals like "Paris (France)" as code.
  if (/[{}[\];=<>]|=>/.test(trimmed)) return true;
  if (/^\s*(?:O\([^)]+\)|--[a-z]|\/[a-z]|[a-z_]\w*\.[a-z_]\w*)/i.test(trimmed)) return true;
  if (/^[a-zA-Z_$][\w$.]*\([^)]*\)$/.test(trimmed)) return true;
  return false;
}

export function parseFormattedSegments(content: string): Segment[] {
  const segments: Segment[] = [];
  const fenceRegex = /```([a-zA-Z0-9_+-]*)\r?\n?([\s\S]*?)```/g;
  let lastIndex = 0;

  for (const match of content.matchAll(fenceRegex)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      pushInlineSegments(content.slice(lastIndex, start), segments);
    }
    const lang = match[1]?.trim() || undefined;
    const rawCode = (match[2] ?? '').replace(/^\r?\n|\r?\n$/g, '');
    segments.push({ type: 'code-block', value: rawCode, lang });
    lastIndex = start + match[0].length;
  }

  if (lastIndex < content.length) {
    pushInlineSegments(content.slice(lastIndex), segments);
  }

  return segments;
}

function pushInlineSegments(text: string, out: Segment[]) {
  const inlineRegex = /`([^`\n]+)`/g;
  let lastIndex = 0;

  for (const match of text.matchAll(inlineRegex)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      out.push({ type: 'text', value: text.slice(lastIndex, start) });
    }
    out.push({ type: 'inline-code', value: match[1] ?? '' });
    lastIndex = start + match[0].length;
  }

  if (lastIndex < text.length) {
    out.push({ type: 'text', value: text.slice(lastIndex) });
  }
}

interface FormattedQuizContentProps {
  content: string;
  mode: 'question' | 'option';
}

/**
 * Safely renders Quizloom plain-text strings with support for:
 * - Fenced code blocks (```...```)
 * - Inline code (`...`)
 * - Unfenced multi-line code snippets & technical expressions
 * Never uses dangerouslySetInnerHTML.
 */
export function FormattedQuizContent({ content, mode }: FormattedQuizContentProps) {
  const hasFence = hasFencedCode(content);
  const hasInline = /`[^`\n]+`/.test(content);

  // Unfenced multi-line code question or option
  if (!hasFence && !hasInline && looksLikePlainCodeBlock(content)) {
    return (
      <pre
        className={`font-mono whitespace-pre-wrap break-words text-left text-[#EDE6FF] ${
          mode === 'question'
            ? 'mx-auto max-w-4xl rounded-xl border border-lavender/20 bg-[#120926]/90 px-5 py-3.5 text-[clamp(0.95rem,2.15dvh,1.45rem)] leading-[1.45]'
            : 'w-full text-[clamp(0.95rem,2.1dvh,1.35rem)] leading-[1.35]'
        }`}
      >
        <code>{content.trim()}</code>
      </pre>
    );
  }

  // Unfenced single-line code expression inside an answer option
  if (mode === 'option' && !hasFence && !hasInline && looksLikeShortCode(content)) {
    return (
      <code className="font-mono whitespace-pre-wrap break-words text-[#F4EFFF]">
        {content}
      </code>
    );
  }

  const segments = parseFormattedSegments(content);

  if (mode === 'question') {
    const hasBlock = segments.some((s) => s.type === 'code-block');
    return (
      <div className={hasBlock ? 'space-y-3 text-center' : 'whitespace-pre-wrap break-words'}>
        {segments.map((seg, idx) => {
          if (seg.type === 'code-block') {
            return (
              <pre
                key={idx}
                className="mx-auto max-w-4xl overflow-x-auto rounded-xl border border-lavender/25 bg-[#120926]/92 px-5 py-3 text-left font-mono text-[clamp(0.92rem,2.1dvh,1.4rem)] leading-[1.45] whitespace-pre-wrap break-words text-[#EDE6FF]"
              >
                <code>{seg.value}</code>
              </pre>
            );
          }
          if (seg.type === 'inline-code') {
            return (
              <code
                key={idx}
                className="mx-0.5 inline-block rounded-md border border-lavender/25 bg-[#120926]/90 px-2 py-0.5 font-mono text-[0.86em] font-semibold text-[#E6DAFF]"
              >
                {seg.value}
              </code>
            );
          }
          const trimmedText = hasBlock ? seg.value.trim() : seg.value;
          if (!trimmedText) return null;
          return <Fragment key={idx}>{trimmedText}</Fragment>;
        })}
      </div>
    );
  }

  // Option mode with inline or fenced code
  return (
    <span className="whitespace-pre-wrap break-words">
      {segments.map((seg, idx) => {
        if (seg.type === 'code-block') {
          return (
            <code
              key={idx}
              className="block rounded-lg border border-lavender/20 bg-[#120926]/85 px-3 py-1.5 font-mono text-[0.88em] leading-[1.35] whitespace-pre-wrap break-words text-[#EDE6FF]"
            >
              {seg.value}
            </code>
          );
        }
        if (seg.type === 'inline-code') {
          return (
            <code
              key={idx}
              className="mx-0.5 inline-block rounded border border-lavender/25 bg-[#120926]/85 px-1.5 py-0.5 font-mono text-[0.9em] text-[#E6DAFF]"
            >
              {seg.value}
            </code>
          );
        }
        return <Fragment key={idx}>{seg.value}</Fragment>;
      })}
    </span>
  );
}
