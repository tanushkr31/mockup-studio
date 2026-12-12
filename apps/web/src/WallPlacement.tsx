import { useRef, useState, type ReactNode } from "react";
import type { Asset } from "./contracts/asset";
import type { Layout, PhysicalWall, SplitGroup, WallObstacle, WallSlot } from "./contracts/layout";
import { activeSlot, useEditor } from "./editorState";
import { defaultSlotSettings, makeWall, outerSize, paperSizes, presets, useWallInspection, type Preset } from "./wallLayout";

export function WallPreset({ draft }: { draft: Layout }) {
  const [preset, setPreset] = useState<Preset>("independent");
  const update = useEditor((state) => state.update);
  return <form className="wall-section" onSubmit={(event) => {
    event.preventDefault();
    update({ wall: makeWall(preset, draft) });
  }}>
    <label className="wall-field">Wall preset
      <select value={preset} onChange={(event) => setPreset(event.target.value as Preset)}>
        {Object.entries(presets).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
      </select>
    </label>
    {draft.wall && <p className="muted">Applying a preset replaces the current slots and split groups.</p>}
    <div className="wall-actions">
      <button disabled={!draft.backgroundId}>{draft.wall ? "Apply preset" : "Start wall layout"}</button>
    </div>
  </form>;
}

function NumberField({ label, value, onCommit, min = 0, max = 10000 }: {
  label: string; value: number; min?: number; max?: number; onCommit: (value: number) => void;
}) {
  const shown = String(+value.toFixed(6));
  const [error, setError] = useState(false);
  return <label className="wall-field">{label}
    <input key={shown} type="number" min={min} max={max} step="any" defaultValue={shown}
      aria-invalid={error || undefined} onChange={() => setError(false)}
      onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
      onBlur={(event) => {
        const input = event.currentTarget;
        if (input.value === shown) return;
        const next = input.valueAsNumber;
        if (Number.isFinite(next) && next >= min - 0.000001 && next <= max + 0.000001) {
          onCommit(Math.min(max, Math.max(min, next)));
        } else {
          setError(true);
        }
        input.value = shown;
      }} />
    {error && <small className="error-text">Enter {+min.toFixed(4)} to {+max.toFixed(4)}.</small>}
  </label>;
}

function ArtworkSelect({ label, value, assets, onChange }: {
  label: string; value: string | null; assets: Asset[]; onChange: (id: string | null) => void;
}) {
  return <label className="wall-field">{label}
    <select value={value ?? ""} onChange={(event) => onChange(event.target.value || null)}>
      <option value="">No artwork</option>
      {value && !assets.some(({ id }) => id === value) && <option value={value}>Missing image</option>}
      {!!assets.length && <optgroup label="Imported images">
        {assets.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
      </optgroup>}
    </select>
  </label>;
}

function WallSettings({ wall, change }: { wall: PhysicalWall; change: (patch: Partial<PhysicalWall>) => void }) {
  return <div className="wall-section">
    <p className="muted">Match the four markers to a measured rectangle on the wall.</p>
    <div className="wall-fields">
      <NumberField label="Wall width (mm)" value={wall.widthMm} min={1}
        onCommit={(widthMm) => change({ widthMm, calibrated: false })} />
      <NumberField label="Wall height (mm)" value={wall.heightMm} min={1}
        onCommit={(heightMm) => change({ heightMm, calibrated: false })} />
      <NumberField label="Minimum gap (mm)" value={wall.minGapMm} max={1000}
        onCommit={(minGapMm) => change({ minGapMm })} />
    </div>
    <label className="wall-check"><input type="checkbox" checked={wall.calibrated}
      onChange={(event) => change({ calibrated: event.target.checked })} /> Measurements and corners verified</label>
    <label className="wall-check"><input type="checkbox" checked={wall.allowOverlap}
      onChange={(event) => change({ allowOverlap: event.target.checked })} /> Allow intentional slot overlap</label>
  </div>;
}

function SlotGeometry({ slot, wall, change }: {
  slot: WallSlot; wall: PhysicalWall; change: (patch: Partial<WallSlot>) => void;
}) {
  const [unit, setUnit] = useState<"mm" | "in">("mm");
  const factor = unit === "mm" ? 1 : 25.4;
  const { artworkWidthMm: w, artworkHeightMm: h } = slot;
  const size = Object.entries(paperSizes).find(([, [width, height]]) =>
    (w === width && h === height) || (w === height && h === width))?.[0] ?? "custom";
  const outer = outerSize(slot);
  const align = useRef<HTMLSelectElement>(null);
  const first = wall.slots[0];
  return <div className="wall-section">
    <label className="wall-field">Artwork size
      <select value={size} onChange={(event) => {
        const selected = event.target.value as keyof typeof paperSizes | "custom";
        if (selected === "custom") return;
        const [width, height] = paperSizes[selected];
        change({ artworkWidthMm: w > h ? height : width, artworkHeightMm: w > h ? width : height });
      }}>
        <option value="custom" disabled>Custom</option>
        {Object.keys(paperSizes).map((name) => <option key={name}>{name}</option>)}
      </select>
    </label>
    <div className="wall-actions">
      <button type="button" onClick={() => change({ artworkWidthMm: h, artworkHeightMm: w })}>
        {w > h ? "Set portrait" : "Set landscape"}
      </button>
      <label className="wall-inline">Units <select value={unit}
        onChange={(event) => setUnit(event.target.value as "mm" | "in")}><option>mm</option><option>in</option></select></label>
    </div>
    <div className="wall-fields">
      <NumberField label={`Width (${unit})`} min={1 / factor} max={10000 / factor} value={w / factor}
        onCommit={(value) => change({ artworkWidthMm: +(value * factor).toFixed(6) })} />
      <NumberField label={`Height (${unit})`} min={1 / factor} max={10000 / factor} value={h / factor}
        onCommit={(value) => change({ artworkHeightMm: +(value * factor).toFixed(6) })} />
      <NumberField label="X (mm)" value={slot.xMm} max={20000} onCommit={(xMm) => change({ xMm })} />
      <NumberField label="Y (mm)" value={slot.yMm} max={20000} onCommit={(yMm) => change({ yMm })} />
      <NumberField label="Rotation (°)" value={slot.rotationDeg} min={-180} max={180}
        onCommit={(rotationDeg) => change({ rotationDeg })} />
    </div>
    <button type="button" onClick={() => change({ xMm: Math.round(slot.xMm / 10) * 10,
      yMm: Math.round(slot.yMm / 10) * 10 })}>Snap to 10 mm grid</button>
    <div className="wall-actions">
      <select aria-label="Alignment target" ref={align} defaultValue="wall-x">
        <option value="wall-x">Wall centre X</option><option value="wall-y">Wall centre Y</option>
        {slot.id !== first.id && <><option value="first-x">Match first slot X</option>
          <option value="first-y">Match first slot Y</option></>}
      </select>
      <button type="button" onClick={() => {
        switch (align.current?.value) {
          case "wall-x": change({ xMm: Math.max(0, (wall.widthMm - outer.width) / 2) }); break;
          case "wall-y": change({ yMm: Math.max(0, (wall.heightMm - outer.height) / 2) }); break;
          case "first-x": change({ xMm: first.xMm }); break;
          case "first-y": change({ yMm: first.yMm }); break;
        }
      }}>Align</button>
    </div>
    <label className="wall-field">Frame finish
      <select value={slot.frame} onChange={(event) => change({ frame: event.target.value as WallSlot["frame"] })}>
        <option value="none">None</option><option value="black">Black</option>
        <option value="oak">Oak</option><option value="white">White</option>
      </select>
    </label>
    {slot.frame !== "none" && <NumberField label="Frame border (mm)" value={slot.borderMm} max={300}
      onCommit={(borderMm) => change({ borderMm })} />}
    <p className="muted">Outer size {+outer.width.toFixed(2)} × {+outer.height.toFixed(2)} mm</p>
  </div>;
}

function Obstacles({ wall, change }: { wall: PhysicalWall; change: (patch: Partial<PhysicalWall>) => void }) {
  const [selected, select] = useState("");
  const item = wall.obstacles.find(({ id }) => id === selected) ?? wall.obstacles[0];
  function patchItem(patch: Partial<WallObstacle>) {
    change({ obstacles: wall.obstacles.map((obstacle) => obstacle.id === item.id ? { ...obstacle, ...patch } : obstacle) });
  }
  return <details className="wall-details"><summary>Obstacles ({wall.obstacles.length})</summary>
    <div className="wall-section">
      {!!item && <>
        <label className="wall-field">Obstacle<select value={item.id} onChange={(event) => select(event.target.value)}>
          {wall.obstacles.map(({ id, label }) => <option value={id} key={id}>{label}</option>)}
        </select></label>
        <label className="wall-field">Obstacle name<input key={item.id + item.label} defaultValue={item.label}
          maxLength={60} onBlur={(event) => {
            const label = event.currentTarget.value.trim() || item.label;
            event.currentTarget.value = label;
            patchItem({ label });
          }} /></label>
        <div className="wall-fields">
          <NumberField label="Obstacle X (mm)" value={item.xMm} max={20000} onCommit={(xMm) => patchItem({ xMm })} />
          <NumberField label="Obstacle Y (mm)" value={item.yMm} max={20000} onCommit={(yMm) => patchItem({ yMm })} />
          <NumberField label="Obstacle width (mm)" value={item.widthMm} min={1} onCommit={(widthMm) => patchItem({ widthMm })} />
          <NumberField label="Obstacle height (mm)" value={item.heightMm} min={1} onCommit={(heightMm) => patchItem({ heightMm })} />
        </div>
      </>}
      <div className="wall-actions">
        <button disabled={wall.obstacles.length >= 16} onClick={() => {
          const id = crypto.randomUUID();
          change({ obstacles: [...wall.obstacles, { id, label: `Obstacle ${wall.obstacles.length + 1}`,
            xMm: 0, yMm: 0, widthMm: Math.min(200, wall.widthMm), heightMm: Math.min(100, wall.heightMm) }] });
          select(id);
        }}>Add obstacle</button>
        {item && <button onClick={() => change({ obstacles: wall.obstacles.filter(({ id }) => id !== item.id) })}>Remove obstacle</button>}
      </div>
    </div>
  </details>;
}

export function WallPlacement({ draft, cornerFields }: { draft: Layout; cornerFields: ReactNode }) {
  const wall = draft.wall!;
  const slot = useEditor((state) => activeSlot(wall, state.selectedSlot));
  const assets = useEditor((state) => state.assets);
  const { selectSlot, update, assignArtwork } = useEditor.getState();
  const { data, error } = useWallInspection();
  const issues = [...new Set(data?.issues)];
  const maxQuantity = 24 - wall.slots.length;
  const group = wall.splitGroups.find(({ id }) => id === slot?.groupId);
  const artworkId = group ? group.artworkId : slot?.artworkId ?? null;
  const index = slot ? wall.slots.indexOf(slot) : -1;
  const slotPicker = useRef<HTMLSelectElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const change = (patch: Partial<PhysicalWall>) => update({ wall: { ...wall, ...patch } });
  const changeSlot = (patch: Partial<WallSlot>) => change({ slots: wall.slots.map((item) =>
    item.id === slot?.id ? { ...item, ...patch } : item) });
  const changeGroup = (patch: Partial<SplitGroup>) => change({ splitGroups: wall.splitGroups.map((item) =>
    item.id === group?.id ? { ...item, ...patch } : item) });

  function changeMembership(replacement: WallSlot | null, newGroup?: SplitGroup) {
    let slots = [...wall.slots];
    slots.splice(index, 1, ...(replacement ? [replacement] : []));
    let splitGroups = [...wall.splitGroups];
    if (group && slots.filter(({ groupId }) => groupId === group.id).length < 2) {
      slots = slots.map((item) => item.groupId === group.id
        ? { ...item, groupId: null, artworkId: group.artworkId } : item);
      splitGroups = splitGroups.filter(({ id }) => id !== group.id);
    }
    if (newGroup) splitGroups.push(newGroup);
    change({ slots, splitGroups });
    if (!replacement) {
      selectSlot((slots[index] ?? slots[index - 1])?.id ?? null);
      (slots.length ? slotPicker : addButton).current?.focus();
    }
  }

  function addSlots(quantity: number) {
    const base = slot ?? makeWall("single", draft).slots[0];
    const outer = outerSize(base);
    const gap = Math.max(30, wall.minGapMm);
    let y = slot || quantity === 1 ? base.yMm : 0;
    let x = slot ? Math.max(...wall.slots.map((item) => item.xMm + outerSize(item).width)) + gap
      : quantity === 1 ? base.xMm : 0;
    let nextRow = Math.max(y + outer.height, ...wall.slots.map((item) => item.yMm + outerSize(item).height)) + gap;
    const usedLabels = new Set(wall.slots.map(({ label }) => label));
    let labelNumber = 1;
    const added = Array.from({ length: quantity }, (): WallSlot => {
      if (x > 0 && x + outer.width > wall.widthMm) { x = 0; y = nextRow; nextRow += outer.height + gap; }
      while (usedLabels.has(`Slot ${labelNumber}`)) labelNumber++;
      const label = `Slot ${labelNumber++}`;
      const result = { ...base, label, id: crypto.randomUUID(), xMm: Math.min(x, 20000), yMm: Math.min(y, 20000),
        artworkId, groupId: null };
      x += outer.width + gap;
      return result;
    });
    change({ slots: [...wall.slots, ...added] });
    selectSlot(added[0].id);
  }

  function moveLayer(offset: number) {
    const slots = [...wall.slots];
    [slots[index], slots[index + offset]] = [slots[index + offset], slots[index]];
    change({ slots });
  }

  return <>
    <div className="wall-validation" aria-live="polite">
      {!slot ? <p className="muted">No slots on this wall. Add a slot to place artwork.</p> : <>
      {error && <p className="error-text">{error.message}</p>}
      {!data && !error && <p className="muted">Checking layout…</p>}
      {data && data.issues.length === 0 && <p className="muted">Wall geometry is valid.</p>}
      {!!issues.length && <ul className="error-text">
        {issues.slice(0, 4).map((issue) => <li key={issue}>{issue}</li>)}
      </ul>}
      {issues.length > 4 && <details><summary>{issues.length - 4} more layout issues</summary>
        <ul className="error-text">{issues.slice(4).map((issue) => <li key={issue}>{issue}</li>)}</ul>
      </details>}
      {!!data?.missing.length && <p className="muted">Artwork needed for {data.missing.join(", ")}.</p>}
      </>}
    </div>
    <div className="wall-section">
      {slot && <label className="wall-field">Slot<select ref={slotPicker} value={slot.id} onChange={(event) => selectSlot(event.target.value)}>
        {wall.slots.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select></label>}
      {slot && <div className="wall-actions" role="group" aria-label="Selected slot actions">
        <button disabled={!artworkId} onClick={() => {
          slotPicker.current?.focus();
          if (group) changeMembership({ ...slot, groupId: null, artworkId: null });
          else assignArtwork(null);
        }}>
          {group ? "Clear this panel" : "Clear artwork"}
        </button>
        <button onClick={() => changeSlot(defaultSlotSettings)}
          title="Restore default rotation, frame and artwork fit">Reset slot settings</button>
        <button aria-keyshortcuts="Delete" title="Remove selected slot (Delete)"
          onClick={() => changeMembership(null)}>Remove slot</button>
      </div>}
      <form className="wall-actions" onSubmit={(event) => {
        event.preventDefault();
        const quantity = Number(new FormData(event.currentTarget).get("quantity"));
        if (Number.isInteger(quantity) && quantity >= 1 && quantity <= maxQuantity) {
          addSlots(quantity);
          event.currentTarget.reset();
        }
      }}>
        <label className="wall-inline">Quantity <input type="number" name="quantity" min={1} max={Math.max(1, maxQuantity)}
          required defaultValue={1} disabled={!maxQuantity} /></label>
        <button ref={addButton} disabled={!maxQuantity}>Add slots</button>
      </form>
      {slot && <>
      <label className="wall-field">Artwork mapping
        <select value={group?.id ?? ""} onChange={(event) => {
          const value = event.target.value;
          if (value !== "new") {
            changeMembership({ ...slot, groupId: value || null });
            return;
          }
          const id = crypto.randomUUID();
          changeMembership({ ...slot, groupId: id },
            { id, artworkId, gapPolicy: "no-image-loss" });
        }}>
          <option value="">Independent artwork</option>
          {wall.splitGroups.map(({ id }, i) => <option key={id} value={id}>Split group {i + 1}</option>)}
          {wall.splitGroups.length < 12 && <option value="new">New split group</option>}
        </select>
      </label>
      {group ? <>
        <ArtworkSelect label="Group artwork" value={group.artworkId} assets={assets} onChange={assignArtwork} />
        <div className="wall-actions">
          <button disabled={!artworkId} onClick={() => { slotPicker.current?.focus(); assignArtwork(null); }}>
            Clear group artwork
          </button>
        </div>
        <label className="wall-field">Gap policy<select value={group.gapPolicy}
          onChange={(event) => changeGroup({ gapPolicy: event.target.value as SplitGroup["gapPolicy"] })}>
          <option value="skip-gaps">Crop across physical gaps</option>
          <option value="no-image-loss">No image removed at gaps</option>
        </select></label>
        <p className="muted">Panels share a centre crop and read left to right. Clearing one panel makes it independent.</p>
      </> : <>
        <ArtworkSelect label="Slot artwork" value={slot.artworkId} assets={assets} onChange={assignArtwork} />
        <label className="wall-field">Artwork fit<select value={slot.fit}
          onChange={(event) => changeSlot({ fit: event.target.value as WallSlot["fit"] })}>
          <option value="contain">Contain</option><option value="cover">Cover · crop</option>
        </select></label>
      </>}
      </>}
    </div>
    {slot && <details className="wall-details"><summary>Slot position, size and frame</summary>
      <SlotGeometry key={slot.id} slot={slot} wall={wall} change={changeSlot} />
    </details>}
    {slot && wall.slots.length > 1 && <details className="wall-details"><summary>Layer order</summary>
      <div className="wall-section">
        <p className="muted">Layer {index + 1} of {wall.slots.length}, back to front</p>
        <div className="wall-actions">
          <button disabled={!index} onClick={() => moveLayer(-1)}>Move back</button>
          <button disabled={index === wall.slots.length - 1} onClick={() => moveLayer(1)}>Move forward</button>
        </div>
      </div>
    </details>}
    <details className="wall-details"><summary>Wall calibration and spacing</summary>
      <WallSettings wall={wall} change={change} />
      {cornerFields}
    </details>
    <Obstacles wall={wall} change={change} />
    <details className="wall-details"><summary>Change layout</summary><WallPreset draft={draft} /></details>
  </>;
}
