import { useEditor } from "./editorState";

export function FinishingLayers() {
  const draft = useEditor(s => s.draft);
  const assets = useEditor(s => s.assets);
  if (!draft?.backgroundId) return null;
  const room = assets.find(a => a.id === draft.backgroundId);
  const layers = draft.layers ?? {};
  const update = (patch: typeof layers) => useEditor.getState().update({ layers: { ...layers, ...patch } });
  const matches = assets.filter(a => a.id !== draft.backgroundId && a.width === room?.width && a.height === room?.height);
  return <details className="calibration"><summary>Finishing layers</summary>
    <p>Import layers in Assets at the room dimensions{room ? " (" + room.width + " × " + room.height + " px)" : ""}. White mask areas keep the original room in front of the poster.</p>
    {(["mask", "overlay"] as const).map(key => <label key={key}>{key === "mask" ? "Foreground mask" : "Reflection or lighting overlay"}
      <select value={layers[key] ?? ""} onChange={e => update({ [key]: e.target.value || null })}>
        <option value="">None</option>{matches.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>)}
    {layers.overlay && <label>Overlay opacity · {layers.opacity ?? 20}%<input type="range" min="0" max="100" value={layers.opacity ?? 20}
      onChange={e => update({ opacity: Number(e.target.value) })} /></label>}
    <label><input type="checkbox" checked={layers.shadow ?? false} onChange={e => update({ shadow: e.target.checked })} /> Contact shadows</label>
  </details>;
}
