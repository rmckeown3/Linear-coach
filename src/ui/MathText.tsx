import type { ReactNode } from "react";

function Fraction({ numerator, denominator }: { numerator: string; denominator: string }) {
  const negative = numerator.startsWith("-");
  const top = negative ? numerator.slice(1) : numerator;
  return (
    <span className="frac-wrap">
      {negative ? <span className="op">−</span> : null}
      <span className="frac" aria-label={`${numerator}/${denominator}`}>
        <span>{top}</span>
        <span className="bar" />
        <span>{denominator}</span>
      </span>
    </span>
  );
}

function MathBits({ text }: { text: string }) {
  const tokens = text.match(/(\(-?\d+\/-?\d+\)|-?\d+\/-?\d+|[A-Za-z]+|\d+(?:\.\d+)?|.)/g) ?? [text];
  return (
    <span className="math">
      {tokens.map((token, index) => {
        const wrapped = token.match(/^\((-?\d+)\/(-?\d+)\)$/);
        const bare = token.match(/^(-?\d+)\/(-?\d+)$/);
        const fraction = wrapped ?? bare;
        if (fraction) {
          const numerator = fraction[1] ?? "";
          const denominator = fraction[2] ?? "";
          if (denominator.startsWith("-") && !numerator.startsWith("-")) {
            return <Fraction key={index} numerator={`-${numerator}`} denominator={denominator.slice(1)} />;
          }
          if (denominator.startsWith("-") && numerator.startsWith("-")) {
            return <Fraction key={index} numerator={numerator.slice(1)} denominator={denominator.slice(1)} />;
          }
          return <Fraction key={index} numerator={numerator} denominator={denominator.replace("-", "")} />;
        }
        if (token === "-") return <span key={index} className="op">−</span>;
        if (token === "*") return null;
        if (/^[A-Za-z]+$/.test(token)) return <i key={index}>{token}</i>;
        return <span key={index}>{token}</span>;
      })}
    </span>
  );
}

export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\[\[.*?\]\])/g);
  const nodes: ReactNode[] = [];
  parts.forEach((part, index) => {
    if (!part) return;
    if (part.startsWith("[[") && part.endsWith("]]")) {
      nodes.push(<MathBits key={index} text={part.slice(2, -2)} />);
      return;
    }
    part.split("\n").forEach((line, lineIndex) => {
      if (lineIndex > 0) nodes.push(<br key={`${index}-br-${lineIndex}`} />);
      nodes.push(<span key={`${index}-${lineIndex}`}>{line}</span>);
    });
  });
  return <>{nodes}</>;
}
