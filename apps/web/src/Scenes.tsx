import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Armchair, BedDouble, Check, Gamepad2, GalleryHorizontalEnd, Image as ImageIcon, Monitor, MonitorCog, PanelsTopLeft, Wrench } from "lucide-react";
import { body, json, request } from "./api";
import { ImportButton, LocalThumbnail } from "./Assets";
import { useEditor } from "./editorState";
import { useQueue } from "./Batch";

type Providers = { revision: string; models: Record<string, boolean> };
// Owner reference pack: docs/ROOM_TEMPLATE_PROMPTS.md. Keep each assembled
// prompt below the API's 2,048-character limit; artwork is inserted afterward.
const roomPrompt = (scene: string) => `${scene} Photorealistic interior product photograph for a reusable poster mockup. Broad uninterrupted planar display wall, furniture mainly in the lower third, all display-area boundaries visible. Camera approximately at eye level facing the wall, moderate perspective, straight verticals, realistic proportions and material textures. Keep shelves, lamps, foliage and cables outside the display area. Soft directional light, gentle contact shadows, neutral illumination on the display wall, controlled highlights. Blank wall without frames, artwork, lettering, logos or watermarks; original posters will be added separately. One coherent room photograph, not a contact sheet.`;
const presets: Record<string, string> = {
  "Single monitor desk": roomPrompt("Warm study with a walnut desk, one slim monitor, black mesh chair, compact keyboard, ceramic mug and closed notebook. Small desk lamp and plant at opposite outer edges. Warm off-white plaster wall with generous blank space above the monitor for a hero portrait, independent trio or mixed-size poster collage. Soft morning daylight from a left-side window, subtle wood grain and restrained sage accents. Monitor shows a simple dark gradient without readable interface."),
  "Dual monitor desk": roomPrompt("Contemporary home office with two realistically sized monitors side by side on a natural oak desk, ergonomic mesh chair, compact keyboard and headphones on a stand. Pale warm-gray wall with a wide clear display region above both screens for a regular poster grid or six-print gallery. Books and plants confined to the room edges. Diffuse side daylight, tidy everyday workspace, restrained neutral palette. Screens show simple non-branded gradients; no readable interface."),
  "Ultrawide desk": roomPrompt("Minimal workstation with one ultrawide monitor on a long light-oak desk, small white speakers, dark desk mat and a slim black chair. Broad pale-gray wall above the screen, leaving a panoramic horizontal display area for a wide print or level split-panel artwork. Plenty of clearance between screen and display area. Small plant at the far left, PC tower at the far right. Soft daylight, realistic hardware, balanced front-facing composition. Screen shows a simple dark gradient without text."),
  "Gaming room": roomPrompt("Tasteful evening gaming setup with walnut desk, one widescreen monitor, black ergonomic chair, keyboard, headphones and a PC tower at the far right. Matte charcoal wall with a broad clear area above the monitor for three portrait posters or a dense unframed collage. Warm amber under-desk light with restrained cyan accents near the PC; soft neutral fill keeps the display wall readable without saturated color spill. Subtle illuminated shelves only at the extreme edges. Realistic hardware and restrained reflections, monitor showing a simple dark gradient."),
  Gallery: roomPrompt("Quiet contemporary gallery interior with a broad warm-white plaster wall and light-oak console along its base. One understated ceramic vase at the far edge, subtle pale floor texture, minimal surrounding decoration. Soft ceiling wash and diffuse side daylight, even readable wall detail without harsh spotlight circles. Reserve most of the wall for a mixed portrait, landscape and square gallery, a two-row grid or a dense frameless collage. Straight-on architectural composition with generous clear margins around the display region."),
  "Living room": roomPrompt("Warm Scandinavian living room with a low cream linen sofa, muted olive cushions, light-oak coffee table and warm-white plaster wall. Tall window with sheer linen curtain on the left, leafy plant at the far edge and a small oak shelf at the far right outside the display zone. Soft late-morning daylight from the left, gentle natural shadows and realistic fabric texture. Broad blank wall above the sofa for one large portrait, three independent posters or a mixed-size gallery. Calm lived-in atmosphere and balanced front-facing composition."),
  Garage: roomPrompt("Tidy enthusiast garage with a sturdy timber workbench, dark metal drawers and restrained industrial details. Broad matte light-gray concrete wall above the bench for a wide automotive print, independent poster trio or mixed-size collection. Tools and storage restricted to the outer edges and below the work surface; no pegboard in the display zone. Soft daylight from a side opening with gentle warm overhead fill, realistic concrete and brushed-metal texture. Balanced front-facing view, understated styling, no visible brands or signs."),
  Bedroom: roomPrompt("Quiet contemporary bedroom with a low upholstered headboard, oatmeal bedding, softly folded neutral throw and compact oak bedside tables. Warm off-white wall behind the bed with a broad empty display area above the headboard for two portrait prints, one landscape artwork or a small mixed-size gallery. Side window with translucent curtains, soft morning light and subtle shadows. Restrained sage and sand accents, realistic fabric texture, neatly lived-in atmosphere. Bed sits in the lower third; bedside lights stay outside the artwork area."),
};
const presetIcons = [Monitor, PanelsTopLeft, MonitorCog, Gamepad2, GalleryHorizontalEnd, Armchair, Wrench, BedDouble];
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
  const [selected, setSelected] = useState(0);
  const info = useQuery({ queryKey: ["scene-result", id, done],
    queryFn: () => json<{items: {idx: number; recipe: {preset: string; seed: number; provider: string; prompt: string}}[]}>("/jobs/" + id + "/manifest") });
  const items = info.data?.items.slice(0, done).filter(i => !hidden.includes(i.idx)) ?? [];
  const current = items.find(i => i.idx === selected) ?? items[0];
  return <section className="scene-results" aria-label="Generated variants">
    {info.isPending && <p role="status">Loading completed variants…</p>}
    {info.error && <p role="alert">{info.error.message} <button onClick={() => void info.refetch()}>Retry loading variants</button></p>}
    {info.data && !items.length && <p>All variants dismissed. Generate another background to explore a different room.</p>}
    {current && [current].map(i => <div key={i.idx}>
    <LocalThumbnail className="scene-thumbnail" path={"/jobs/" + id + "/files/" + i.idx} label={i.recipe.preset + " variant"} />
    <div className="scene-recipe"><h3>{i.recipe.preset}</h3>
    <p className="muted">Variant {i.idx + 1} · Seed {i.recipe.seed} · {i.recipe.provider === "fixture" ? "Illustrated fixture · 768 × 512 px" : i.recipe.provider.toUpperCase() + " · Vulkan"}</p>
    <details><summary>View generation prompt</summary><p>{i.recipe.prompt}</p></details>
    <div className="batch-actions"><button className="primary" disabled={busy} onClick={async () => {
      setBusy(true);
      try {
        const template = await json<Parameters<ReturnType<typeof useEditor.getState>["openTemplate"]>[0]>("/scenes/" + id + "/" + i.idx + "/template", { method: "POST" });
        if (await useEditor.getState().openTemplate(template)) location.hash = "editor";
      } catch (e) { setMessage(String(e)); } finally { setBusy(false); }
    }}><Check size={15} aria-hidden="true" />{busy ? "Saving template…" : "Save as template and open"}</button><button disabled={busy} onClick={() => setHidden([...hidden, i.idx])}>Dismiss variant</button></div>
    </div></div>)}
    {items.length > 1 && <div className="scene-variant-strip" aria-label="Choose a variant">{items.map(i => <button key={i.idx} aria-pressed={current?.idx === i.idx} onClick={() => setSelected(i.idx)}>
      <LocalThumbnail className="scene-variant-thumbnail" path={"/jobs/" + id + "/files/" + i.idx} label="" /><span>Variant {i.idx + 1}</span>
    </button>)}</div>}
    {message && <p role="alert">{message}</p>}</section>;
}

export function Scenes() {
  const [preset, setPreset] = useState(Object.keys(presets)[0]);
  const [prompt, setPrompt] = useState(presets[preset]);
  const [provider, setProvider] = useState(() => sessionStorage.getItem("studio-scene-provider") ?? "fixture");
  const [seed, setSeed] = useState(42);
  const [variants, setVariants] = useState(1);
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const assets = useEditor(s => s.assets);
  const jobs = useQueue(s => s.jobs);
  const connected = useQueue(s => s.connected);
  const [actionError, setActionError] = useState("");
  const models = useQuery({ queryKey: ["scene-models"], queryFn: () => json<Providers>("/models") });
  const sceneJobs = jobs.filter(j => j.kind === "scene");
  return <div className="scene-studio">
    <p className="scene-intro muted">Build a room around your artwork. Choose a starting point, then make it your own.</p>
    <fieldset className="scene-presets" disabled={busy}><legend>Choose a scene</legend>
      <div className="scene-preset-options">{Object.keys(presets).map((name, index) => {
        const Icon = presetIcons[index];
        return <label className="scene-preset" key={name}><input type="radio" name="scene-preset" value={name} checked={preset === name}
          onChange={() => { setPreset(name); setPrompt(presets[name]); }} /><Icon size={28} strokeWidth={1.5} aria-hidden="true" /><span>{name}</span></label>;
      })}</div>
    </fieldset>
    <div className="scene-workspace"><form className="scene-setup" onSubmit={async e => {
      e.preventDefault(); setBusy(true); setError(""); try {
        await json("/scenes", body("POST", { id: crypto.randomUUID(), preset, prompt, seed, variants, provider, reference: reference || null, sourceNotes: notes }));
      } catch (e) { setError(String(e)); } finally { setBusy(false); }
    }}><fieldset disabled={busy}><legend>Create a room background</legend>
    <label>Prompt<textarea rows={7} required maxLength={2048} value={prompt} onChange={e => setPrompt(e.target.value)} /></label>
    <label>Provider<select value={provider} onChange={e => setProvider(e.target.value)}>
      <option value="fixture">Illustrated fixture · offline</option>
      {Object.entries(models.data?.models ?? {}).map(([k, ready]) => <option key={k} value={k} disabled={!ready}>{k.toUpperCase()}{ready ? " · Vulkan" : " · install in System Centre"}</option>)}</select></label>
    <p className="scene-provider-note muted">{provider === "fixture" ? "An illustrated test room, not an AI image. The fixture tests your workflow; it does not depict each preset." : "Generated locally using your installed model. Results vary by engine and model."}</p>
    {models.error && <p role="alert">Could not check local models. The offline fixture is available. <button type="button" onClick={() => void models.refetch()}>Retry model check</button></p>}
    <div className="scene-parameters"><label>Seed<input type="number" required value={Number.isNaN(seed) ? "" : seed} min={0} max={2147483643} onChange={e => setSeed(e.target.valueAsNumber)} /></label>
    <label>Variants<select value={variants} onChange={e => setVariants(Number(e.target.value))}>{[1,2,3,4].map(n => <option key={n}>{n}</option>)}</select></label>
    </div><details className="scene-reference"><summary>Reference and licence notes</summary><div className="scene-reference-fields"><ImportButton title="Import reference" />
      <p className="muted">Record a visual reference and its source. References are saved with the recipe; they are not analysed automatically.</p>
      <label>Visual reference<select value={reference} onChange={e => setReference(e.target.value)}><option value="">None</option>
        {assets.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
      {reference && <LocalThumbnail key={reference} path={"/assets/" + reference + "/thumbnail"} label="Selected reference" />}
      <label>Notes<textarea rows={3} maxLength={500} value={notes} onChange={e => setNotes(e.target.value)} /></label></div></details>
    <button type="submit" className="primary scene-generate" disabled={!prompt.trim() || !Number.isInteger(seed) || seed < 0 || seed > 2147483643}>{busy ? "Queuing background…" : "Generate background"}</button>
    </fieldset>{error && <p className="error-text" role="alert">{error}</p>}</form>
    <section className="scene-review" aria-label="Scene review"><div className="scene-review-heading"><h2>Review backgrounds</h2><span className="muted">{connected ? "Saved on this computer" : "Connecting to queue…"}</span></div>
    {!sceneJobs.length && <div className="scene-empty"><ImageIcon size={40} strokeWidth={1.25} aria-hidden="true" /><h3>Your next room starts here</h3><p>Generate a background to review it at full size. Keep a variant as a template, then place your original artwork in Layout Designer.</p><span className="muted">Offline fixture available · No model required</span></div>}
    {actionError && <p role="alert">{actionError}</p>}
    {sceneJobs.map((j, index) => <details className="scene-job" key={j.id} open={index === 0 ? true : undefined}>
      <summary><strong>{j.title}</strong><span>{j.state.replaceAll("_", " ")} · {j.done}/{j.total}</span></summary>
      {["queued", "running", "pause_requested", "cancel_requested"].includes(j.state) && <div className="scene-progress"><progress aria-label={j.title} {...(j.state === "running" && !j.done ? {} : {value: j.done, max: j.total})} /><p role="status">{j.state === "running" ? "Generating locally. " : "Waiting for the worker. "}{j.done ? `${j.done} of ${j.total} backgrounds ready.` : "Time remaining is not yet measured."}</p></div>}
      <div className="scene-job-actions">{Object.entries({ cancel: ["queued", "running", "pause_requested", "paused", "failed"], retry: ["failed"] }).filter(([, states]) => states.includes(j.state)).map(([action]) => <button key={action} disabled={!connected} onClick={async () => {
        setActionError(""); try { await request("/jobs/" + j.id + "/" + action, { method: "POST" }); } catch (e) { setActionError(String(e)); }
      }}>{action === "cancel" ? "Cancel generation" : "Retry generation"}</button>)}</div>
      {j.error && <p className="error-text" role="alert">{j.error}</p>}{j.done > 0 && <SceneResult id={j.id} done={j.done} />}</details>)}
    </section></div></div>;
}
