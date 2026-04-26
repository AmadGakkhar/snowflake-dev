import { useReducer } from "react";

import { disconnect } from "./api/client";
import Sidebar from "./components/layout/Sidebar";
import StepsFooter from "./components/layout/StepsFooter";
import Topbar from "./components/layout/Topbar";
import Step1Connection from "./components/steps/Step1_Connection";
import Step2OutputTarget from "./components/steps/Step2_OutputTarget";
import Step3OperatingMode from "./components/steps/Step3_OperatingMode";
import Step4SchemaConfig from "./components/steps/Step4_SchemaConfig";
import Step5ColumnRoles from "./components/steps/Step5_ColumnRoles";
import Step6FakerConfig from "./components/steps/Step6_FakerConfig";
import Step7ReviewExport from "./components/steps/Step7_ReviewExport";
import Toast from "./components/shared/Toast";
import { initialState } from "./state/initialState";
import { reducer } from "./state/reducer";

const MAX_STEP = 6;

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState);

  const handleBack = () => {
    dispatch({
      type: "SET_STEP",
      payload: Math.max(0, state.currentStep - 1)
    });
  };

  const handleNext = () => {
    dispatch({
      type: "SET_STEP",
      payload: Math.min(MAX_STEP, state.currentStep + 1)
    });
  };

  const handleReset = async () => {
    if (state.sessionId) {
      try {
        await disconnect(state.sessionId);
      } catch (_ignored) {
        // Ignore disconnect failures during reset to avoid locking the UI.
      }
    }

    dispatch({ type: "RESET" });
    dispatch({ type: "SET_STEP", payload: 0 });
  };

  const canNext = state.currentStep === 0 ? state.connection.status === "connected" : true;

  return (
    <div className="app-shell">
      <Topbar
        status={state.connection.status}
        connectedAs={state.connection.connectedAs}
        onReset={handleReset}
      />

      <div className="main-grid">
        <Sidebar
          currentStep={state.currentStep}
          onSelect={(step) => dispatch({ type: "SET_STEP", payload: step })}
        />

        <main className="content">
          {state.currentStep === 0 && <Step1Connection state={state} dispatch={dispatch} />}
          {state.currentStep === 1 && <Step2OutputTarget state={state} dispatch={dispatch} />}
          {state.currentStep === 2 && <Step3OperatingMode state={state} dispatch={dispatch} />}
          {state.currentStep === 3 && <Step4SchemaConfig state={state} dispatch={dispatch} />}
          {state.currentStep === 4 && <Step5ColumnRoles state={state} dispatch={dispatch} />}
          {state.currentStep === 5 && <Step6FakerConfig state={state} dispatch={dispatch} />}
          {state.currentStep === 6 && <Step7ReviewExport state={state} dispatch={dispatch} />}

          <StepsFooter
            currentStep={state.currentStep}
            canNext={canNext}
            onBack={handleBack}
            onNext={handleNext}
          />
        </main>
      </div>

      <Toast toast={state.toast} onClose={() => dispatch({ type: "SET_TOAST", payload: null })} />
    </div>
  );
}
