import { useRef, useState } from 'react';
import Bi, { BiText, BiTool } from './Bi';
import Icon from './Icon';
import { toast } from './notify';
import { COLUMNS, downloadTemplate, importAsNewProjects, readExpenses, sameKey, saveExpenses, summarize } from './csv';
import { inr, PROJECT_TYPES } from './utils';
import { Button, Dialog, Spinner } from './ui';
import { cx } from './tokens';

/*
  "Upload CSV" button + the confirm dialog that follows.
  - With `project`: adds the rows to that project, skipping ones it already has.
  - Without: makes one new project for each project name in the file.
*/
export default function CsvImport({ user, project, existing = [], className, size = 'md', variant = 'secondary', compact = false }) {
  const input = useRef(null);
  const [parsed, setParsed] = useState(null); // { file, entries, errors, duplicates }
  const [saving, setSaving] = useState(false);

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = ''; // so picking the same file again still fires
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error('फ़ाइल बहुत बड़ी है', 'CSV must be under 5 MB');
    try {
      const text = await file.text();
      const { entries, errors } = readExpenses(text, {
        defaultProject: project?.name || file.name.replace(/\.[^.]+$/, ''),
        defaultType: project?.type || 'other',
      });
      let keep = entries;
      let duplicates = 0;
      if (project) {
        const have = new Set(existing.map(sameKey));
        keep = entries.filter((x) => !have.has(sameKey(x.data)));
        duplicates = entries.length - keep.length;
      }
      setParsed({ file: file.name, entries: keep, errors, duplicates });
    } catch (err) {
      toast.fail('फ़ाइल नहीं पढ़ी जा सकी', err);
    }
  }

  async function run() {
    setSaving(true);
    try {
      if (project) {
        await saveExpenses(project.id, parsed.entries.map((e) => e.data), user);
        toast.success(`${parsed.entries.length} एंट्री जोड़ी गईं`, `Imported ${parsed.entries.length} entries`);
      } else {
        const made = await importAsNewProjects(parsed.entries, user);
        const n = made.reduce((s, p) => s + p.count, 0);
        toast.success(`${made.length} प्रोजेक्ट बने`, `${made.length} project${made.length === 1 ? '' : 's'} · ${n} entries imported`);
        if (made.length === 1) location.hash = '#/p/' + made[0].id;
      }
      setParsed(null);
    } catch (err) {
      toast.fail('इम्पोर्ट नहीं हो सका', err);
    } finally {
      setSaving(false);
    }
  }

  const groups = parsed ? summarize(parsed.entries) : [];
  const total = groups.reduce((s, g) => s + g.total, 0);

  return (
    <>
      <input ref={input} type="file" accept=".csv,text/csv" className="hidden" onChange={pick} />
      <Button variant={variant} size={size} className={className} onClick={() => input.current?.click()} title="CSV फ़ाइल से एंट्री लाएँ · Upload a CSV">
        <Icon name="upload" size={16} /> {compact ? <BiTool en="Upload CSV" hi="CSV अपलोड" short="अपलोड" shortEn="CSV" /> : <Bi en="Upload CSV" hi="CSV अपलोड" inline />}
      </Button>

      <Dialog open={!!parsed} onClose={() => !saving && setParsed(null)} title={<Bi en="Upload CSV" hi="CSV अपलोड करें" />}>
        {parsed && (
          <div className="flex flex-col gap-4 px-5 pt-5 sm:px-6">
            <p className="m-0 flex items-center gap-2 text-sm text-zinc-500">
              <Icon name="sheet" size={16} /> <span className="truncate">{parsed.file}</span>
            </p>

            {groups.length > 0 ? (
              <ul className="m-0 flex list-none flex-col divide-y divide-black/[0.06] rounded-2xl p-0 ring-1 ring-inset ring-black/[0.06]">
                {groups.map((g) => {
                  const t = PROJECT_TYPES[project?.type || g.type] || PROJECT_TYPES.other;
                  return (
                    <li key={g.name} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <div className="truncate font-medium text-zinc-900">{project ? project.name : g.name}</div>
                        <div className="text-xs text-zinc-500">
                          {project ? <Bi en="adding to this project" hi="इस प्रोजेक्ट में" inline /> : <Bi en={`new project · ${t.label}`} hi={`नया प्रोजेक्ट · ${t.hi}`} inline />}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="num font-semibold text-zinc-900">{inr(g.total)}</div>
                        <div className="text-xs text-zinc-500"><Bi hi={`${g.count} एंट्री`} en="entries" inline /></div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <BiText className="rounded-2xl bg-zinc-50 px-4 py-3 text-sm text-zinc-600" hi="जोड़ने के लिए कोई नई एंट्री नहीं" en="Nothing new to import." />
            )}

            {parsed.duplicates > 0 && (
              <Notice tone="info" icon="info">
                <Bi hi={`${parsed.duplicates} एंट्री पहले से हैं, छोड़ दी जाएँगी`} en={`${parsed.duplicates} already in this project — skipped`} />
              </Notice>
            )}

            {parsed.errors.length > 0 && (
              <Notice tone="warn" icon="alert">
                <Bi hi={`${parsed.errors.length} पंक्तियाँ छोड़ी गईं`} en={`${parsed.errors.length} row${parsed.errors.length === 1 ? '' : 's'} skipped`} />
                <ul className="mb-0 mt-1.5 max-h-28 overflow-y-auto pl-4 text-xs">
                  {parsed.errors.slice(0, 50).map((e) => <li key={e.line}>Line {e.line}: {e.message}</li>)}
                </ul>
              </Notice>
            )}

            <p className="m-0 text-xs text-zinc-500">
              <Bi hi="कॉलम" en="Columns" inline />: <span className="font-mono text-[0.6875rem]">{COLUMNS.slice(0, 10).join(', ')}</span>.{' '}
              <button type="button" className="font-medium text-indigo-600 hover:underline" onClick={downloadTemplate}>
                <Bi en="Download a sample" hi="नमूना फ़ाइल" inline />
              </button>
            </p>

            <div className="sticky bottom-0 -mx-5 border-t border-black/[0.06] bg-white/90 px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 backdrop-blur sm:-mx-6 sm:px-6 sm:pb-6">
              <Button variant="primary" size="lg" className="w-full" disabled={saving || !parsed.entries.length} onClick={run}>
                {saving ? <Spinner /> : <Icon name="upload" size={18} />}
                {saving
                  ? <Bi en="Importing…" hi="जोड़ रहे हैं…" inline />
                  : <Bi en={`Import ${parsed.entries.length} · ${inr(total)}`} hi={`${parsed.entries.length} एंट्री जोड़ें`} inline />}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}

function Notice({ tone, icon, children }) {
  return (
    <div className={cx(
      'flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm ring-1 ring-inset',
      tone === 'warn' ? 'bg-amber-50 text-amber-900 ring-amber-600/20' : 'bg-indigo-50/60 text-indigo-900 ring-indigo-600/15',
    )}>
      <Icon name={icon} size={16} className="mt-0.5" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
