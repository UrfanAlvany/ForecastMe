"use client";

import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from "react";

import type { WorkspaceAction, WorkspaceState } from "@/lib/workspace/types";

const initialState: WorkspaceState = {
  step: "upload",
  parsedDataset: null,
  analysisResult: null,
  aiNarrative: null,
  forecastConfig: null,
  forecastResult: null,
  backtestResult: null,
  loading: false,
  error: null,
};

function workspaceReducer(state: WorkspaceState, action: WorkspaceAction): WorkspaceState {
  switch (action.type) {
    case "SET_STEP":
      return { ...state, step: action.step, error: null };
    case "SET_PARSED_DATASET":
      return {
        ...state,
        parsedDataset: action.dataset,
        analysisResult: null,
        aiNarrative: null,
        forecastConfig: null,
        forecastResult: null,
        backtestResult: null,
        error: null,
      };
    case "SET_ANALYSIS_RESULT":
      return { ...state, analysisResult: action.result };
    case "SET_AI_NARRATIVE":
      return { ...state, aiNarrative: action.narrative };
    case "SET_FORECAST_CONFIG":
      return { ...state, forecastConfig: action.config };
    case "SET_FORECAST_RESULT":
      return { ...state, forecastResult: action.result };
    case "SET_BACKTEST_RESULT":
      return { ...state, backtestResult: action.result };
    case "SET_LOADING":
      return { ...state, loading: action.loading };
    case "SET_ERROR":
      return { ...state, error: action.error };
    case "RESET":
      return initialState;
    default:
      return state;
  }
}

const WorkspaceStateContext = createContext<WorkspaceState>(initialState);
const WorkspaceDispatchContext = createContext<Dispatch<WorkspaceAction>>(() => {});

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(workspaceReducer, initialState);

  return (
    <WorkspaceStateContext.Provider value={state}>
      <WorkspaceDispatchContext.Provider value={dispatch}>
        {children}
      </WorkspaceDispatchContext.Provider>
    </WorkspaceStateContext.Provider>
  );
}

export function useWorkspaceState() {
  return useContext(WorkspaceStateContext);
}

export function useWorkspaceDispatch() {
  return useContext(WorkspaceDispatchContext);
}
