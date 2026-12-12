import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FolderOpen, Layers, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { download, json, request } from "./api";
import { LocalThumbnail } from "./Assets";
import type { components } from "./contracts/api";
import { useEditor, type TemplateSummary } from "./editorState";
import { EmptyState } from "./Shell";

const pageSize = 24;
const listKey = ["templates"];
const revisionPath = (template: Pick<TemplateSummary, "templateId" | "revision">) =>
  `/templates/${template.templateId}/revisions/${template.revision}`;

export function SaveTemplate() {
  const origin = useEditor((state) => state.templateOrigin);
  const busy = useEditor((state) => state.operation?.state === "running");
  const ready = useEditor((state) => Boolean(state.draft?.backgroundId));
  const save = useEditor((state) => state.saveTemplate);
  const queryClient = useQueryClient();
  const toggle = useRef<HTMLElement>(null);
  if (!ready) return null;
  return <details className="wall-details template-save">
    <summary ref={toggle}>Save template</summary>
    <div role="status">{origin && <p className="muted template-origin">{origin.title} · Version {origin.revision}</p>}</div>
    <form className="wall-section" key={origin ? revisionPath(origin) : "new"} onSubmit={async (event) => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
      const title = String(values.get("title") ?? "").trim();
      const tags = String(values.get("tags") ?? "").split(",").map((tag) => tag.trim()).filter(Boolean);
      const sourceNotes = String(values.get("sourceNotes") ?? "").trim();
      const saved = await save({ title, tags, sourceNotes }, submitter?.value === "revision");
      if (saved) {
        toggle.current?.focus();
        await queryClient.invalidateQueries({ queryKey: listKey });
      }
    }}>
      <label className="wall-field">Template title<input name="title" required maxLength={100} defaultValue={origin?.title} /></label>
      <label className="wall-field">Tags (comma-separated)<input name="tags" maxLength={395}
        defaultValue={origin?.tags?.join(", ")} /></label>
      <label className="wall-field">Source and licence notes<textarea name="sourceNotes" rows={3} maxLength={2000}
        defaultValue={origin?.sourceNotes} /></label>
      <div className="wall-actions">
        {origin && <button type="submit" value="revision" disabled={busy}>Save new revision</button>}
        <button type="submit" value="new" disabled={busy}>Save as new template</button>
      </div>
      {origin && <a href="#templates">Open template library</a>}
    </form>
  </details>;
}

type LibraryAction = (label: string, action: () => Promise<string>) => Promise<void>;

function TemplateRow({ latest, busy, run, filter }: {
  latest: TemplateSummary; busy: boolean; run: LibraryAction; filter: (tag: string) => void;
}) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [selected, choose] = useState<number | null>(null);
  const openTemplate = useEditor((state) => state.openTemplate);
  const queryClient = useQueryClient();
  const history = useQuery({
    queryKey: [...listKey, latest.templateId, "history"], enabled: historyOpen,
    queryFn: ({ signal }) => json<TemplateSummary[]>(`/templates/${latest.templateId}/revisions`, { signal }),
  });
  const version = history.data?.find((item) => item.revision === selected) ?? latest;
  const pathname = revisionPath(version);
  const notes = version.sourceNotes;
  return <li className="template-row">
    <LocalThumbnail key={pathname} path={pathname + "/thumbnail"} label={version.title + " preview"}
      className="asset-thumbnail template-thumbnail" />
    <div className="template-description">
      <h2>{version.title}</h2>
      <p className="template-version">Version {version.revision}</p>
      {!!version.tags?.length && <div className="template-tags" aria-label="Tags">
        {version.tags.map((tag) => <button key={tag} type="button" onClick={() => filter(tag)}>{tag}</button>)}
      </div>}
      {notes && <details className="template-history"><summary>Source and licence notes</summary><p>{notes}</p></details>}
    </div>
    <div className="template-actions">
      <div className="asset-actions">
        <button className="primary" disabled={busy} onClick={async () => {
          if (await openTemplate(version)) location.hash = "editor";
        }}><FolderOpen size={15} aria-hidden="true" />Open in editor</button>
        <button disabled={busy} onClick={() => void run("Duplicating template…", async () => {
          const copy = await json<TemplateSummary>(pathname + "/duplicate", { method: "POST" });
          await queryClient.invalidateQueries({ queryKey: listKey });
          return `Created ${copy.title}.`;
        })}>Duplicate</button>
        <button disabled={busy} onClick={() => void run("Preparing package…", async () => {
          const response = await request(pathname + "/package");
          const name = version.title.replace(/[^a-z\d]+/gi, "-").replace(/^-|-$/g, "") || "template";
          await download(response, `${name}-v${version.revision}.mockup`);
          return `Downloaded version ${version.revision}.`;
        })}><Download size={15} aria-hidden="true" />Export package</button>
      </div>
      <details className="template-history" onToggle={(event) => setHistoryOpen(event.currentTarget.open)}>
        <summary>Revision history</summary>
        {history.isFetching && <p role="status">Loading revisions…</p>}
        {history.error && <p className="error-text">{history.error.message} <button onClick={() => void history.refetch()}>Retry</button></p>}
        {history.data && <label className="wall-field">Revision<select value={version.revision}
          disabled={busy} onChange={(event) => choose(Number(event.target.value))}>
          {history.data.map((item) => <option key={item.revision} value={item.revision}>
            Version {item.revision}{item.revision === latest.revision ? " · latest" : ""}
          </option>)}
        </select></label>}
      </details>
    </div>
  </li>;
}

export function TemplateLibrary() {
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [query, search] = useState("");
  const [field, setField] = useState("");
  const [offset, setOffset] = useState(0);
  const [working, setWorking] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const editorBusy = useEditor((state) => state.operation?.state === "running");
  const busy = editorBusy || Boolean(working);
  const templates = useQuery({
    queryKey: [...listKey, "list", query, offset],
    queryFn: ({ signal }) => json<components["schemas"]["TemplatePage"]>(
      `/templates?${new URLSearchParams({ q: query, offset: String(offset) })}`, { signal }),
  });
  function filter(value: string) {
    search(value.trim());
    setField(value);
    setOffset(0);
  }
  const run: LibraryAction = async (label, action) => {
    if (busy) return;
    setWorking(label);
    setStatus("");
    setError("");
    try { setStatus(await action()); }
    catch (value) { setError(value instanceof Error ? value.message : String(value)); }
    finally { setWorking(""); }
  };
  const chooseFile = () => input.current?.click();
  const items = templates.data?.items ?? [];
  return <section className="template-library" aria-label="Template library">
    <div className="template-tools">
      <form role="search" onSubmit={(event) => { event.preventDefault(); filter(field); }}>
        <input type="search" aria-label="Search by title or tag" placeholder="Search title or tag" maxLength={100}
          value={field} onChange={(event) => setField(event.target.value)} />
        <button>Search</button>
        {query && <button type="button" onClick={() => filter("")}>Clear</button>}
      </form>
      <button className="primary" disabled={busy} onClick={chooseFile}>
        <Upload size={15} aria-hidden="true" />Import package
      </button>
      <input ref={input} type="file" accept=".mockup" hidden onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        void run("Importing package…", async () => {
          if (!file.name.toLowerCase().endsWith(".mockup")) throw new Error("Choose a .mockup package.");
          if (file.size > 128 * 1024 * 1024) throw new Error("Choose a package of at most 128 MiB.");
          const imported = await json<TemplateSummary>("/templates/import", {
            method: "POST", body: file, headers: { "Content-Type": "application/zip" },
          });
          filter("");
          await queryClient.invalidateQueries({ queryKey: listKey });
          void useEditor.getState().refreshAssets().catch(() => {});
          return `Imported ${imported.title}.`;
        });
      }} />
    </div>
    {!!items.length && <p className="muted template-package-note">Packages include the room and mapped artwork.</p>}
    <div className="template-feedback" role="status">{working || status}</div>
    {error && <p role="alert" className="error-text template-feedback">{error}</p>}
    {templates.isPending && <p role="status" className="muted template-feedback">Loading templates…</p>}
    {templates.error && <p role="alert" className="error-text template-feedback">
      {templates.error.message} <button onClick={() => void templates.refetch()}>Retry</button>
    </p>}
    {templates.data && !items.length && <EmptyState icon={<Layers size={28} />}
      title={query ? "No matching templates" : "No templates yet"}
      detail={query ? "Try another title or tag." : "Save a room layout from Placement or import a .mockup package."}>
      {query ? <button onClick={() => filter("")}>Clear search</button> : <a className="button" href="#editor">Open Layout Designer</a>}
    </EmptyState>}
    {!!items.length && <ul className="template-list">{items.map((latest) =>
      <TemplateRow key={latest.templateId} latest={latest} busy={busy} run={run} filter={filter} />)}
    </ul>}
    {(offset > 0 || templates.data?.hasMore) && <div className="template-page-controls">
      <button disabled={templates.isFetching || !offset} onClick={() => setOffset(offset - pageSize)}>Previous</button>
      <button disabled={templates.isFetching || !templates.data?.hasMore} onClick={() => setOffset(offset + pageSize)}>Next</button>
    </div>}
  </section>;
}
