import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CheckCircle2, ChevronRight, CircleAlert, Cpu, Download, HardDrive, Image, Monitor, RefreshCw, Server } from "lucide-react";
import { useState } from "react";
import { body, json, type Readiness } from "./api";

type ModelId = "sd15" | "sdxl";
type Model = { name: string; size: number; present: boolean; url: string; license: string; sha256: string };
type Install = { state: string; model?: ModelId; downloaded?: number; total?: number; file?: string; error?: string };
type Setup = { models: Record<ModelId, Model>; runtime: { revision: string; bytes: number };
  freeBytes: number; modelDirectory: string; installation: Install };
const modelInfo = {
  sd15: { name: "Stable Diffusion 1.5", resolution: "512 × 512 px", description: "A smaller download for exploring room ideas at 512 px.", steps: "20 steps", scale: "7" },
  sdxl: { name: "SDXL", resolution: "1024 × 1024 px", description: "Larger backgrounds at 1024 px, with a larger model download.", steps: "20 steps", scale: "7" },
};
const activeStates = ["starting", "downloading", "verifying", "cancelling"];
const gib = (bytes: number) => (bytes / 1024 ** 3).toFixed(2) + " GiB";
function value(item: unknown) { return typeof item === "string" || typeof item === "number" ? String(item) : "Not reported"; }

export function SystemCentre({ readiness, connectionError, checking, refresh }: {
  readiness?: Readiness; connectionError?: string; checking: boolean; refresh: () => Promise<unknown>;
}) {
  const [selected, select] = useState<ModelId>("sd15");
  const [review, setReview] = useState(false);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const cache = useQueryClient();
  const setup = useQuery({ queryKey: ["model-install"], queryFn: () => json<Setup>("/model-install"),
    enabled: Boolean(readiness), refetchInterval: 1500 });
  const hardware = useQuery({ queryKey: ["windows-diagnostics"], queryFn: () => json<Record<string, unknown>>("/system"),
    enabled: Boolean(readiness?.diagnosticsAvailable) });
  const data = setup.data;
  const model = data?.models[selected];
  const info = modelInfo[selected];
  const install = data?.installation;
  const installing = Boolean(install && activeStates.includes(install.state));
  const h = hardware.data;
  const adapters = Array.isArray(h?.adapters) ? h.adapters as { Name?: string; DriverVersion?: string }[] : [];
  const total = model && data ? model.size + data.runtime.bytes : 0;
  const enoughSpace = data && data.freeBytes >= total + 256 * 1024 ** 2;
  const refreshAll = async () => {
    await refresh();
    await Promise.all([setup.refetch(), ...(readiness?.diagnosticsAvailable ? [hardware.refetch()] : [])]);
  };
  const act = async (path: string, payload?: unknown) => {
    setBusy(true); setActionError("");
    try {
      await json(path, body("POST", payload ?? {}));
      setReview(false);
      await setup.refetch();
      await cache.invalidateQueries({ queryKey: ["scene-models"] });
    } catch (e) { setActionError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };
  return <div className="system-centre">
    <p className="system-intro muted">Your local workspace, from computer to creative tools. Set up scene generation here.</p>
    <section className="system-readiness" aria-label="Local readiness">
      <div className={readiness ? "system-health ready" : "system-health"}>
        {readiness ? <CheckCircle2 size={25} aria-hidden="true" /> : <CircleAlert size={25} aria-hidden="true" />}
        <div><h2>{readiness ? "Your studio is ready" : connectionError ? "Local service disconnected" : "Connecting to your studio"}</h2>
          <p>{readiness ? "Layout, templates and batch rendering work without an AI model." : "Start the local studio service, then refresh its status."}</p></div>
      </div>
      <button disabled={checking || busy} onClick={() => void refreshAll()}><RefreshCw size={15} aria-hidden="true" />{checking ? "Checking…" : "Refresh status"}</button>
      {connectionError && <p className="error-text system-full" role="alert">{connectionError}</p>}
    </section>
    <div className="system-columns">
      <section className="system-models" aria-labelledby="system-model-heading">
        <div className="system-section-heading"><div><h2 id="system-model-heading">Scene generation</h2><p className="muted">Choose the model behind your next room.</p></div><span className="system-label">Optional</span></div>

        {!readiness && <p className="system-feedback">Connect to the local service to check model files.</p>}
        {setup.isPending && readiness && <p className="system-feedback" role="status">Checking local model files…</p>}
        {setup.error && <div className="system-feedback" role="alert"><p>Could not check model setup. {setup.error.message}</p><button onClick={() => void setup.refetch()}>Retry model check</button></div>}
        {data && <>
          <fieldset className="system-model-picker"><legend>Select a model</legend>
            {(Object.keys(modelInfo) as ModelId[]).map(id => <label key={id} className="system-model-option">
              <input type="radio" name="system-model" value={id} checked={selected === id} onChange={() => { select(id); setReview(false); }} />
              <span><strong>{modelInfo[id].name}</strong><span className="muted">{modelInfo[id].resolution} · {gib(data.models[id].size)}</span></span>
              <span className={data.models[id].present ? "system-model-state ready" : "system-model-state"}>{data.models[id].present ? <><Check size={14} aria-hidden="true" />Files present</> : "Not installed"}</span>
            </label>)}
          </fieldset>
          <div className="system-model-detail"><h3>{info.name}</h3><p className="muted">{info.description}</p>
            <dl className="system-capabilities"><div><dt>Background size</dt><dd>{info.resolution}</dd></div><div><dt>Generation backend</dt><dd>Local Vulkan</dd></div><div><dt>Current preset</dt><dd>{info.steps} · guidance {info.scale}</dd></div><div><dt>Artwork handling</dt><dd>Original poster added in Layout Designer</dd></div></dl>
            <p className="system-compatibility"><Cpu size={16} aria-hidden="true" /><span>GPU compatibility and generation speed are verified when you generate. File presence alone does not confirm compatibility.</span></p>
            {model?.present ? <div className="system-model-actions"><a className="button" href="#scenes" onClick={() => sessionStorage.setItem("studio-scene-provider", selected)}>Use in Scene Studio<ChevronRight size={15} aria-hidden="true" /></a><span className="muted">Hashes verified on generation</span></div> : <div className="system-model-actions"><button className="primary" disabled={!readiness || installing || busy || Boolean(setup.error)} onClick={() => setReview(!review)} aria-expanded={review} aria-controls="model-download-review"><Download size={16} aria-hidden="true" />Install {info.name}</button><span className="muted">Review download before installing</span></div>}
            {review && model && <section className="system-download-review" id="model-download-review" aria-label="Review model download"><h3>Install on this computer</h3><p>Downloads up to <strong>{gib(total)}</strong>, including the pinned Vulkan runtime. No driver changes. Existing verified files are reused.</p><p>Sources: Hugging Face (model) and GitHub (runtime). <a href={model.license} target="_blank" rel="noreferrer">Review model licence</a>.</p><p className="system-path">Destination: {data.modelDirectory}</p>{!enoughSpace && <p className="error-text">Free at least {gib(total + 256 * 1024 ** 2)} before installing.</p>}<div className="system-model-actions"><button className="primary" disabled={!readiness || !enoughSpace || busy || installing || Boolean(setup.error)} onClick={() => void act("/model-install", { model: selected, acceptDownload: true })}>Download &amp; install</button><button disabled={busy} onClick={() => setReview(false)}>Back</button></div></section>}
          </div>
          {install && install.state !== "idle" && <section className="system-install-progress" aria-label="Model installation"><h3>{modelInfo[install.model ?? "sd15"].name} · {({ starting: "Preparing", downloading: "Downloading", verifying: "Verifying SHA-256", cancelling: "Cancelling", complete: "Installation complete", failed: "Installation failed", cancelled: "Cancelled", interrupted: "Interrupted" } as Record<string, string>)[install.state] ?? install.state}</h3>
            {installing && <progress aria-label="Model download" {...(install.state === "downloading" ? { value: install.downloaded ?? 0, max: install.total ?? 1 } : {})} />}
            <p role="status">{install.state === "downloading" ? `${gib(install.downloaded ?? 0)} of ${gib(install.total ?? 0)} · Time remaining not yet measured` : install.state === "verifying" ? "Checking file integrity before use." : install.state === "complete" ? "Model and runtime hashes verified. Select the installed model to open Scene Studio." : install.error}</p>
            {installing && <button disabled={busy || install.state === "cancelling"} onClick={() => void act("/model-install/cancel")}>Cancel installation</button>}
            {["failed", "cancelled", "interrupted"].includes(install.state) && <button disabled={busy || Boolean(setup.error)} onClick={() => { select(install.model ?? "sd15"); setReview(true); }}>Review &amp; resume</button>}
          </section>}
          <details className="system-technical"><summary>Model files &amp; manual setup</summary><dl className="system-facts"><div><dt>Model file</dt><dd>{model?.name}</dd></div><div><dt>Runtime revision</dt><dd>{data.runtime.revision}</dd></div><div><dt>SHA-256</dt><dd><code>{model?.sha256}</code></dd></div></dl><p>Alternatively, run from your studio folder in PowerShell:</p><code className="system-command">.\scripts\install-scene.ps1 -Model {selected}</code><p className="muted">Interrupted downloads can resume. A checksum mismatch needs the affected file moved aside before retrying.</p></details>
        </>}
        <div className="system-fixture"><Image size={20} aria-hidden="true" /><div><h3>Start without a download</h3><p>Try the illustrated fixture in Scene Studio. It tests the workflow without generating an AI image.</p></div><a href="#scenes" onClick={() => sessionStorage.setItem("studio-scene-provider", "fixture")} aria-label="Try the illustrated fixture in Scene Studio"><ChevronRight size={19} aria-hidden="true" /></a></div>
        {actionError && <p className="system-feedback error-text" role="alert">{actionError}</p>}
      </section>
      <aside className="system-computer" aria-label="This computer">
        <section className="system-hardware-section"><div className="system-section-heading"><h2><Monitor size={18} aria-hidden="true" />Graphics &amp; GPU</h2></div>
          {adapters.length ? adapters.map((adapter, index) => <div className="system-adapter" key={index}><h3>{value(adapter.Name)}</h3><p className="muted">Driver {value(adapter.DriverVersion)}</p></div>) : <p className="muted">{hardware.isFetching ? "Reading graphics adapters…" : "No graphics adapter report available."}</p>}
          <dl className="system-facts"><div><dt>Dedicated VRAM</dt><dd>Not measured</dd></div><div><dt>Shared GPU memory</dt><dd>Not measured</dd></div></dl><p className="muted">System RAM is not dedicated VRAM. No GPU compatibility test has run here.</p>
        </section>
        <section className="system-hardware-section"><div className="system-section-heading"><h2><HardDrive size={18} aria-hidden="true" />Storage</h2></div><dl className="system-facts"><div><dt>Free on studio drive</dt><dd>{data ? gib(data.freeBytes) : "Not checked"}</dd></div></dl><p className="muted">{data ? "Live space available for model downloads and outputs." : "Connect to check available space."}</p>{data && <p className="system-path">{data.modelDirectory}</p>}</section>
        <section className="system-hardware-section"><div className="system-section-heading"><h2><Server size={18} aria-hidden="true" />System &amp; diagnostics</h2></div>
          <dl className="system-facts"><div><dt>Windows</dt><dd>{value(h?.os)}</dd></div><div><dt>System RAM</dt><dd>{h?.memoryGiB != null ? value(h.memoryGiB) + " GiB" : "Not reported"}</dd></div></dl>
          <p className="muted">{h ? "Hardware values are from the last collected Windows report." : "Collect a Windows report to see your hardware and runtime versions."}</p>
          {hardware.error && <p className="error-text" role="alert">{hardware.error.message}<button onClick={() => void hardware.refetch()}>Retry diagnostics</button></p>}
          <details className="system-technical"><summary>Diagnostics &amp; troubleshooting</summary>{h && <dl className="system-facts">{[["Python", h.python], ["OpenCV / Pillow", h.renderer], ["Log folder", h.logDirectory]].map(([label, item]) => <div key={String(label)}><dt>{String(label)}</dt><dd>{value(item)}</dd></div>)}</dl>}<p>Run from your studio folder, then refresh status:</p><code className="system-command">.\scripts\doctor.ps1</code></details>
        </section>
      </aside>
    </div>
  </div>;
}
