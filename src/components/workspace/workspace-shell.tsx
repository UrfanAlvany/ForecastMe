"use client";

import { useEffect, useRef } from "react";

import { WorkspaceHeader } from "@/components/workspace/workspace-header";
import { StepUpload } from "@/components/workspace/step-upload";
import { StepForecast } from "@/components/workspace/step-forecast";
import { StepAnalysis } from "@/components/workspace/step-analysis";
import { StepConfigure } from "@/components/workspace/step-configure";
import { StepMapping } from "@/components/workspace/step-mapping";
import { WorkspaceProvider, useWorkspaceDispatch, useWorkspaceState } from "@/lib/workspace/context";
import { STEP_ORDER, type WorkspaceStep } from "@/lib/workspace/types";

function StepRouter({ step }: { step: WorkspaceStep }) {
  switch (step) {
    case "upload":
      return <StepUpload />;
    case "analysis":
      return <StepAnalysis />;
    case "mapping":
      return <StepMapping />;
    case "configure":
      return <StepConfigure />;
    case "forecast":
      return <StepForecast />;
    default:
      return <StepUpload />;
  }
}

function WorkspaceContent() {
  const { step } = useWorkspaceState();
  const dispatch = useWorkspaceDispatch();
  const currentIdx = STEP_ORDER.indexOf(step);
  const didReadUrl = useRef(false);

  // On mount only: read URL and seed context if a valid step param exists
  useEffect(() => {
    if (didReadUrl.current) return;
    didReadUrl.current = true;

    const url = new URL(window.location.href);
    const urlStep = url.searchParams.get("step") as WorkspaceStep | null;

    if (urlStep && STEP_ORDER.includes(urlStep) && urlStep !== step) {
      dispatch({ type: "SET_STEP", step: urlStep });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep URL in sync whenever step changes
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("step") !== step) {
      url.searchParams.set("step", step);
      window.history.replaceState({}, "", url.toString());
    }
  }, [step]);

  return (
    <div className="grain relative min-h-screen">
      <WorkspaceHeader />

      <section className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 pb-20 pt-8 md:px-8">
        {/* Back navigation */}
        {currentIdx > 0 && (
          <button
            onClick={() => dispatch({ type: "SET_STEP", step: STEP_ORDER[currentIdx - 1] })}
            className="inline-flex w-fit items-center gap-1.5 text-sm text-txt-3 transition hover:text-txt-1"
          >
            <span>&#8592;</span>
            <span>Back to {STEP_ORDER[currentIdx - 1].charAt(0).toUpperCase() + STEP_ORDER[currentIdx - 1].slice(1)}</span>
          </button>
        )}

        {/* Step content with fade-up animation */}
        <div key={step} style={{ animation: "fade-up 0.4s ease-out both" }}>
          <StepRouter step={step} />
        </div>
      </section>
    </div>
  );
}

export function WorkspaceShell() {
  return (
    <WorkspaceProvider>
      <WorkspaceContent />
    </WorkspaceProvider>
  );
}
