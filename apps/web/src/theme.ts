import { useEffect, useState } from "react";

export type Appearance = "system" | "light" | "dark";
const system = matchMedia("(prefers-color-scheme: dark)");
const saved = localStorage.getItem("studio-appearance");
const initial = saved === "light" || saved === "dark" ? saved : "system";

function apply(appearance: Appearance) {
  document.documentElement.dataset.theme =
    appearance === "system" ? (system.matches ? "dark" : "light") : appearance;
}
apply(initial);

export function useAppearance() {
  const [appearance, setAppearance] = useState<Appearance>(initial);
  const [systemDark, setSystemDark] = useState(system.matches);
  useEffect(() => {
    localStorage.setItem("studio-appearance", appearance);
    const update = () => { setSystemDark(system.matches); apply(appearance); };
    update();
    if (appearance !== "system") return;
    system.addEventListener("change", update);
    return () => system.removeEventListener("change", update);
  }, [appearance]);
  return [appearance === "system" ? (systemDark ? "dark" : "light") : appearance, setAppearance] as const;
}

