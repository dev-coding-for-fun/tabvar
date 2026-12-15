import { useRouteLoaderData } from "react-router";
import type { ResolvedUiState, UiSurface } from "~/lib/uiFlags";

interface RootUiLoaderShape {
  ui?: ResolvedUiState;
}

export function useUiState(): ResolvedUiState | undefined {
  const rootData = useRouteLoaderData("root") as RootUiLoaderShape | undefined;
  return rootData?.ui;
}

export function useUiSurface(surface: UiSurface): boolean {
  const ui = useUiState();
  return ui?.surfaces[surface] ?? false;
}
