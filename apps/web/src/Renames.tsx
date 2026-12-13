import { useEffect } from "react";
import { create } from "zustand";
import { RoomPrompts } from "./RoomPrompts";
import { body, json } from "./api";
import type { components } from "./contracts/api";

type Plan = components["schemas"]["RenamePlan"];
type RenameState = {
  folder: string; prefix: string; plan?: Plan; busy: boolean; running: boolean; error: string;
};
const useRename = create<RenameState>(() => ({ folder: "", prefix: "", busy: false, running: false, error: "" }));
const storageKey = "studio-rename-plan";

function remember(plan: Plan) {
  localStorage.setItem(storageKey, plan.id);
  useRename.setState({ plan, folder: plan.folder, prefix: plan.prefix });
}

export function RenameConnection() {
  useEffect(() => {
    const id = localStorage.getItem(storageKey);
    if (id) {
      useRename.setState({ busy: true });
      void json<Plan>("/renames/" + id).then(remember)
        .catch(e => useRename.setState({ error: String(e) }))
        .finally(() => useRename.setState({ busy: false }));
    }
  }, []);
  return null;
}

async function preview() {
  const { folder, prefix } = useRename.getState();
  useRename.setState({ busy: true, error: "", plan: undefined });
  localStorage.removeItem(storageKey);
  try { remember(await json<Plan>("/renames/preview", body("POST", { folder, prefix }))); }
  catch (e) { useRename.setState({ error: String(e) }); }
  finally { useRename.setState({ busy: false }); }
}

async function apply() {
  useRename.setState({ running: true, busy: true, error: "" });
  try {
    while (useRename.getState().running) {
      const plan = await json<Plan>("/renames/" + useRename.getState().plan!.id + "/advance", { method: "POST" });
      remember(plan);
      if (plan.state === "complete" || plan.state === "failed") break;
    }
  } catch (e) { useRename.setState({ error: String(e) }); }
  finally { useRename.setState({ running: false, busy: false }); }
}

export function RenameFiles() {
  const { folder, prefix, plan, busy, running, error } = useRename();
  const done = plan?.rows.filter(row => row.done).length ?? 0;
  const started = plan && plan.state !== "preview";
  function edit(values: Partial<RenameState>) {
    localStorage.removeItem(storageKey);
    useRename.setState({ ...values, plan: undefined, error: "" });
  }
  return <section className="rename-tool" aria-label="Rename files" aria-busy={busy}>
    <div className="rename-intro"><h2>Rename files</h2>
      <p className="muted">Give a collection consistent names before importing or sharing it.</p></div>
    <form onSubmit={e => { e.preventDefault(); void preview(); }}>
      <div className="rename-fields">
        <label>Folder path<input value={folder} required maxLength={1024} disabled={busy}
          placeholder={'C:\\Pictures\\Posters'} onChange={e => edit({ folder: e.target.value })}
          aria-describedby="rename-scope" autoComplete="off" spellCheck={false} /></label>
        <label>Filename prefix<input value={prefix} required maxLength={100} disabled={busy}
          placeholder="TRAVEL" onChange={e => edit({ prefix: e.target.value })}
          aria-describedby="rename-pattern" autoComplete="off" spellCheck={false} /></label>
      </div>
      <p id="rename-pattern" className="muted">{prefix.trim() || "TRAVEL"}0001.jpg, {prefix.trim() || "TRAVEL"}0002.png… Extensions stay the same.</p>
      <p id="rename-scope" className="muted">All files directly in this folder, including hidden files, sorted by name. Subfolders are skipped. Up to 2,000 files.</p>
      <button type="submit" className={!plan ? "primary" : undefined} disabled={busy || !folder.trim() || !prefix.trim()}>
        {busy && !running ? "Working…" : "Preview names"}</button>
    </form>
    {error && <p role="alert" className="error-text">{error}</p>}
    {plan && <div className="rename-review">
      <div className="rename-review-heading"><h3>{plan.rows.length} {plan.rows.length === 1 ? "file" : "files"} to rename</h3>
        <span className="muted">{plan.skipped} already named correctly</span></div>
      {!plan.rows.length && <p role="status">{plan.skipped ? "These files already match this prefix and sequence." : "This folder has no files to rename."}</p>}
      {plan.rows.length > 0 && <>
        <div className="rename-table" tabIndex={0} role="region" aria-label="Filename preview">
          <table><thead><tr><th scope="col">Current name</th><th scope="col">New name</th></tr></thead>
            <tbody>{plan.rows.map(row => <tr key={row.before}><td>{row.before}</td><td>{row.after}
              {row.done && <small className="rename-done">Renamed</small>}</td></tr>)}</tbody></table>
        </div>
        <p>Renames files in place. Review the names before applying; completed renames remain if you cancel.</p>
        <div role="status" className="rename-progress">
          {started && <><span>{done} of {plan.rows.length} renamed · {running ? "Renaming…" : plan.state === "complete" ? "Complete" : plan.state === "failed" ? "Stopped" : "Cancelled — ready to resume"}</span>
            <progress aria-label="Files renamed" value={done} max={plan.rows.length} /></>}
          {running && !started && <span>Starting rename…</span>}
          {running && <small className="muted">Time remaining unavailable. You can keep working in other tabs.</small>}
        </div>
        {plan.error && <p role="alert" className="error-text">{plan.error}</p>}
        <div className="batch-actions">
          {plan.state !== "complete" && <button className="primary" disabled={busy} onClick={() => void apply()}>
            {plan.state === "failed" || error ? "Retry remaining files" : started ? "Resume rename" : "Rename " + plan.rows.length + " files"}</button>}
          {running && <button onClick={() => useRename.setState({ running: false })}>Cancel after current group</button>}
        </div>
      </>}
    </div>}
  </section>;
}

export function Utilities() {
  return <div className="utilities-pane"><RoomPrompts /><RenameFiles /></div>;
}
