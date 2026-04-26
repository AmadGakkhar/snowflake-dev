import { useEffect, useMemo, useState } from "react";

import JsonPreview from "../shared/JsonPreview";

function buildSnowflakeUrl(url, account) {
  if (url && url.trim()) {
    return url.trim();
  }

  const cleaned = (account || "").trim();
  if (!cleaned) {
    return "";
  }

  return `https://${cleaned.toLowerCase()}.snowflakecomputing.com`;
}

function buildJSON(state) {
  const schema_config = { tables: {} };
  const tables_config = {};
  const faker_config = {};

  Object.entries(state.tables).forEach(([table, def]) => {
    schema_config.tables[table] = {
      primary_keys: def.primaryKeys,
      foreign_keys: Object.fromEntries(
        Object.entries(def.foreignKeys)
          .filter(([, ref]) => ref.references_table)
          .map(([col, ref]) => [
            col,
            {
              references_table: ref.references_table,
              references_column: ref.references_column
            }
          ])
      )
    };

      if (!tables_config[table]) {
        tables_config[table] = {};
      }
  });

  Object.entries(state.columns).forEach(([table, cols]) => {
      tables_config[table] = tables_config[table] || {};
    Object.entries(cols).forEach(([col, def]) => {
      tables_config[table][col] = def.role;
    });
  });

  Object.entries(state.fakerMethods).forEach(([table, cols]) => {
    const filled = Object.fromEntries(
      Object.entries(cols).filter(([, method]) => method.trim())
    );

    if (Object.keys(filled).length > 0) {
      faker_config[table] = filled;
    }
  });

  return {
    database: {
      type: "snowflake",
      account: state.connection.account,
      url: buildSnowflakeUrl(state.connection.url, state.connection.account),
      user: state.connection.user,
      password: state.connection.password,
      warehouse: state.connection.warehouse,
      database: state.connection.database,
      schema: state.connection.schema,
      role: state.connection.role
    },
    output_db: state.output.db,
    output_schema: state.output.schema,
    output_warehouse: state.output.warehouse,
    output_role: state.output.role,
    operating_mode: state.operatingMode,
    schema_config,
    tables_config,
    faker_config
  };
}

export default function Step7ReviewExport({ state, dispatch }) {
  const [preview, setPreview] = useState(() => buildJSON(state));

  const fileName = useMemo(() => "ascend_snowflake_config.json", []);

  useEffect(() => {
    setPreview(buildJSON(state));
  }, [state]);

  const handleRefresh = () => {
    setPreview(buildJSON(state));
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(JSON.stringify(preview, null, 2));
    dispatch({
      type: "SET_TOAST",
      payload: { tone: "success", message: "JSON copied to clipboard." }
    });
  };

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(preview, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);

    dispatch({
      type: "SET_TOAST",
      payload: { tone: "success", message: `Downloaded ${fileName}.` }
    });
  };

  return (
    <section>
      <h2>Step 7: Review and Export</h2>
      <p>Inspect the final configuration payload and export it for Ascend execution.</p>

      <div className="warning-banner">
        This JSON contains plaintext credentials. Handle this file securely and do not commit it to
        version control.
      </div>

      <div className="row-inline">
        <button type="button" onClick={handleRefresh}>
          Refresh
        </button>
        <button type="button" className="subtle" onClick={handleCopy}>
          Copy to clipboard
        </button>
        <button type="button" className="subtle" onClick={handleDownload}>
          Download as {fileName}
        </button>
      </div>

      <JsonPreview value={preview} />
    </section>
  );
}
