/**
 * A deliberately tiny markdown renderer for lesson text stored as data. Supports:
 * paragraphs, ## / ### headings, "- " and "1. " lists, **bold**, *italic*, `code`,
 * $inline tex$, [text](url) links and [[glossary-id|text]] glossary terms.
 * Write a literal dollar sign as \$ (author lesson text with String.raw so backslashes survive).
 */
import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Tex } from '../../components/MathPanel';
import { Term } from '../../components/Term';

const INLINE = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\$[^$]+\$|\[\[[^\]]+\]\]|\[[^\]]+\]\([^)]+\))/g;

const DOLLAR = '\u0001';
const restore = (s: string) => s.split(DOLLAR).join('$');

export function renderInline(text: string): ReactNode[] {
  const parts = text.replace(/\\\$/g, DOLLAR).split(INLINE);
  return parts.map((part, i) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**'))
      return <strong key={i}>{renderInline(part.slice(2, -2))}</strong>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2)
      return <em key={i}>{restore(part.slice(1, -1))}</em>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={i}>{restore(part.slice(1, -1))}</code>;
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2)
      return <Tex key={i}>{part.slice(1, -1).split(DOLLAR).join('\\$')}</Tex>;
    if (part.startsWith('[[') && part.endsWith(']]')) {
      const [id, label] = part.slice(2, -2).split('|');
      return (
        <Term key={i} id={id}>
          {label ?? undefined}
        </Term>
      );
    }
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) {
      const [, label, href] = link;
      return href.startsWith('/') ? (
        <Link key={i} to={href}>
          {label}
        </Link>
      ) : (
        <a key={i} href={href} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      );
    }
    return <Fragment key={i}>{restore(part)}</Fragment>;
  });
}

export function Markdown({ text, className = '' }: { text: string; className?: string }) {
  const blocks = text.trim().split(/\n\s*\n/);
  return (
    <div className={`prose-lab ${className}`}>
      {blocks.map((block, i) => {
        const lines = block.split('\n').map((l) => l.trim());
        if (lines[0].startsWith('### ')) return <h3 key={i}>{renderInline(lines[0].slice(4))}</h3>;
        if (lines[0].startsWith('## ')) return <h2 key={i}>{renderInline(lines[0].slice(3))}</h2>;
        if (lines.every((l) => l.startsWith('- ')))
          return (
            <ul key={i}>
              {lines.map((l, j) => (
                <li key={j}>{renderInline(l.slice(2))}</li>
              ))}
            </ul>
          );
        if (lines.every((l) => /^\d+\.\s/.test(l)))
          return (
            <ol key={i}>
              {lines.map((l, j) => (
                <li key={j}>{renderInline(l.replace(/^\d+\.\s/, ''))}</li>
              ))}
            </ol>
          );
        return <p key={i}>{renderInline(lines.join(' '))}</p>;
      })}
    </div>
  );
}
