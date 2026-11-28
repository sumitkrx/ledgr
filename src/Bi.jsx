// Bilingual text, Hindi first. Hindi is the main text, English the smaller subtext.
// The English line uses the current colour at lower opacity, so it reads well on any surface.

// stacked (default): English on a smaller line below. inline: English right after, lighter.
export default function Bi({ en, hi, inline = false, className = '' }) {
  if (!hi) return <span className={className}>{en}</span>;
  // inline="sm": stacked on phones (saves width), inline from the sm breakpoint up
  if (inline === 'sm') {
    return (
      <span className={'inline-flex min-w-0 flex-col items-center leading-tight sm:inline sm:leading-[inherit] ' + className}>
        <span lang="hi" className="leading-tight sm:leading-[inherit]">{hi}</span>
        {en && <span className="text-[0.72em] font-normal opacity-55 sm:ml-1.5 sm:text-[0.82em]"><span className="hidden sm:inline">· </span>{en}</span>}
      </span>
    );
  }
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

// Toolbar button label: a short stacked label on phones, the usual inline label from sm up.
export function BiTool({ hi, en, short, shortEn }) {
  return (
    <>
      <span className="flex min-w-0 max-w-full flex-col items-center leading-tight sm:hidden">
        <span lang="hi" className="max-w-full truncate leading-tight">{short || hi}</span>
        <span className="max-w-full truncate text-[0.72em] font-normal opacity-55">{shortEn || en}</span>
      </span>
      <Bi hi={hi} en={en} inline className="hidden sm:inline" />
    </>
  );
}

// Phones: icon above the label, in equal columns. sm and up: a normal inline button.
export const TOOL_BUTTON = 'min-w-0 flex-col gap-1 px-1 py-2 text-[0.8125rem] sm:flex-row sm:gap-2 sm:px-3 sm:py-0 sm:text-sm';

// A sentence/paragraph: Hindi line, then English line in smaller muted text.
export function BiText({ en, hi, className = '' }) {
  return (
    <p className={'m-0 ' + className}>
      <span lang="hi" className="block">{hi}</span>
      {en && <span className="mt-0.5 block text-[0.86em] opacity-60">{en}</span>}
    </p>
  );
}
