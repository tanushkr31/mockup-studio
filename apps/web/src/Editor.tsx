import { CircleHelp, ImagePlus, Maximize2, Minus, Move, Plus, Redo2, ScanLine, Undo2 } from "lucide-react";
import type Konva from "konva";
import "konva/lib/shapes/Circle";
import "konva/lib/shapes/Image";
import "konva/lib/shapes/Line";
import "konva/lib/shapes/Rect";
import "konva/lib/shapes/Text";
import { Circle, Group, Image as CanvasImage, Layer, Line, Rect, Stage, Text } from "react-konva/lib/ReactKonvaCore";
import { useEffect, useRef, useState } from "react";
import { ImportButton } from "./Assets";
import { requestRender } from "./api";
import type { Layout, Point } from "./contracts/layout";
import { activeSlot, defaultCornerPlacement, useEditor, type ExportFormat } from "./editorState";
import { EmptyState } from "./Shell";
import { FinishingLayers } from "./FinishingLayers";
import { SaveTemplate } from "./Templates";
import { useWallInspection, wallPoint } from "./wallLayout";
import { WallPlacement, WallPreset } from "./WallPlacement";

const corners = ["Top left", "Top right", "Bottom right", "Bottom left"];
const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function Sources() {
  const draft = useEditor((state) => state.draft);
  const assets = useEditor((state) => state.assets);
  const cancel = useEditor((state) => state.cancelImport);
  const importing = useEditor((state) =>
    state.operation?.name === "Importing image" && state.operation.state === "running");
  const room = assets.find((asset) => asset.id === draft?.backgroundId);
  const art = assets.find((asset) => asset.id === draft?.artworkId);
  return <section className="sources"><h2>Sources</h2>
    <div className="source-item"><strong>Room background</strong>
      <small title={room?.name}>{room?.name ?? "No room selected"}</small>
      <ImportButton title={room ? "Replace room" : "Import room"} source="backgroundId" />
    </div>
    <div className="source-item"><strong>Poster artwork</strong>
      <small title={draft?.wall ? undefined : art?.name}>
        {draft?.wall ? draft.wall.slots.length ? "Assign in Placement" : "Add a slot in Placement" : art?.name ?? "No poster selected"}
      </small>
      <ImportButton title={art && !draft?.wall ? "Replace poster" : "Import poster"}
        source={draft?.wall ? undefined : "artworkId"} />
    </div>
    {importing && <button onClick={cancel}>Cancel import</button>}
  </section>;
}

function usePreview(draft: Layout | null) {
  const [image, setImage] = useState<HTMLImageElement>();
  const [sourceId, setSourceId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!draft?.backgroundId) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      let url: string | undefined;
      try {
        const response = await requestRender("preview=true", draft, controller.signal);
        url = URL.createObjectURL(await response.blob());
        const decoded = new window.Image();
        decoded.src = url;
        await decoded.decode();
        if (controller.signal.aborted) return;
        setImage(decoded);
        setSourceId(draft.backgroundId);
      } catch (value) {
        if (!controller.signal.aborted) setError(value instanceof Error ? value.message : String(value));
      } finally {
        if (url) URL.revokeObjectURL(url);
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 150);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [draft, revision]);
  return { image: sourceId === draft?.backgroundId ? image : undefined, error, loading,
    retry: () => setRevision((value) => value + 1) };
}

export function EditorCanvas({ selected, onSelect }: {
  selected: number; onSelect: (index: number) => void;
}) {
  const draft = useEditor((state) => state.draft);
  const canUndo = useEditor((state) => Boolean(state.past.length));
  const canRedo = useEditor((state) => Boolean(state.future.length));
  const { update, undo, redo, sample } = useEditor.getState();
  const wall = draft?.wall;
  const currentSlotId = useEditor((state) => state.selectedSlot);
  const { data: guides } = useWallInspection();
  const busy = useEditor((state) => state.operation?.state === "running");
  const { image, error, loading, retry } = usePreview(draft);
  const stageBox = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [panMode, setPanMode] = useState(false);
  const [finishedRoom, setFinishedRoom] = useState(() => sessionStorage.getItem("finishedEdgeRoom"));
  const editingEdges = Boolean(wall) || finishedRoom !== draft?.backgroundId;
  function setEdgeEditing(editing: boolean) {
    const roomId = editing ? null : draft?.backgroundId ?? null;
    if (roomId) sessionStorage.setItem("finishedEdgeRoom", roomId);
    else sessionStorage.removeItem("finishedEdgeRoom");
    setFinishedRoom(roomId);
  }
  function finishEdges() {
    if (editingEdges && !wall && draft?.artworkId && !panMode) setEdgeEditing(false);
  }
  const [pan, setPan] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const element = stageBox.current;
    if (!element || !image) return;
    function scrollCanvas(event: WheelEvent) {
      if (!event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      // Wheel mice may report lines or pages; trackpads normally report pixels.
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element!.clientHeight : 1;
      const dx = (event.deltaX + (event.shiftKey ? event.deltaY : 0)) * unit;
      const dy = event.shiftKey ? 0 : event.deltaY * unit;
      setPan(({ x, y }) => ({ x: x - dx, y: y - dy }));
    }
    element.addEventListener("wheel", scrollCanvas, { passive: false });
    return () => element.removeEventListener("wheel", scrollCanvas);
  }, [image]);
  const [dragged, setDragged] = useState<{ index: number; value: Point }>();
  useEffect(() => {
    const element = stageBox.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const fit = image ? Math.max(0.01, Math.min(
    (size.width - 32) / image.width, (size.height - 32) / image.height,
  )) : 1;
  const width = (image?.width ?? 0) * fit * zoom;
  const height = (image?.height ?? 0) * fit * zoom;
  const activeCorners = wall?.corners ?? draft?.corners;
  const points = activeCorners?.map((point, index) => dragged?.index === index ? dragged.value : point);
  function changePoint(index: number, ball: Konva.Group, done: boolean) {
    if (!activeCorners) return;
    const value = { x: clamp(ball.x() / width), y: clamp(ball.y() / height) };
    ball.position({ x: value.x * width, y: value.y * height });
    if (!done) { setDragged({ index, value }); return; }
    const next = [...activeCorners] as Layout["corners"];
    next[index] = value;
    update(wall ? { wall: { ...wall, corners: next, calibrated: false } } : { corners: next });
    setDragged(undefined);
  }
  function dropSlot(group: Konva.Group, id?: string) {
    const offset = group.position();
    const pointer = group.getParent()?.getRelativePointerPosition();
    group.position({ x: 0, y: 0 });
    if (!draft || !pointer || !width || !height) return;
    if (wall && id) {
      const start = wallPoint(wall, { x: (pointer.x - offset.x) / width, y: (pointer.y - offset.y) / height });
      const end = wallPoint(wall, { x: pointer.x / width, y: pointer.y / height });
      if (!start || !end) return;
      update({ wall: { ...wall, slots: wall.slots.map(slot => slot.id === id ? {
        ...slot, xMm: Math.min(20000, Math.max(0, slot.xMm + end.x - start.x)),
        yMm: Math.min(20000, Math.max(0, slot.yMm + end.y - start.y)),
      } : slot) } });
    } else if (!wall) {
      const xs = draft.corners.map(p => p.x), ys = draft.corners.map(p => p.y);
      const dx = Math.max(-Math.min(...xs), Math.min(1 - Math.max(...xs), offset.x / width));
      const dy = Math.max(-Math.min(...ys), Math.min(1 - Math.max(...ys), offset.y / height));
      update({ corners: draft.corners.map(p => ({ x: p.x + dx, y: p.y + dy })) as Layout["corners"] });
    }
  }
  return <>
    <div className="canvas-toolbar" aria-label="Canvas tools">
      <div className="tool-group history-tools">
        <button className="icon-button" aria-label="Undo" title="Undo (Ctrl+Z)"
          aria-keyshortcuts="Control+Z Meta+Z" disabled={!canUndo} onClick={undo}><Undo2 size={17} /></button>
        <button className="icon-button" aria-label="Redo" title="Redo (Ctrl+Y or Ctrl+Shift+Z)"
          aria-keyshortcuts="Control+Y Control+Shift+Z Meta+Y Meta+Shift+Z"
          disabled={!canRedo} onClick={redo}><Redo2 size={17} /></button>
        <details className="canvas-shortcuts">
          <summary>Shortcuts</summary>
          <div className="shortcut-list">
            <dl>
              <div><dt>{wall ? "Remove selected slot" : "Clear artwork"}</dt><dd><kbd>Delete</kbd></dd></div>
              <div><dt>Undo</dt><dd><kbd>Ctrl</kbd> + <kbd>Z</kbd></dd></div>
              <div><dt>Redo</dt><dd><kbd>Ctrl</kbd> + <kbd>Y</kbd> or <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd></dd></div>
              <div><dt>Export mockup</dt><dd><kbd>Ctrl</kbd> + <kbd>Enter</kbd></dd></div>
            </dl>
            <p className="shortcut-context">With the canvas or its tools focused</p>
            <dl>
              <div><dt>Zoom in / out</dt><dd><kbd>+</kbd> / <kbd>−</kbd></dd></div>
              <div><dt>Fit to canvas</dt><dd><kbd>0</kbd></dd></div>
              <div><dt>Toggle pan on focused canvas</dt><dd><kbd>Space</kbd></dd></div>
              <div><dt>Scroll canvas</dt><dd><kbd>Alt</kbd> + scroll</dd></div>
              <div><dt>Scroll canvas horizontally</dt><dd><kbd>Alt</kbd> + <kbd>Shift</kbd> + scroll</dd></div>
            </dl>
          </div>
        </details>
      </div>
      <div className="tool-group">
        {image && !wall && draft?.artworkId && <button onClick={() => setEdgeEditing(!editingEdges)}>
          {editingEdges ? "Done editing edges" : "Edit edges"}
        </button>}
        <button className="icon-button" aria-label="Zoom out" title="Zoom out (-)" aria-keyshortcuts="-" disabled={!image || zoom <= .5}
          onClick={() => setZoom((value) => Math.max(.5, value - .25))}><Minus size={16} /></button>
        <span className="zoom-readout">{Math.round(zoom * 100)}%</span>
        <button className="icon-button" aria-label="Zoom in" title="Zoom in (+)" aria-keyshortcuts="= plus" disabled={!image || zoom >= 3}
          onClick={() => setZoom((value) => Math.min(3, value + .25))}><Plus size={16} /></button>
        <button className="icon-button" aria-label="Fit to canvas" title="Fit to canvas (0)"
          aria-keyshortcuts="0" disabled={!image}
          onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}><Maximize2 size={16} /></button>
        <button className="icon-button" aria-label="Pan canvas" title="Pan canvas (Space)" aria-keyshortcuts="Space" aria-pressed={panMode}
          disabled={!image} onClick={() => setPanMode(!panMode)}><Move size={16} /></button>
      </div>
    </div>
    <div className={"canvas-panel " + (image ? "has-image" : "")}>
      <div className="canvas-stage" ref={stageBox} tabIndex={image ? 0 : undefined}
        aria-label={!editingEdges ? "Room preview. Choose Edit edges to adjust the poster." :
          wall ? "Room canvas. Drag inside a slot to move it, or edit its X and Y in Placement." :
          "Room canvas. Drag inside the poster to move it, or use the corner position fields."}
        onKeyDown={(event) => {
          if (image && event.key === " " && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
            event.preventDefault();
            if (!event.repeat) setPanMode(value => !value);
            return;
          }
          if (!panMode || !event.key.startsWith("Arrow")) return;
          event.preventDefault();
          setPan(({ x, y }) => ({
            x: x + (event.key === "ArrowLeft" ? -16 : event.key === "ArrowRight" ? 16 : 0),
            y: y + (event.key === "ArrowUp" ? -16 : event.key === "ArrowDown" ? 16 : 0),
          }));
        }}>
        {image && size.width > 24 && size.height > 24 && <Stage width={size.width} height={size.height}
          className={panMode ? "panning" : ""} onPointerClick={event => {
            if (event.target === event.currentTarget || event.target.getClassName() === "Image") finishEdges();
          }}>
          <Layer>
            <Group x={(size.width - width) / 2 + pan.x} y={(size.height - height) / 2 + pan.y}
              draggable={panMode} onDragEnd={(event) => {
                if (!panMode || event.target !== event.currentTarget) return;
                setPan({ x: event.target.x() - (size.width - width) / 2,
                  y: event.target.y() - (size.height - height) / 2 });
              }}>
              <CanvasImage image={image} width={width} height={height} />
              {wall && !dragged && guides && <>
                {guides.obstacles.map(({ id, points }) => <Line key={id} closed
                  points={points.flatMap(([x, y]) => [x * width, y * height])}
                  stroke="#fff0e0" fill="#62290d55" strokeWidth={2} dash={[5, 4]} listening={false} />)}
                {guides.slots.map(({ id, points }) => {
                  const selectedSlot = activeSlot(wall, currentSlotId)?.id === id;
                  const path = points.flatMap(([x, y]) => [x * width, y * height]);
                  const select = () => { if (!panMode) useEditor.getState().selectSlot(id); };
                  const x = (points[0][0] + points[1][0]) * width / 2;
                  const y = (points[0][1] + points[1][1]) * height / 2 - 20;
                  const showLabel = selectedSlot || Math.abs(points[1][0] - points[0][0]) * width >= 42;
                  const label = wall.slots.find((slot) => slot.id === id)?.label;
                  return <Group key={id} draggable={!panMode} onDragStart={select}
                    onDragEnd={event => dropSlot(event.currentTarget as Konva.Group, id)}>
                    <Line closed points={path} stroke="#152840" strokeWidth={selectedSlot ? 4 : 3} listening={false} />
                    <Line closed points={path} stroke={selectedSlot ? "#f5c678" : "#e8f3ff"} strokeWidth={selectedSlot ? 2 : 1}
                      fill="transparent" onClick={select} onTap={select} />
                    {showLabel && <Group x={x - 21} y={y} listening={false}>
                      <Rect width={42} height={17} cornerRadius={4} fill={selectedSlot ? "#b86b11" : "#152840"} />
                      <Text text={label} y={3} width={42} fontSize={11} fontStyle="bold" align="center" fill="#fff" />
                    </Group>}
                  </Group>;
                })}
              </>}
              {editingEdges && (wall || draft?.artworkId) && points && <Group draggable={!wall && !panMode}
                onDragEnd={event => {
                  if (event.target === event.currentTarget) dropSlot(event.currentTarget as Konva.Group);
                }}>
                <Line closed points={points.flatMap(({ x, y }) => [x * width, y * height])} stroke="#152840" strokeWidth={3} listening={false} />
                <Line closed points={points.flatMap(({ x, y }) => [x * width, y * height])} stroke="#e8f3ff" strokeWidth={1}
                  listening={!wall} fill={wall ? undefined : "transparent"} />
                {points.map(({ x, y }, index) => <Group key={index} x={x * width} y={y * height}
                  draggable={!panMode} onClick={() => onSelect(index)} onTap={() => onSelect(index)}
                  onDragStart={() => onSelect(index)}
                  onDragMove={(event) => changePoint(index, event.currentTarget as Konva.Group, false)}
                  onDragEnd={(event) => changePoint(index, event.currentTarget as Konva.Group, true)}>
                  <Circle radius={16} fill="transparent" />
                  <Rect x={-4} y={-4} width={8} height={8} stroke="#152840" strokeWidth={3} listening={false} />
                  <Rect x={-4} y={-4} width={8} height={8} stroke={selected === index ? "#f5c678" : "#f8fbff"}
                    strokeWidth={selected === index ? 2 : 1} listening={false} />
                </Group>)}
              </Group>}
            </Group>
          </Layer>
        </Stage>}
      </div>
      {!image && !draft?.backgroundId && <div className="canvas-empty">
        <EmptyState icon={<ScanLine size={28} />} title="Start with a room"
          detail="Add a room background and a poster, then align the four corners on the wall.">
          <ImportButton title="Import room" source="backgroundId" primary />
          <button disabled={!draft || busy} onClick={() => void sample()}><ImagePlus size={16} />Try a sample</button>
        </EmptyState>
      </div>}
      {draft?.backgroundId && error && <div className="canvas-message preview-error" role="alert">
        <span>{error}</span><button onClick={retry}>Retry preview</button>
      </div>}
      {!error && draft?.backgroundId && (!image || loading) && <p className="canvas-message" role="status">
        {image ? "Updating preview…" : "Loading preview…"}
      </p>}
    </div>
    <div className="canvas-meta">
      <span>{image ? "Mockup preview" : "Canvas"}</span>
      <span>{wall ? wall.calibrated ? "Calibrated wall" : "Approximate wall scale" :
        draft?.calibration ? "Calibrated slot size" : "Approximate placement"}</span>
    </div>
  </>;
}

export function Placement({ selected, onSelect }: {
  selected: number; onSelect: (index: number) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const draft = useEditor((state) => state.draft);
  const format = useEditor((state) => state.format);
  const { update, setFormat } = useEditor.getState();
  const ready = Boolean(draft?.backgroundId && draft.artworkId);
  const wall = draft?.wall;
  const activeCorners = wall?.corners ?? draft?.corners;
  const cornerFields = <fieldset className="positions" disabled={wall ? !draft?.backgroundId : !ready}>
    <legend>{wall ? "Wall corners" : "Corner positions"}</legend>
    <div className="corner-row corner-heading"><span>Point</span><span>X %</span><span>Y %</span></div>
    {corners.map((name, index) => <div key={name} className={"corner-row " + (selected === index && (ready || wall) ? "selected" : "")}>
      <button type="button" className="corner-label" aria-pressed={selected === index && Boolean(ready || wall)} onClick={() => onSelect(index)}>
        <span className="corner-number">{index + 1}</span>{name}
      </button>
      {(["x", "y"] as const).map((axis) => {
        const coordinate = activeCorners?.[index][axis];
        return <input key={axis + coordinate} aria-label={name + " " + axis.toUpperCase() + " percent"}
          type="number" min={0} max={100} step=".1" defaultValue={coordinate === undefined ? "" : +(coordinate * 100).toFixed(2)}
          onFocus={() => onSelect(index)}
          onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
          onBlur={(event) => {
            if (!activeCorners) return;
            const value = event.currentTarget.valueAsNumber / 100;
            if (Number.isFinite(value) && value !== +activeCorners[index][axis].toFixed(4)) {
              const next = [...activeCorners] as Layout["corners"];
              next[index] = { ...next[index], [axis]: value };
              update(wall ? { wall: { ...wall, corners: next, calibrated: false } } : { corners: next });
            }
            const saved = useEditor.getState().draft!;
            event.currentTarget.value = String(+((saved.wall?.corners ?? saved.corners)[index][axis] * 100).toFixed(2));
          }} />;
      })}
    </div>)}
  </fieldset>;
  return <div className="placement">
    <h2 ref={heading} tabIndex={-1}>Placement</h2>
    {wall && <div className="wall-actions">
      <button type="button" onClick={() => {
        update({ wall: null });
        heading.current?.focus();
      }}>Switch to single poster</button>
    </div>}
    {wall && draft ? <WallPlacement draft={draft} cornerFields={cornerFields} /> : <>
    {!ready && <p className="muted">{draft?.backgroundId ? "Import a poster or choose one from Assets." :
      "Add a room and poster to position your artwork."}</p>}
    {(draft?.backgroundId || draft?.artworkId) && <div className="wall-actions">
      <button type="button" aria-disabled={!draft?.artworkId} aria-keyshortcuts="Delete" title="Clear artwork (Delete)" onClick={() => {
        if (draft?.artworkId) update({ artworkId: null });
      }}>Clear artwork</button>
      <button type="button" disabled={!ready} onClick={() => update(defaultCornerPlacement)}>Reset placement</button>
    </div>}
    <fieldset disabled={!ready}>
      <div className="field-row"><label htmlFor="art-fit">Artwork fit</label>
        <select id="art-fit" value={draft?.fit ?? "contain"}
          onChange={(event) => update({ fit: event.target.value as Layout["fit"] })}>
          <option value="contain">Contain</option><option value="cover">Cover · crop</option>
        </select></div>
      <div className="field-row"><label htmlFor="frame">Frame</label>
        <select id="frame" value={draft?.frame ?? "black"} onChange={(event) => update({ frame: event.target.value as Layout["frame"] })}>
          <option value="none">None</option><option value="black">Black</option>
          <option value="oak">Oak</option><option value="white">White</option>
        </select></div>
    </fieldset>
    {cornerFields}
    <details className="calibration">
      <summary><CircleHelp size={15} /> Slot calibration</summary>
      <p className="muted">Enter the measured outer dimensions of the four-corner placement.</p>
      <form onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        update({ calibration: { widthMm: Number(data.get("width")), heightMm: Number(data.get("height")) } });
      }}>
        <label>Width (mm)<input type="number" min="1" max="10000" name="width" required
          key={"w" + draft?.calibration?.widthMm} defaultValue={draft?.calibration?.widthMm} /></label>
        <label>Height (mm)<input type="number" min="1" max="10000" name="height" required
          key={"h" + draft?.calibration?.heightMm} defaultValue={draft?.calibration?.heightMm} /></label>
        <button disabled={!ready}>Apply</button>
        {draft?.calibration && <button type="button" onClick={() => update({ calibration: null })}>Clear</button>}
      </form>
    </details>
    {draft?.backgroundId && <details className="wall-details"><summary>Multi-slot wall layout</summary>
      <WallPreset draft={draft} />
    </details>}
    </>}
    <FinishingLayers />
    <SaveTemplate />
    <div className="field-row export-format"><label htmlFor="export-format">Export format</label>
      <select id="export-format" value={format} onChange={(event) => setFormat(event.target.value as ExportFormat)}>
        <option value="png">PNG</option><option value="jpeg">JPEG</option><option value="webp">WebP</option>
      </select></div>
  </div>;
}
