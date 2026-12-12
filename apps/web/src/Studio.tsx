import { useQuery } from "@tanstack/react-query";
import {
  Activity, ArrowDownToLine, Blocks, Images, Layers, MonitorCog, ScanLine, X,
} from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { json, type Readiness } from "./api";
import { AssetLibrary } from "./Assets";
import { BatchConnection, BatchStatus, BatchStudio, JobList } from "./Batch";
import { EditorCanvas, Placement, Sources } from "./Editor";
import { useEditor } from "./editorState";
import { Divider } from "./Shell";
import { TemplateLibrary } from "./Templates";
import { ModelStatus, Scenes } from "./Scenes";
import { useAppearance, type Appearance } from "./theme";
import { useWallInspection } from "./wallLayout";
import "./studio.css";

const pages = [
  { id: "editor", name: "Layout Designer", Icon: ScanLine },
  { id: "assets", name: "Assets", Icon: Images },
  { id: "templates", name: "Templates", Icon: Layers },
  { id: "batch", name: "Batch Studio", Icon: Blocks },
  { id: "scenes", name: "Scene Studio", Icon: Images },
  { id: "system", name: "System Centre", Icon: MonitorCog },
] as const;
function currentPage() {
  return pages.find(({ id }) => "#" + id === location.hash)?.id ?? "editor";
}

function editorShortcut(event: KeyboardEvent) {
  if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey) return;
  const target = event.target;
  if (target instanceof HTMLElement && (target.isContentEditable ||
    target.closest("input, textarea, dialog[open], option, :is(select:open), [role=combobox], [role=listbox]"))) return;

  const key = event.key.toLowerCase();
  if (event.ctrlKey || event.metaKey) {
    const modifier = event.metaKey ? "Meta" : "Control";
    if (key === "z") return event.shiftKey ? modifier + "+Shift+Z" : modifier + "+Z";
    if (!event.shiftKey && key === "y") return modifier + "+Y";
    if (!event.shiftKey && key === "enter") return modifier + "+Enter";
    return;
  }

  if (target instanceof Element && target.closest("select")) return;
  if (key === "delete" && !event.shiftKey) return "Delete";
  // Character keys are active only while the canvas or its tools have focus.
  if (!(target instanceof Element && target.closest(".canvas-stage, .canvas-toolbar"))) return;
  if (key === "+") return "plus";
  if (event.shiftKey) return;
  if (key === "=" || key === "-" || key === "0") return key;
}

export function Studio() {
  const [page, setPage] = useState(currentPage);
  const [left, setLeft] = useState(220);
  const [right, setRight] = useState(318);
  const [appearance, setAppearance] = useAppearance();
  const [activity, setActivity] = useState(false);
  const [selected, selectCorner] = useState(0);
  const studio = useRef<HTMLDivElement>(null);
  const operation = useEditor((state) => state.operation);
  const editorError = useEditor((state) => state.error);
  const format = useEditor((state) => state.format);
  const saveStatus = useEditor((state) => state.saveStatus);
  const exportReady = useEditor((state) => Boolean(state.draft?.backgroundId &&
    (state.draft.wall ? state.draft.wall.slots.length : state.draft.artworkId) && state.operation?.state !== "running"));
  const hasWall = useEditor((state) => Boolean(state.draft?.wall));
  const { data: wallCheck } = useWallInspection();
  const canExport = exportReady && (!hasWall || Boolean(wallCheck && !wallCheck.issues.length && !wallCheck.missing.length));
  const editor = useEditor.getState();
  const service = useQuery({
    queryKey: ["readiness"],
    queryFn: async () => { await json("/health"); return json<Readiness>("/readiness"); },
    refetchInterval: 30_000,
  });
  const readiness = service.error ? undefined : service.data;
  const connectionError = service.error?.message;
  const diagnostics = useQuery({
    queryKey: ["windows-diagnostics"],
    queryFn: () => json<Record<string, unknown>>("/system"),
    enabled: Boolean(readiness?.diagnosticsAvailable && page === "system"),
  }).data;
  useEffect(() => {
    const navigate = () => setPage(currentPage());
    addEventListener("hashchange", navigate);
    return () => removeEventListener("hashchange", navigate);
  }, []);
  useEffect(() => { if (readiness) void useEditor.getState().load(); }, [readiness]);
  useEffect(() => {
    if (page !== "editor") return;
    const runShortcut = (event: KeyboardEvent) => {
      const shortcut = editorShortcut(event);
      if (!shortcut) return;
      const button = studio.current?.querySelector<HTMLButtonElement>(
        `button[aria-keyshortcuts~="${shortcut}"]:enabled:not([aria-disabled=true])`,
      );
      if (!button) return;
      event.preventDefault();
      button.click();
    };
    document.addEventListener("keydown", runShortcut);
    return () => document.removeEventListener("keydown", runShortcut);
  }, [page]);

  const title = pages.find(({ id }) => id === page)!.name;
  const widths = { "--left-width": left + "px", "--right-width": right + "px" } as CSSProperties;
  return <div className="studio" ref={studio}>
    <BatchConnection />
    <a href="#workspace" className="skip-link" onClick={(event) => {
      event.preventDefault(); document.getElementById("workspace")?.focus();
    }}>Skip to workspace</a>
    <header className="masthead">
      <a href="#editor" className="brand"><span className="brand-mark"><ScanLine size={18} /></span>Mockup Studio</a>
      <div className="header-actions">
        <label className="appearance"><span>Appearance</span>
          <select value={appearance} onChange={(event) => setAppearance(event.target.value as Appearance)}>
            <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
          </select>
        </label>
        <button className="primary export-main" disabled={!canExport} onClick={() => void editor.export()}
          aria-keyshortcuts={page === "editor" ? "Control+Enter Meta+Enter" : undefined}
          title={page === "editor" ? "Export mockup (Ctrl+Enter)" : undefined}
          aria-label={"Export " + (format === "jpeg" ? "JPEG" : format.toUpperCase())}>
          <ArrowDownToLine size={16} /><span>Export<span className="export-header-format">
            {" " + (format === "jpeg" ? "JPEG" : format.toUpperCase())}
          </span></span>
        </button>
      </div>
    </header>
    <div className={"workspace bg-studio-work" + (page === "editor" ? " editing" : "") +
      (hasWall ? " wall-editor" : "")} style={widths}>
      <aside className="sidebar" aria-label="Studio sidebar">
        <nav aria-label="Studio">
          {pages.map(({ id, name, Icon }) => <a key={id} href={"#" + id}
            aria-current={page === id ? "page" : undefined}>
            <Icon size={17} aria-hidden="true" /><span>{name}</span>
          </a>)}
        </nav>
        {page === "editor" && <Sources />}
      </aside>
      <Divider side="left" width={left} onChange={setLeft} />
      <main id="workspace" className="main-panel" tabIndex={-1}>
        <div className="workspace-title"><h1>{title}</h1>
          {page === "editor" && saveStatus !== "idle" && <div className="save-status" role="status">
            {saveStatus === "saved" ? "Draft saved" : saveStatus === "saving" ? "Saving draft…" :
              <button className="error-text" onClick={editor.save}>Retry saving draft</button>}
          </div>}
        </div>
        {connectionError && page !== "system" && <div className="notice" role="alert">
          <span>{connectionError}</span><button onClick={() => void service.refetch()}>Retry</button>
        </div>}
        {editorError && <div className="notice" role="alert">{editorError}</div>}
        {page === "editor" && <EditorCanvas selected={selected} onSelect={selectCorner} />}
        {page === "assets" && <AssetLibrary />}
        {page === "templates" && <TemplateLibrary />}
        {page === "batch" && <BatchStudio />}
        {page === "scenes" && <Scenes />}
        {page === "system" && <section className="diagnostics" aria-label="Readiness">
          <h2>Local readiness</h2>
          <dl>
            <div><dt>Core service</dt><dd>{readiness ? "Ready" : connectionError ? "Disconnected" : "Connecting"}</dd></div>
            <div><dt>Scene generation</dt><dd>Optional · not configured</dd></div>
            <div><dt>Windows diagnostics</dt><dd>{readiness?.diagnosticsAvailable ? "Report available" : "Report not collected"}</dd></div>
          </dl>
          {connectionError && <p className="error-text" role="alert">{connectionError}</p>}
          <button onClick={() => void service.refetch()}>Refresh readiness</button>
          {diagnostics && <dl aria-label="Detected Windows hardware">
            {[
              ["Windows", diagnostics.os], ["System memory (GiB)", diagnostics.memoryGiB],
              ["Free disk (GiB)", diagnostics.diskFreeGiB], ["Python", diagnostics.python],
              ["Renderer versions", diagnostics.renderer], ["Log folder", diagnostics.logDirectory],
            ].map(([key, value]) => value != null && <div key={String(key)}><dt>{String(key)}</dt><dd>{String(value)}</dd></div>)}
            {Array.isArray(diagnostics.adapters) && diagnostics.adapters.map((adapter: { Name: string; DriverVersion: string }) =>
              <div key={adapter.Name}><dt>{adapter.Name}</dt><dd>{adapter.DriverVersion}</dd></div>)}
          </dl>}
          <ModelStatus />
        </section>}
      </main>
      {page === "editor" && <>
        <Divider side="right" width={right} onChange={setRight} />
        <aside className="inspector" aria-label="Placement"><Placement selected={selected} onSelect={selectCorner} /></aside>
      </>}
    </div>
    {activity && <section className="activity-drawer" id="activity-drawer" aria-label="Activity">
      <div className="drawer-heading"><h2>Activity</h2>
        <button className="icon-button" onClick={() => setActivity(false)} aria-label="Close activity"><X size={18} /></button>
      </div>
      {operation ? <div className="activity-operation">
        <strong>{operation.name}</strong>
        <span>{operation.state === "running" ? "In progress" : operation.state === "succeeded" ? "Complete" : "Failed"}</span>
        {operation.state === "running" && <progress aria-label={operation.name} />}
        {operation.detail && <p className="error-text">{operation.detail}</p>}
      </div> : null}
      <JobList />
    </section>}
    <footer className="status-strip">
      <span className={readiness ? "connected" : ""} role="status">
        <span className="status-dot" />{readiness ? "Local service ready" : connectionError ? "Service disconnected" : "Connecting"}
      </span>
      <button className="status-action" aria-expanded={activity} aria-controls="activity-drawer"
        onClick={() => setActivity(!activity)}><Activity size={15} />
        {operation?.state === "running" ? operation.name + "…" : "Activity"}<BatchStatus /></button>
    </footer>
  </div>;
}

