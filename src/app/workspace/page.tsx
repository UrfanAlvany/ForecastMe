import type { Metadata } from "next";

import { WorkspaceShell } from "@/components/workspace/workspace-shell";

export const metadata: Metadata = {
  title: "Forecast Workspace | ForecastMe",
  description: "Upload historical sales data, analyze trends, and generate demand forecasts.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function WorkspacePage() {
  return <WorkspaceShell />;
}
