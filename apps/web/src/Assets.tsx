import { FolderOpen, Image as ImageIcon, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { request } from "./api";
import { activeSlot, useEditor } from "./editorState";
import { EmptyState } from "./Shell";

export function ImportButton({ title, source, primary = false }: {
  title: string; source?: "backgroundId" | "artworkId"; primary?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useEditor((state) => state.upload);
  const busy = useEditor((state) => state.operation?.state === "running" || !state.draft);
  return <>
    <button type="button" className={primary ? "primary" : ""} disabled={busy} onClick={() => input.current?.click()}>
      <Upload size={15} aria-hidden="true" />{title}
    </button>
    <input type="file" hidden ref={input} accept="image/png,image/jpeg,image/webp"
      onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) void upload(file, source);
      }} />
  </>;
}

export function LocalThumbnail({ path, label, className = "asset-thumbnail" }: {
  path: string; label: string; className?: string;
}) {
  const element = useRef<HTMLDivElement>(null);
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const controller = new AbortController();
    let created: string | undefined;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      void request(path, { signal: controller.signal })
        .then((response) => response.blob())
        .then((blob) => {
          if (controller.signal.aborted) return;
          created = URL.createObjectURL(blob);
          setUrl(created);
        }).catch(() => {});
    }, { rootMargin: "120px" });
    if (element.current) observer.observe(element.current);
    return () => {
      observer.disconnect();
      controller.abort();
      if (created) URL.revokeObjectURL(created);
    };
  }, [path]);
  return <div className={className} ref={element}>
    {url ? <img src={url} alt={label} /> : <ImageIcon size={24} aria-hidden="true" />}
  </div>;
}

export function AssetLibrary() {
  const assets = useEditor((state) => state.assets);
  const folder = useRef<HTMLInputElement>(null);
  const operation = useEditor(state => state.operation);
  const folderControls = <>
    <button disabled={operation?.state === "running"} onClick={() => folder.current?.click()}>Import folder</button>
    {operation?.name === "Importing folder" && operation.state === "running" &&
      <button onClick={useEditor.getState().cancelImport}>Stop folder import</button>}
    <input hidden type="file" multiple ref={folder} {...{ webkitdirectory: "" }} onChange={e => {
      const files = Array.from(e.target.files ?? []); e.target.value = "";
      if (files.length) void useEditor.getState().uploadFolder(files);
    }} />
  </>;
  const assignLabel = useEditor(({ draft, selectedSlot }) => {
    if (!draft?.wall) return "Use as poster";
    const slot = activeSlot(draft.wall, selectedSlot);
    if (!slot) return null;
    return slot.groupId ? "Use for selected group" : "Use for selected slot";
  });
  const { assignArtwork, update } = useEditor.getState();
  if (!assets.length) return <EmptyState icon={<FolderOpen size={28} />}
    title="No assets yet" detail="Import a room or poster to add it to your local library.">
    <ImportButton title="Import image" primary />{folderControls}
  </EmptyState>;
  return <section className="asset-library" aria-label="Imported assets">
    <div className="library-tools"><span>{assets.length} {assets.length === 1 ? "image" : "images"}</span>
      <div className="asset-actions"><ImportButton title="Import image" primary />{folderControls}</div></div>
    <ul>{assets.map((asset) => <li key={asset.id}>
      <LocalThumbnail path={`/assets/${asset.id}/thumbnail`} label="" />
      <div className="asset-name"><strong title={asset.name}>{asset.name}</strong>
        <small>{asset.width} × {asset.height} px · {asset.format}</small></div>
      <div className="asset-actions">
        <button onClick={() => { update({ backgroundId: asset.id }); location.hash = "editor"; }}>Use as room</button>
        {assignLabel && <button onClick={() => { assignArtwork(asset.id); location.hash = "editor"; }}>{assignLabel}</button>}
      </div>
    </li>)}</ul>
  </section>;
}
