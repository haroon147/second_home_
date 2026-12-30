/** Website content the admin edits: articles, FAQs and fee packages (and service texts via DocForm). */
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { COLORS, deleteContent, docExists, en, newId, saveDoc, slugOf, watchCollection, watchDoc, watchServices } from './repo';
import { Btn, Card, Empty, Field, Input, Live, PageHead, Pill, Select, Textarea, Toggle, useUi, useWatch } from './ui';

// ---------- a form described by a list of fields ----------
// kind: text | multiline | lines (one item per line → list) | number | toggle | choice | heading
const get = (obj, key) => key.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), obj);
function put(obj, key, value) {
  const parts = key.split('.');
  let o = obj;
  parts.slice(0, -1).forEach((k) => {
    o[k] = o[k] && typeof o[k] === 'object' ? o[k] : {};
    o = o[k];
  });
  o[parts.at(-1)] = value;
}
export const bilingual = (key, label, extra = {}) => [
  { key: `${key}.en`, label: `${label} (English)`, ...extra },
  { key: `${key}.ur`, label: `${label} (Urdu)`, ...extra, required: false, rtl: true },
];

function initialValues(specs, initial) {
  const v = {};
  for (const s of specs) {
    if (s.kind === 'heading') continue;
    const x = get(initial, s.key);
    if (s.kind === 'toggle') v[s.key] = typeof x === 'boolean' ? x : true;
    else if (s.kind === 'choice') v[s.key] = x ?? Object.keys(s.options)[0];
    else if (s.kind === 'lines') v[s.key] = Array.isArray(x) ? x.join('\n') : '';
    else v[s.key] = x == null ? '' : String(x);
  }
  return v;
}
function toData(specs, values) {
  const out = {};
  for (const s of specs) {
    if (s.kind === 'heading') continue;
    const v = values[s.key];
    if (s.kind === 'lines') put(out, s.key, v.split('\n').map((l) => l.trim()).filter(Boolean));
    else if (s.kind === 'number') put(out, s.key, Number(v) || 0);
    else if (s.kind === 'toggle' || s.kind === 'choice') put(out, s.key, v);
    else put(out, s.key, String(v).trim());
  }
  return out;
}

export function DocForm({ specs, initial = {}, onSave, saveLabel = '💾 Save', extra }) {
  const [values, setValues] = useState(() => initialValues(specs, initial));
  const [errors, setErrors] = useState({});
  const { toast } = useUi();
  const set = (k, v) => setValues((x) => ({ ...x, [k]: v }));
  const submit = async () => {
    const e = {};
    specs.forEach((s) => s.required && !String(values[s.key] || '').trim() && (e[s.key] = 'Required'));
    setErrors(e);
    if (Object.keys(e).length) return toast('Please fill in the marked fields.', { error: true });
    await onSave(toData(specs, values));
  };
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {specs.map((s, i) => {
        if (s.kind === 'heading') return <h3 key={i} className="m-0 mt-2 border-t border-line pt-4 text-lg sm:col-span-2">{s.label}</h3>;
        const wide = ['multiline', 'lines'].includes(s.kind) || s.wide;
        const common = { value: values[s.key], onChange: (e) => set(s.key, e.target.value), dir: s.rtl ? 'rtl' : undefined };
        let input;
        if (s.kind === 'toggle') input = <Toggle label={s.label} checked={values[s.key]} onChange={(v) => set(s.key, v)} />;
        else if (s.kind === 'choice') input = <Select {...common} options={s.options} />;
        else if (s.kind === 'multiline' || s.kind === 'lines') input = <Textarea {...common} rows={s.rows || 5} />;
        else input = <Input {...common} type={s.kind === 'number' ? 'number' : 'text'} />;
        return s.kind === 'toggle' ? (
          <div key={s.key} className="sm:col-span-2">{input}</div>
        ) : (
          <Field key={s.key} label={s.label} help={s.help} error={errors[s.key]} className={wide ? 'sm:col-span-2' : ''}>{input}</Field>
        );
      })}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Btn onClick={submit}>{saveLabel}</Btn>
        {extra}
      </div>
    </div>
  );
}

// ---------- field lists (same as the app) ----------
const articleHelp = 'Leave a blank line between paragraphs. Start a line with "## " for a heading and "- " for a list item.';
const articleSpecs = (services) => [
  ...bilingual('title', 'Title', { required: true }),
  ...bilingual('excerpt', 'Short summary', { kind: 'multiline', rows: 3 }),
  ...bilingual('body', 'Article text', { kind: 'multiline', help: articleHelp, rows: 14 }),
  { key: 'icon', label: 'Emoji' },
  { key: 'color', label: 'Colour', kind: 'choice', options: COLORS },
  { key: 'readTime', label: 'Minutes to read', kind: 'number' },
  { key: 'service', label: 'Related service', kind: 'choice', options: { '': 'None', ...services } },
  { key: 'order', label: 'Order (1 = first)', kind: 'number' },
  { key: 'active', label: 'Show on the website', kind: 'toggle' },
];
const faqSpecs = [
  ...bilingual('q', 'Question', { required: true, wide: true }),
  ...bilingual('a', 'Answer', { kind: 'multiline' }),
  { key: 'order', label: 'Order (1 = first)', kind: 'number' },
  { key: 'active', label: 'Show on the website', kind: 'toggle' },
];
const packageSpecs = [
  { key: 'icon', label: 'Emoji' },
  { key: 'price', label: 'Price as shown, e.g. 25,000 / month', required: true },
  ...bilingual('name', 'Name', { required: true }),
  ...bilingual('features', 'What is included', { kind: 'lines', help: 'One item per line' }),
  { key: 'featured', label: 'Highlight as most popular', kind: 'toggle' },
  { key: 'order', label: 'Order (1 = first)', kind: 'number' },
  { key: 'active', label: 'Show on the website', kind: 'toggle' },
];
export const serviceTextSpecs = () => [
  { key: 'icon', label: 'Emoji' },
  { key: 'color', label: 'Colour', kind: 'choice', options: COLORS },
  { key: '', label: 'Card text', kind: 'heading' },
  ...bilingual('short', 'One-line summary', { kind: 'multiline', rows: 2 }),
  { key: '', label: 'Service page', kind: 'heading' },
  ...bilingual('intro', 'Introduction', { kind: 'multiline' }),
  ...bilingual('who', 'Who it helps'),
  ...bilingual('offer', 'What we offer', { kind: 'lines', help: 'One item per line' }),
  ...bilingual('session', 'What a session looks like', { kind: 'lines', help: 'One step per line' }),
];

const KINDS = {
  articles: { title: 'Articles', one: 'article', name: (d) => en(d.title), sub: (d) => en(d.excerpt), id: (v) => slugOf(en(v.title)) },
  faqs: { title: 'FAQs', one: 'question', name: (d) => en(d.q), sub: (d) => en(d.a), id: () => newId('faqs') },
  packages: { title: 'Packages', one: 'package', name: (d) => `${d.icon || ''} ${en(d.name)}`, sub: (d) => d.price, id: (v) => slugOf(en(v.name)) },
};

/** /content/:kind — list of articles, FAQs or packages. */
export function ContentList({ base }) {
  const { kind = 'articles' } = useParams();
  const k = KINDS[kind] || KINDS.articles;
  const state = useWatch((ok, err) => watchCollection(kind, ok, err), [kind]);
  return (
    <>
      <PageHead title="Website content" sub="Changes show on the website straight away.">
        <Link to={`${base}/content/${kind}/new`} className="btn btn-sm bg-teal-deep text-white">+ New {k.one}</Link>
      </PageHead>
      <div className="mb-4 flex gap-2">
        {Object.entries(KINDS).map(([key, v]) => (
          <Link key={key} to={`${base}/content/${key}`} className={`rounded-full border-2 px-4 py-1.5 text-sm font-bold no-underline ${key === kind ? 'border-teal bg-teal text-white' : 'border-line bg-white text-ink hover:border-teal'}`}>
            {v.title}
          </Link>
        ))}
      </div>
      <Live state={state}>
        {(list) =>
          list.length ? (
            <ul className="m-0 grid grid-cols-1 list-none gap-2 p-0">
              {list.map((d) => (
                <li key={d.id}>
                  <Link to={`${base}/content/${kind}/${d.id}`} className="flex items-center gap-3 rounded-2xl border border-line/70 bg-white px-4 py-3 text-ink no-underline shadow-soft hover:border-teal">
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate">{k.name(d) || d.id}</strong>
                      <small className="block truncate text-muted">{k.sub(d)}</small>
                    </span>
                    {d.active === false && <Pill className="bg-cream text-muted">Hidden</Pill>}
                    {d.featured && <Pill className="bg-sun-soft">Featured</Pill>}
                    <span className="text-muted">›</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nothing here yet. Use “Fill in missing website content” under My account, or add one.</Empty>
          )
        }
      </Live>
    </>
  );
}

/** /content/:kind/:id (id 'new' for a new one). */
export function ContentEditor({ base }) {
  const { kind, id } = useParams();
  const k = KINDS[kind];
  const isNew = id === 'new';
  const navigate = useNavigate();
  const { attempt, confirm, toast } = useUi();
  const state = useWatch((ok, err) => (isNew ? (ok({}), () => {}) : watchDoc(`${kind}/${id}`, ok, err)), [kind, id]);
  const services = useWatch((ok, err) => watchServices(ok, err), []);
  const serviceNames = useMemo(() => Object.fromEntries((services.data || []).map((s) => [s.id, en(s.name) || s.id])), [services.data]);
  if (!k) return <Empty>Unknown content type.</Empty>;
  const specs = kind === 'articles' ? articleSpecs(serviceNames) : kind === 'faqs' ? faqSpecs : packageSpecs;
  const back = `${base}/content/${kind}`;

  const save = async (data) => {
    let docId = id;
    if (isNew) {
      docId = k.id(data);
      if (!docId) return toast('Please give it a name in English first.', { error: true });
      if (await docExists(kind, docId)) return toast('Something with this name already exists. Choose another name.', { error: true });
    }
    if (await attempt(() => saveDoc(kind, docId, data), 'Saved – the website shows it now')) navigate(back);
  };
  const remove = async () => {
    if (!(await confirm({ title: 'Delete this?', text: 'It disappears from the website. This cannot be undone.', yes: 'Delete', danger: true }))) return;
    if (await attempt(() => deleteContent(kind, id), 'Deleted')) navigate(back);
  };

  return (
    <>
      <Link to={back} className="mb-4 inline-block font-bold">← {k.title}</Link>
      <Live state={state}>
        {(d) =>
          d ? (
            <Card title={isNew ? `New ${k.one}` : k.name(d) || id}>
              {/* Wait for the service list (article form) so the form is built once and typed text is never lost. */}
              {services.data === undefined && !services.error ? null : (
                <DocForm key={`${kind}-${id}`} specs={specs} initial={d} onSave={save}
                  extra={!isNew && <Btn kind="outlineDanger" onClick={remove}>Delete</Btn>} />
              )}
            </Card>
          ) : (
            <Empty>This item no longer exists.</Empty>
          )
        }
      </Live>
    </>
  );
}
