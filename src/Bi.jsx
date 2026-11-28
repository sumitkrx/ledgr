// Bilingual text, Hindi first. Hindi is the main text, English the smaller subtext.
// The English line uses the current colour at lower opacity, so it reads well on any surface.

// stacked (default): English on a smaller line below. inline: English right after, lighter.
export default function Bi({ en, hi, inline = false, className = '' }) {
  if (!hi) return <span className={className}>{en}</span>;
  if (inline) {
    return (
      <span className={className}>
        <span lang="hi">{hi}</span>
        {en && <span className="ml-1.5 text-[0.82em] font-normal opacity-55">· {en}</span>}
      </span>
    );
  }
  return (
    <span className={'inline-flex min-w-0 flex-col leading-tight ' + className}>
      <span lang="hi" className="text-[1.04em]">{hi}</span>
      {en && <span className="mt-px text-[0.74em] font-normal opacity-55">{en}</span>}
    </span>
  );
}

// A sentence/paragraph: Hindi line, then English line in smaller muted text.
export function BiText({ en, hi, className = '' }) {
  return (
    <p className={'m-0 ' + className}>
      <span lang="hi" className="block">{hi}</span>
      {en && <span className="mt-0.5 block text-[0.86em] opacity-60">{en}</span>}
    </p>
  );
}
