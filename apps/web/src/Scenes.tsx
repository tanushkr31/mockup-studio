import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { body, json } from "./api";
import { ImportButton, LocalThumbnail } from "./Assets";
import { useEditor } from "./editorState";
import { useQueue } from "./Batch";

type Providers = { revision: string; models: Record<string, boolean> };
const presets: Record<string, string> = {
  "Single monitor desk": "A single monitor on a walnut desk, broad empty plaster wall, soft side light.",
  "Dual monitor desk": "Two monitors on a compact desk beneath an empty neutral wall.",
  "Ultrawide desk": "An ultrawide display on a long desk, open wall above it, daylight.",
  "Gaming room": "A dark gaming room, discreet accent lighting and a clear wall above the desk.",
  Gallery: "An empty gallery wall with soft ceiling spotlights and a polished concrete floor.",
  "Living room": "A low linen sofa against a bare warm white wall with afternoon light.",
  Garage: "A tidy garage workbench beneath a bare concrete wall.",
  Bedroom: "A quiet bedroom, timber headboard and an empty wall lit through a side window.",
};
export function ModelStatus() {
  const result = useQuery({ queryKey: ["scene-models"], queryFn: () => json<Providers>("/models") });
  return <section><h2>Local scene models</h2>{result.data && <><p>Vulkan · {result.data.revision}</p>
    <dl>{Object.entries(result.data.models).map(([key, ready]) => <div key={key}><dt>{key === "sd15" ? "Stable Diffusion 1.5" : "SDXL"}</dt>
      <dd>{ready ? "Files present · verified on generation" : "Missing · optional"}</dd></div>)}</dl></>}
    <p>To install a model, run <code>.\scripts\install-scene.ps1 -Model sd15</code> or choose <code>sdxl</code>.</p>
    {result.error && <p role="alert">{result.error.message}</p>}
    <button onClick={() => void result.refetch()}>Check model files</button></section>;
}

function SceneResult({ id, done }: { id: string; done: number }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState<number[]>([]);
  const info = useQuery({ queryKey: ["scene-result", id, done],
    queryFn: () => json<{items: {idx: number; recipe: {preset: string; seed: number; provider: string; prompt: string}}[]}>("/jobs/" + id + "/manifest") });
  return <section>{info.data?.items.slice(0, done).filter(i => !hidden.includes(i.idx)).map(i => <article key={i.idx}>
    <h2>{i.recipe.preset} · seed {i.recipe.seed}</h2>
    <LocalThumbnail className="scene-thumbnail" path={"/jobs/" + id + "/files/" + i.idx} label={i.recipe.preset + " variant"} />
    <p>{i.recipe.provider === "fixture" ? "Illustrated fixture" : i.recipe.provider} · {i.recipe.prompt}</p>
    <div className="batch-actions"><button disabled={busy} onClick={async () => {
      setBusy(true);
      try {
        const template = await json<Parameters<ReturnType<typeof useEditor.getState>["openTemplate"]>[0]>("/scenes/" + id + "/" + i.idx + "/template", { method: "POST" });
        if (await useEditor.getState().openTemplate(template)) location.hash = "editor";
      } catch (e) { setMessage(String(e)); } finally { setBusy(false); }
    }}>Save as template and open</button><button onClick={() => setHidden([...hidden, i.idx])}>Dismiss variant</button></div>
  </article>)}{message && <p role="alert">{message}</p>}</section>;
}

export function Scenes() {
  const [preset, setPreset] = useState(Object.keys(presets)[0]);
  const [prompt, setPrompt] = useState(presets[preset]);
  const [provider, setProvider] = useState("fixture");
  const [seed, setSeed] = useState(42);
  const [variants, setVariants] = useState(1);
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const assets = useEditor(s => s.assets);
  const jobs = useQueue(s => s.jobs);
  const models = useQuery({ queryKey: ["scene-models"], queryFn: () => json<Providers>("/models") });
  return <div className="batch-pane"><fieldset disabled={busy}><legend>Create a room background</legend>
    <label>Scene preset<select value={preset} onChange={e => { setPreset(e.target.value); setPrompt(presets[e.target.value]); }}>
      {Object.keys(presets).map(p => <option key={p}>{p}</option>)}</select></label>
    <label>Prompt<textarea rows={3} maxLength={2048} value={prompt} onChange={e => setPrompt(e.target.value)} /></label>
    <label>Provider<select value={provider} onChange={e => setProvider(e.target.value)}>
      <option value="fixture">Illustrated fixture · offline</option>
      {Object.entries(models.data?.models ?? {}).map(([k, ready]) => <option key={k} value={k} disabled={!ready}>{k.toUpperCase()}{ready ? " · Vulkan" : " · install in System Centre"}</option>)}</select></label>
    <label>Seed<input type="number" value={seed} min={0} max={2147483643} onChange={e => setSeed(e.target.valueAsNumber)} /></label>
    <label>Variants<select value={variants} onChange={e => setVariants(Number(e.target.value))}>{[1,2,3,4].map(n => <option key={n}>{n}</option>)}</select></label>
    <details><summary>Reference and licence notes</summary><ImportButton title="Import reference" />
      <label>Visual reference<select value={reference} onChange={e => setReference(e.target.value)}><option value="">None</option>
        {assets.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
      {reference && <LocalThumbnail key={reference} path={"/assets/" + reference + "/thumbnail"} label="Selected reference" />}
      <label>Notes<textarea maxLength={500} value={notes} onChange={e => setNotes(e.target.value)} /></label></details>
    <button className="primary" disabled={!prompt.trim() || !Number.isInteger(seed) || seed < 0 || seed > 2147483643}
      onClick={async () => { setBusy(true); setError(""); try {
        await json("/scenes", body("POST", { id: crypto.randomUUID(), preset, prompt, seed, variants, provider, reference: reference || null, sourceNotes: notes }));
      } catch (e) { setError(String(e)); } finally { setBusy(false); } }}>Generate background</button>
    </fieldset>{error && <p role="alert">{error}</p>}
    {jobs.filter(j => j.kind === "scene").map(j => <section key={j.id}><p>{j.title} · {j.state} · {j.done}/{j.total}</p>
      {j.error && <p role="alert">{j.error}</p>}{j.done > 0 && <SceneResult id={j.id} done={j.done} />}</section>)}</div>;
}
