import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { body, download, json, request } from "./api";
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
    let socket: WebSocket;
    function connect() {
      socket = new WebSocket("ws://" + location.host + "/api/events");
      socket.onopen = () => socket.send(sessionStorage.getItem("studio-capability") ?? "");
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
    return () => { disposed = true; clearTimeout(timer); socket.close(); };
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
    <h2>Batch history</h2>
    {!connected && <p role="status">Connecting to the queue…</p>}
    {connected && !jobs.length && <p>Your queued and completed batches will appear here.</p>}
    {error && <p role="alert">{error}</p>}
    {jobs.map(job => <article key={job.id}>
      <strong>{job.title}</strong><span>{job.state.replaceAll("_", " ")} · {job.done} of {job.total} exported</span>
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
  const csv = useRef<HTMLInputElement>(null);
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
  return <div className="batch-pane"><fieldset disabled={busy}><legend>Prepare outputs</legend>
    <label>Template<select value={selected} onChange={e => { setSelected(e.target.value); setMapping({}); }}>
      <option value="">Choose a saved template</option>{library.data?.map(t => <option key={t.templateId} value={t.templateId}>{t.title} · v{t.revision}</option>)}</select></label>
    {library.error && <p role="alert">{library.error.message}</p>}
    {revision.error && <p role="alert">{revision.error.message}</p>}
    {library.data?.length === 0 && <p><a href="#templates">Save a template</a> to start mapping artwork.</p>}
    {revision.data && template && slots.length > 0 && <div>
      <button disabled={items.length >= 2000 || operation?.state === "running"}
        onClick={() => folderInput.current?.click()}>Add folder of images</button>
      {slots.length > 1 && <p>Each output uses one folder image across all artwork slots.</p>}
      <input hidden type="file" multiple ref={folderInput} {...{ webkitdirectory: "" }} onChange={e => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = "";
        if (!files.length) return;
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
    </div>}
    {revision.data && slots.map(s => <label key={s.id}>{s.label}<select value={choices[s.id]} onChange={e => setMapping({ ...mapping, [s.id]: e.target.value })}>
      <option value="">Choose artwork</option>{assets.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>)}
    <label>Output name<input value={name} maxLength={96} onChange={e => setName(e.target.value)} /></label>
    <div className="batch-actions"><button disabled={!template || !revision.data || !name || !slots.length || Object.values(choices).some(v => !v) || items.length >= 2000}
      onClick={() => { reset(); setItems([...items, { name, templateId: selected, revision: template!.revision, mapping: choices }]); setName("mockup-" + String(items.length + 2).padStart(3, "0")); }}>Add output</button>
      <button onClick={() => csv.current?.click()}>Import mapping CSV</button>
      <input hidden type="file" accept=".csv" ref={csv} onChange={e => {
        const file = e.target.files?.[0]; e.target.value = "";
        if (file) void run(async () => {
          if (file.size > 1000000) throw Error("CSV exceeds 1 MB.");
          const rows = await json<Item[]>("/jobs/csv", body("POST", { csv: await file.text() }));
          if (items.length + rows.length > 2000) throw Error("Limit each batch to 2,000 outputs.");
          reset(); setItems([...items, ...rows]);
        });
      }} /></div>
    <details><summary>CSV columns and identifiers</summary><p>set_id,template_id,revision,slot_id,artwork_path,output_name</p>
      <p>Use an imported artwork filename or hash. Repeat the set and output name for each slot.</p>
      {template && <p>{template.templateId} · revision {template.revision} · slots {slots.map(s => s.id).join(", ")}</p>}</details>
    {items.length > 0 && <><h2>{items.length} prepared {items.length === 1 ? "output" : "outputs"}</h2>
      <ol className="batch-items">{items.map((item, i) => <li key={i}>{item.name}<button aria-label={"Remove " + item.name} onClick={() => { reset(); setItems(items.filter((_, j) => j !== i)); }}>Remove</button></li>)}</ol>
      <label>Batch title<input maxLength={100} value={title} onChange={e => { reset(); setTitle(e.target.value); }} /></label>
      <label>File format<select value={format} onChange={e => { reset(); setFormat(e.target.value); }}>
        <option value="png">PNG</option><option value="jpeg">JPEG</option><option value="webp">WebP</option></select></label>
      <label>Output size<select value={longEdge} onChange={e => { reset(); setLongEdge(Number(e.target.value)); }}>
        <option value={0}>Original room dimensions</option><option value={1440}>1440 px long edge</option><option value={3840}>4K · 3840 px long edge</option></select></label>
      {!plan && <button className="primary" disabled={!title.trim()} onClick={() => void run(async () => {
        const summary = await json<Plan>("/jobs/preflight", body("POST", payload));
        const blob = await (await request("/jobs/preview", body("POST", payload))).blob();
        setPreview(URL.createObjectURL(blob)); setPlan(summary);
      })}>Check outputs</button>}
      {plan && <><img className="batch-preview" src={preview} alt="First output preview" />
        <p>{plan.files.length} files · allow {Math.ceil(plan.estimatedBytes / 1048576)} MiB{plan.upscaled && " · background upscaled"}</p><p>{plan.folder}</p>
        <button className="primary" onClick={() => void run(async () => {
          await request("/jobs", body("POST", payload)); reset(); setItems([]); setId(crypto.randomUUID());
        })}>Queue batch</button></>}</>}
    </fieldset>
    {operation?.name === "Importing folder" && operation.state === "running" && <div>
      <span role="status">{operation.detail}</span>
      <button onClick={useEditor.getState().cancelImport}>Stop folder import</button>
    </div>}
    {error && <p role="alert" className="error-text">{error}</p>}<JobList /></div>;
}
