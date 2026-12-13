import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import { Studio } from "./Studio";

document.documentElement.classList.add("js");

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 5_000 } },
});
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}><Studio /></QueryClientProvider>,
);
