import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { remarkMahjongTiles } from "@/lib/remark-mahjong-tiles";
import { parseShortcode } from "@/lib/mahjong/shortcode";
import { InlineTile } from "@/features/trainer/InlineTile";
import { extractToc } from "@/lib/markdown-toc";
import { RuleIllustration } from "./RuleIllustration";

interface Props {
  content: string;
  tocContent?: string;
}

export function MarkdownRenderer({ content, tocContent }: Props) {
  const toc = extractToc(tocContent ?? content);
  const headingLines = content
    .split("\n")
    .map((line, index) => ({ line, number: index + 1 }))
    .filter(({ line }) => /^(#{2,4})\s+/.test(line));
  const headingIdsByLine = new Map(
    headingLines.map(({ number }, index) => [
      number,
      toc[index]?.id ?? `section-${index + 1}`,
    ]),
  );
  const headingId = (node: unknown) => {
    const line = (node as { position?: { start?: { line?: number } } })?.position
      ?.start?.line;
    return line ? headingIdsByLine.get(line) : undefined;
  };

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMahjongTiles]}
      components={{
        h1: ({ children }) => (
          <h1 className="mb-4 mt-8 text-2xl font-bold text-stone-900 first:mt-0">
            {children}
          </h1>
        ),
        h2: ({ children, node }) => {
          const id = headingId(node);
          return (
            <h2
              id={id}
              className="mb-3 mt-6 scroll-mt-24 text-xl font-semibold text-primary-dark"
            >
              {children}
            </h2>
          );
        },
        h3: ({ children, node }) => {
          const id = headingId(node);
          return (
            <h3
              id={id}
              className="mb-2 mt-4 scroll-mt-24 text-lg font-semibold text-stone-800"
            >
              {children}
            </h3>
          );
        },
        h4: ({ children, node }) => {
          const id = headingId(node);
          return (
            <h4
              id={id}
              className="mb-2 mt-4 scroll-mt-24 text-lg font-semibold text-stone-800"
            >
              {children}
            </h4>
          );
        },
        p: ({ children }) => (
          <p className="mb-3 leading-relaxed text-stone-700">{children}</p>
        ),
        ul: ({ children }) => (
          <ul className="mb-3 list-disc space-y-1 pl-6 text-stone-700">
            {children}
          </ul>
        ),
        ol: ({ children }) => (
          <ol className="mb-3 list-decimal space-y-1 pl-6 text-stone-700">
            {children}
          </ol>
        ),
        li: ({ children }) => (
          <li className="leading-relaxed">{children}</li>
        ),
        table: ({ children }) => (
          <div className="mb-4 overflow-x-auto rounded-lg border border-border">
            <table className="min-w-full text-sm">{children}</table>
          </div>
        ),
        thead: ({ children }) => (
          <thead className="bg-amber-50/50">{children}</thead>
        ),
        th: ({ children }) => (
          <th className="border-b border-border px-4 py-2.5 text-left font-semibold text-stone-800 first:min-w-16">
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td className="border-b border-border px-4 py-2.5 text-stone-700 first:min-w-16">
            {children}
          </td>
        ),
        strong: ({ children }) => (
          <strong className="font-semibold text-stone-900">{children}</strong>
        ),
        a: ({ href, children }) => (
          <a
            href={href}
            className="text-accent-dark underline decoration-current underline-offset-4 transition-colors hover:text-primary-dark focus-visible:outline-2 focus-visible:outline-primary"
            target={href?.startsWith("http") ? "_blank" : undefined}
            rel={href?.startsWith("http") ? "noopener noreferrer" : undefined}
          >
            {children}
          </a>
        ),
        code: ({ children, className }) => {
          const isInline = !className;
          if (isInline) {
            const text = typeof children === "string" ? children : String(children ?? "");
            if (text.startsWith("mj:")) {
              const code = text.slice(3);
              const tile = parseShortcode(code);
              if (tile) return <InlineTile tile={tile} />;
            }
            return (
              <code className="rounded-md bg-amber-50 px-1.5 py-0.5 text-sm font-mono text-primary-dark">
                {children}
              </code>
            );
          }
          return (
            <pre className="mb-4 overflow-x-auto rounded-lg bg-stone-900 p-4 text-sm text-amber-50">
              <code className={className}>{children}</code>
            </pre>
          );
        },
        blockquote: ({ children }) => (
          <blockquote className="mb-3 border-l-4 border-amber-400 bg-amber-50/50 px-4 py-2 text-stone-700 italic">
            {children}
          </blockquote>
        ),
        hr: () => <hr className="my-6 border-border" />,
        img: ({ src, alt }) => {
          if (!src || typeof src !== "string") return null;
          return <RuleIllustration src={src} alt={alt ?? ""} />;
        },
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
