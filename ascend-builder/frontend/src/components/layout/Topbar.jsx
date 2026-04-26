import Badge from "../shared/Badge";

export default function Topbar({ status, connectedAs, onReset }) {
  return (
    <header className="topbar">
      <div>
        <h1>Ascend Snowflake Config Builder</h1>
        <p>Build Snowflake DNA configs with live schema introspection.</p>
      </div>
      <div className="topbar-actions">
        {status === "connected" ? (
          <Badge tone="success">Connected as {connectedAs}</Badge>
        ) : (
          <Badge tone="neutral">Not connected</Badge>
        )}
        <button type="button" className="subtle" onClick={onReset}>
          Reset Session
        </button>
      </div>
    </header>
  );
}
