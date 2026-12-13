import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { ArrowLeft, ArrowRight, Check, FolderOpen, Image as ImageIcon, Trash2 } from "lucide-react";
import { LocalThumbnail } from "./Assets";
import { RenameFiles } from "./Renames";
import { body, download, json, refreshSession, request } from "./api";
import type { Layout } from "./contracts/layout";
import { useEditor, type TemplateSummary } from "./editorState";

type Job = { id: string; kind: string; title: string; state: string; total: number; done: number; seconds: number; error: string | null };
type Snapshot = { seq: number; jobs: Job[] };
type Item = { name: string; templateId: string; revision: number; mapping: Record<string, string> };
type Plan = { files: string[]; folder: string; estimatedBytes: number; upscaled: boolean };
export const useQueue = create<Snapshot & { connected: boolean }>(() => ({ seq: -1, jobs: [], connected: false }));

export function BatchConnection() {
  useEffect(() => {
    let disposed = false;
    let timer: number;
    let socket: WebSocket | undefined;
    async function connect() {
      let capability: string;
      try { capability = await refreshSession(); }
      catch {
        if (!disposed) timer = window.setTimeout(connect, 2000);
        return;
      }
      if (disposed) return;
      socket = new WebSocket("ws://" + location.host + "/api/events");
      const connection = socket;
      connection.onopen = () => connection.send(capability);
      let seq = -1;
      socket.onmessage = (event) => {
        const data: Snapshot = JSON.parse(event.data);
        if (!disposed && data.seq > seq) {
          seq = data.seq;
          useQueue.setState({ ...data, connected: true });
        }
      };
      socket.onclose = () => {
        if (disposed) return;
        useQueue.setState({ connected: false });
        timer = window.setTimeout(connect, 2000);
      };
    }
    connect();
    return () => { disposed = true; clearTimeout(timer); socket?.close(); };
  }, []);
  return null;
}

export function BatchStatus() {
  const count = useQueue(s => s.jobs.filter(j => ["running", "queued", "pause_requested", "cancel_requested"].includes(j.state)).length);
  return count ? <span> · {count} active</span> : null;
}

export function JobList() {
  const jobs = useQueue(s => s.jobs);
  const connected = useQueue(s => s.connected);
  const [error, setError] = useState("");
  async function act(f: () => Promise<unknown>) {
    try { setError(""); await f(); } catch (e) { setError(String(e)); }
  }
  return <section aria-label="Batch history" className="batch-history">
    <div className="batch-section-heading"><h2>Batch history</h2><span className="muted">{connected ? "Queue connected" : "Queue disconnected"}</span></div>
    {!connected && <p role="status">Connecting to the queue…</p>}
    {connected && !jobs.length && <p>Your queued and completed batches will appear here.</p>}
    {error && <p role="alert">{error}</p>}
    {jobs.map(job => <article key={job.id}>
      <div className="batch-job-heading"><strong>{job.title}</strong><span className="batch-job-state">{job.state.replaceAll("_", " ")}</span></div>
      <span className="muted">{job.done} of {job.total} exported</span>
      <progress aria-label={job.title} value={job.done} max={job.total} />
      {job.state === "running" && <small>{job.done ? Math.ceil(job.seconds / job.done * (job.total - job.done)) + " s remaining" : "Estimating time remaining…"}</small>}
      {job.done > 0 && <small>{job.seconds.toFixed(1)} s rendering · {(job.done * 60 / Math.max(.001, job.seconds)).toFixed(1)} images/min</small>}
      {job.error && <p className="error-text">{job.error}</p>}
      <div className="batch-actions">{Object.entries({ pause: ["queued", "running"], resume: ["paused"], retry: ["failed"], cancel: ["queued", "running", "pause_requested", "paused", "failed"] })
        .filter(([, states]) => states.includes(job.state)).map(([action]) =>
          <button key={action} disabled={!connected} onClick={() => void act(() => request("/jobs/" + job.id + "/" + action, { method: "POST" }))}>{action[0].toUpperCase() + action.slice(1)}</button>)}
        <button onClick={() => void act(async () => download(await request("/jobs/" + job.id + "/manifest"), job.title + ".json"))}>Save manifest</button>
        {job.done > 0 && <><button onClick={() => void act(() => request("/jobs/" + job.id + "/folder/open", {method: "POST"}))}>Open output folder</button>
          <button onClick={() => void act(async () => download(await request("/jobs/" + job.id + "/zip"), job.title + ".zip"))}>Download ZIP</button></>}
        {job.done > 0 && <button onClick={() => void act(async () => {
          const info = await json<{ items: { name: string }[] }>("/jobs/" + job.id + "/manifest");
          await download(await request("/jobs/" + job.id + "/files/0"), info.items[0].name);
        })}>Download first image</button>}
      </div></article>)}
  </section>;
}

async function templates() {
  const result: TemplateSummary[] = [];
  for (;;) {
    const page = await json<{ items: TemplateSummary[]; hasMore: boolean }>("/templates?offset=" + result.length);
    result.push(...page.items);
    if (!page.hasMore) return result;
  }
}

export function BatchStudio() {
  const library = useQuery({ queryKey: ["batch-templates"], queryFn: templates });
  const assets = useEditor(s => s.assets);
  const [selected, setSelected] = useState("");
  const template = library.data?.find(t => t.templateId === selected);
  const revision = useQuery({ queryKey: ["batch-layout", selected, template?.revision], enabled: !!template,
    queryFn: () => json<{ layout: Layout }>("/templates/" + selected + "/revisions/" + template!.revision) });
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [name, setName] = useState("mockup-001");
  const [title, setTitle] = useState("Poster batch");
  const [format, setFormat] = useState("png");
  const [longEdge, setLongEdge] = useState(0);
  const [items, setItems] = useState<Item[]>([]);
  const [id, setId] = useState(() => crypto.randomUUID());
  const [plan, setPlan] = useState<Plan>();
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState(0);
  const [filter, setFilter] = useState("");
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const operation = useEditor(s => s.operation);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const wall = revision.data?.layout.wall;
  const slots = wall ? [...wall.slots.filter(s => !s.groupId), ...wall.splitGroups.map(g => ({ id: g.id, label: "Split artwork · " + g.id, artworkId: g.artworkId }))] :
    [{ id: "poster", label: "Poster", artworkId: revision.data?.layout.artworkId }];
  const choices = Object.fromEntries(slots.map(s => [s.id, mapping[s.id] ?? s.artworkId ?? ""]));
  const payload = { id, title, format, longEdge, items };
  function reset() { setPlan(undefined); setPreview(""); setError(""); }
  async function run(f: () => Promise<void>) {
    setBusy(true); setError("");
    try { await f(); } catch (e) { setError(String(e)); } finally { setBusy(false); }
  }
  function go(next: number) {
    setStep(next);
    window.requestAnimationFrame(() => stepHeading.current?.focus());
  }
  const assetById = new Map(assets.map(asset => [asset.id, asset]));
  const visibleItems = items.map((item, index) => ({ item, index })).filter(({ item }) => item.name.toLowerCase().includes(filter.toLowerCase()));
  return <div className="batch-pane">
    <p className="batch-intro muted">One template. A folder of artwork. A batch of finished mockups.</p>
    <div className="batch-preparation"><nav className="batch-steps" aria-label="Batch preparation">
      {["Artwork", "Review outputs", "Export"].map((label, index) => <button key={label} type="button"
        aria-current={step === index ? "step" : undefined} disabled={busy || (index > 0 && !items.length)} onClick={() => go(index)}>
        <span className="batch-step-number">{step > index ? <Check size={16} aria-hidden="true" /> : index + 1}</span><span>{label}</span>
      </button>)}
    </nav>
    <fieldset className="batch-workbench" disabled={busy} aria-busy={busy}>
    <legend className="sr-only">Prepare outputs</legend>
    <div className="batch-step-heading"><h2 ref={stepHeading} tabIndex={-1}>{["Start with your artwork", `${items.length} prepared ${items.length === 1 ? "output" : "outputs"}`, "Set up your export"][step]}</h2>
      <p className="muted">{["Choose a room template, then add the images you want to place in it.", "Check the artwork and output names before choosing your export settings.", "Choose a format and size, then check the first mockup before queuing."][step]}</p></div>
    <div hidden={step !== 0} className="batch-artwork">
    <div className="batch-source-settings"><label>Template<select value={selected} onChange={e => { setSelected(e.target.value); setMapping({}); }}>
      <option value="">{library.isPending ? "Loading saved templates…" : "Choose a saved template"}</option>{library.data?.map(t => <option key={t.templateId} value={t.templateId}>{t.title} · v{t.revision}</option>)}</select></label>
    {library.error && <p role="alert">{library.error.message}</p>}
    {revision.error && <p role="alert">{revision.error.message}</p>}
    {library.data?.length === 0 && <p><a href="#templates">Save a template</a> to start mapping artwork.</p>}
    <details className="batch-rename"><summary>Rename source files before importing</summary>
      <RenameFiles />
      <p className="muted">After renaming, choose the folder below to import the new names. Already prepared outputs keep their existing names.</p>
    </details>
    <details className="batch-manual"><summary>Add an individual output</summary><div className="batch-manual-fields">
    {revision.data && slots.map(s => <label key={s.id}>{s.label}<select value={choices[s.id]} onChange={e => setMapping({ ...mapping, [s.id]: e.target.value })}>
      <option value="">Choose artwork</option>{assets.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>)}
    <label>Output name<input value={name} maxLength={96} onChange={e => setName(e.target.value)} /></label>
    <div className="batch-actions"><button type="button" disabled={!template || !revision.data || !name || !slots.length || Object.values(choices).some(v => !v) || items.length >= 2000}
      onClick={() => { reset(); setItems([...items, { name, templateId: selected, revision: template!.revision, mapping: choices }]); setName("mockup-" + String(items.length + 2).padStart(3, "0")); }}>Add output</button>
    </div></div></details>
    </div>
    <div className="batch-folder">
      <FolderOpen size={32} strokeWidth={1.5} aria-hidden="true" />
      <h3>Bring the whole collection</h3>
      <p className="muted">Each image becomes a separate mockup. Output names follow your filenames.</p>
      <button type="button" className={!items.length ? "primary" : undefined} disabled={!revision.data || !template || !slots.length || items.length >= 2000 || operation?.state === "running"}
        onClick={() => folderInput.current?.click()}><FolderOpen size={16} aria-hidden="true" />Add folder of images</button>
      <small className="muted">Up to 2,000 outputs per batch{items.length > 0 && ` · ${items.length} prepared`}</small>
      {slots.length > 1 && <p className="muted">Each output uses one folder image across all artwork slots.</p>}
      <input hidden type="file" multiple ref={folderInput} {...{ webkitdirectory: "" }} onChange={e => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = "";
        if (!files.length || !template) return;
        void run(async () => {
          files.sort((a, b) => a.webkitRelativePath.localeCompare(b.webkitRelativePath, undefined, { numeric: true }));
          const imported = await useEditor.getState().uploadFolder(files, 2000 - items.length);
          if (!imported) return;
          const used = new Set(items.map(item => item.name.toLowerCase()));
          const rows = imported.map(file => {
            const stem = file.name.replace(/\.[^.]+$/, "").slice(0, 90).replace(/[ .]+$/, "") || "poster";
            let output = stem;
            let suffix = 2;
            while (used.has(output.toLowerCase())) output = stem + "-" + suffix++;
            used.add(output.toLowerCase());
            return { name: output, templateId: selected, revision: template.revision,
              mapping: Object.fromEntries(slots.map(slot => [slot.id, file.id])) };
          });
          reset();
          setItems([...items, ...rows]);
        });
      }} />
    </div>
    </div>
    <div hidden={step !== 1} className="batch-review">
      <label className="batch-search">Find an output<input type="search" value={filter} onChange={e => setFilter(e.target.value)} placeholder="Search output names" /></label>
      <div className="batch-output-list" tabIndex={0} role="region" aria-label="Prepared outputs">
        <table><thead><tr><th scope="col">Artwork / output name</th><th scope="col">Template</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{visibleItems.map(({item, index}) => <tr key={index}>
            <td><div className="batch-output-art"><LocalThumbnail path={`/assets/${Object.values(item.mapping)[0]}/thumbnail`} label="" className="batch-art-thumbnail" />
              <div><strong>{item.name}</strong><small className="muted">{Object.values(item.mapping).map(id => assetById.get(id)?.name ?? "Imported artwork").join(", ")}</small></div></div></td>
            <td><span>{library.data?.find(t => t.templateId === item.templateId)?.title ?? "Saved template"}</span><small className="muted">Revision {item.revision}</small></td>
            <td><button type="button" aria-label={"Remove " + item.name} onClick={() => {
              reset(); setItems(items.filter((_, j) => j !== index));
              if (items.length === 1) { setFilter(""); go(0); }
              else go(1);
            }}><Trash2 size={15} aria-hidden="true" /><span className="batch-remove-label">Remove</span></button></td>
          </tr>)}</tbody></table>
        {!visibleItems.length && <p className="batch-no-results muted">No outputs match “{filter}”.</p>}
      </div>
      <p className="muted">{items.length} of 2,000 outputs prepared. Remove any images you don’t need, or go back to add more.</p>
    </div>
    <div hidden={step !== 2} className="batch-export">
      <div className="batch-export-settings">
      <label>Batch title<input maxLength={100} value={title} onChange={e => { reset(); setTitle(e.target.value); }} /></label>
      <label>File format<select value={format} onChange={e => { reset(); setFormat(e.target.value); }}>
        <option value="png">PNG</option><option value="jpeg">JPEG</option><option value="webp">WebP</option></select></label>
      <label>Output size<select value={longEdge} onChange={e => { reset(); setLongEdge(Number(e.target.value)); }}>
        <option value={0}>Original room dimensions</option><option value={1440}>1440 px long edge</option><option value={3840}>4K · 3840 px long edge</option></select></label>
      <p className="muted">Artwork keeps its original proportions. Size applies to the finished room image.</p>
      </div>
      <figure className="batch-preview-surface">
        {plan ? <><img className="batch-preview" src={preview} alt="First output preview" /><figcaption>First output · {plan.files[0]}</figcaption></> :
          <div className="batch-preview-empty"><ImageIcon size={36} strokeWidth={1.5} aria-hidden="true" /><h3>Your first mockup appears here</h3><p className="muted">Check outputs to render a preview and confirm the destination and disk budget.</p></div>}
      </figure>
      {plan && <div className="batch-preflight"><div className="batch-section-heading"><h3>Ready to queue</h3><span>{plan.files.length} files · allow {Math.ceil(plan.estimatedBytes / 1048576)} MiB</span></div>
        {plan.upscaled && <p className="batch-warning">The room background will be upscaled.</p>}
        <p className="muted">Output folder</p><p className="batch-path">{plan.folder}</p></div>}
    </div>
    <div className="batch-step-footer"><span className="muted">{items.length ? `${items.length} ${items.length === 1 ? "output" : "outputs"} prepared` : "Add artwork to get started"}</span><div className="batch-actions">
      {step > 0 && <button type="button" onClick={() => go(step - 1)}><ArrowLeft size={15} aria-hidden="true" />Back</button>}
      {step < 2 && <button type="button" className="primary" disabled={!items.length} onClick={() => go(step + 1)}>{step === 0 ? "Review outputs" : "Continue to export"}<ArrowRight size={15} aria-hidden="true" /></button>}
      {step === 2 && !plan && <button type="button" className="primary" disabled={!title.trim() || !items.length} onClick={() => void run(async () => {
        const summary = await json<Plan>("/jobs/preflight", body("POST", payload));
        const blob = await (await request("/jobs/preview", body("POST", payload))).blob();
        setPreview(URL.createObjectURL(blob)); setPlan(summary);
      })}>Check outputs</button>}
      {step === 2 && plan && <>
        <button type="button" className="primary" onClick={() => void run(async () => {
          await request("/jobs", body("POST", payload)); reset(); setItems([]); setId(crypto.randomUUID()); setFilter(""); go(0);
        })}>Queue batch<ArrowRight size={15} aria-hidden="true" /></button></>}
      </div></div>
    </fieldset>
    {busy && operation?.name !== "Importing folder" && <p role="status" className="batch-feedback">{plan ? "Queuing batch…" : "Checking outputs and rendering preview…"}</p>}
    {operation?.name === "Importing folder" && operation.state === "running" && <div className="batch-feedback">
      <span role="status">{operation.detail}</span>
      <button onClick={useEditor.getState().cancelImport}>Stop folder import</button>
    </div>}
    {error && <p role="alert" className="error-text">{error}</p>}</div><JobList /></div>;
}
