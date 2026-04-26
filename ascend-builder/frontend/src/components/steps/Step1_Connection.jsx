import { useState } from "react";

import * as client from "../../api/client";
import Badge from "../shared/Badge";
import FormInput from "../shared/FormInput";

export default function Step1Connection({ state, dispatch }) {
  const [loading, setLoading] = useState(false);

  const { connection } = state;

  const handleChange = (field, value) => {
    dispatch({
      type: "SET_CONNECTION_FIELD",
      payload: { field, value }
    });
  };

  const handleTestConnection = async () => {
    setLoading(true);
    dispatch({
      type: "SET_CONNECTION_STATUS",
      payload: { status: "connecting", error: "" }
    });

    try {
      const result = await client.testConnection({
        account: connection.account,
        user: connection.user,
        password: connection.password,
        warehouse: connection.warehouse,
        database: connection.database,
        schema: connection.schema,
        role: connection.role
      });

      dispatch({
        type: "SET_SESSION",
        payload: {
          sessionId: result.session_id,
          connectedAs: result.connected_as
        }
      });

      dispatch({
        type: "SET_OUTPUT_FIELD",
        payload: { field: "db", value: connection.database }
      });
      dispatch({
        type: "SET_OUTPUT_FIELD",
        payload: { field: "schema", value: connection.schema }
      });
      dispatch({
        type: "SET_OUTPUT_FIELD",
        payload: { field: "warehouse", value: connection.warehouse }
      });
      dispatch({
        type: "SET_OUTPUT_FIELD",
        payload: { field: "role", value: connection.role }
      });

      dispatch({
        type: "SET_CONNECTION_STATUS",
        payload: { status: "connected", error: "" }
      });
    } catch (error) {
      dispatch({
        type: "SET_CONNECTION_STATUS",
        payload: { status: "error", error: error.message }
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section>
      <h2>Step 1: Snowflake Connection</h2>
      <p>Test your Snowflake credentials to start a live metadata session.</p>

      <div className="connection-grid">
        <div className="card">
          <FormInput
            label="Account"
            value={connection.account}
            onChange={(value) => handleChange("account", value)}
            placeholder="xy12345.us-east-1"
          />
          <FormInput
            label="URL"
            value={connection.url}
            onChange={(value) => handleChange("url", value)}
            placeholder="https://xy12345.us-east-1.snowflakecomputing.com"
          />
          <FormInput
            label="Warehouse"
            value={connection.warehouse}
            onChange={(value) => handleChange("warehouse", value)}
            placeholder="COMPUTE_WH"
          />
          <FormInput
            label="Database"
            value={connection.database}
            onChange={(value) => handleChange("database", value)}
            placeholder="SOURCE_DB"
          />
          <FormInput
            label="Schema"
            value={connection.schema}
            onChange={(value) => handleChange("schema", value)}
            placeholder="PUBLIC"
          />
          <FormInput
            label="Role"
            value={connection.role}
            onChange={(value) => handleChange("role", value)}
            placeholder="SYSADMIN"
          />
        </div>

        <div className="card">
          <FormInput
            label="Username"
            value={connection.user}
            onChange={(value) => handleChange("user", value)}
            placeholder="SNOWFLAKE_USER"
          />
          <FormInput
            label="Password"
            type="password"
            value={connection.password}
            onChange={(value) => handleChange("password", value)}
            placeholder="SNOWFLAKE_PASSWORD"
          />

          <button type="button" disabled={loading} onClick={handleTestConnection}>
            {loading ? "Testing..." : "Test Connection"}
          </button>

          {connection.status === "connected" && (
            <div className="status-block">
              <Badge tone="success">Connected</Badge>
              <p>Session active for user {connection.connectedAs}</p>
            </div>
          )}

          {connection.status === "error" && (
            <div className="status-block">
              <Badge tone="danger">Connection failed</Badge>
              <p className="error-message">{connection.error}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
