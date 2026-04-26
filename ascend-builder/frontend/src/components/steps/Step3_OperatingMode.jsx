const MODES = [
  {
    key: "speed",
    title: "Speed",
    description: "Optimize for fast generation and lighter correlation checks."
  },
  {
    key: "balanced",
    title: "Balanced",
    description: "Balanced generation strategy with practical quality and throughput."
  },
  {
    key: "quality",
    title: "Quality",
    description: "Maximize realistic relationships and stronger data coherence."
  }
];

export default function Step3OperatingMode({ state, dispatch }) {
  return (
    <section>
      <h2>Step 3: Operating Mode</h2>
      <p>Select generation behavior for the Ascend run.</p>

      <div className="mode-grid">
        {MODES.map((mode) => (
          <button
            key={mode.key}
            type="button"
            className={state.operatingMode === mode.key ? "mode-card active" : "mode-card"}
            onClick={() => dispatch({ type: "SET_OPERATING_MODE", payload: mode.key })}
          >
            <h3>{mode.title}</h3>
            <p>{mode.description}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
