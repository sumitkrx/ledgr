// Bilingual text, Hindi first. Hindi is the main text, English is the smaller subtext.
// stacked (default): English on a smaller line below. inline: English right after, in lighter text.
export default function Bi({ en, hi, inline = false }) {
  if (!hi) return <>{en}</>;
  if (inline) {
    return (
      <span className="bi-inline">
        <span className="bi-hi" lang="hi">{hi}</span>
        <span className="bi-en-inline">{en}</span>
      </span>
    );
  }
  return (
    <span className="bi">
      <span className="bi-main" lang="hi">{hi}</span>
      <span className="bi-sub">{en}</span>
    </span>
  );
}

// A sentence/paragraph: Hindi line, then English line in smaller muted text.
export function BiText({ en, hi, className = '', style }) {
  return (
    <p className={'bi-text ' + className} style={style}>
      <span className="bi-text-hi" lang="hi">{hi}</span>
      <span className="bi-text-en">{en}</span>
    </p>
  );
}
