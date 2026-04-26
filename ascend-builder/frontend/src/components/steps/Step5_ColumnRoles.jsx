import { useEffect, useMemo, useState } from "react";

import * as client from "../../api/client";
import Skeleton from "../shared/Skeleton";

function toSchemaConfigForApi(tables) {
  const out = {};

  Object.entries(tables).forEach(([table, definition]) => {
    out[table] = {
      primary_keys: definition.primaryKeys,
      foreign_keys: definition.foreignKeys
    };
  });

  return out;
}

export default function Step5ColumnRoles({ state, dispatch }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeTable, setActiveTable] = useState("");
  const [newColumn, setNewColumn] = useState("");

  const tableNames = useMemo(() => Object.keys(state.tables), [state.tables]);

  useEffect(() => {
    if (!activeTable && tableNames.length > 0) {
      setActiveTable(tableNames[0]);
    }
    if (activeTable && !tableNames.includes(activeTable)) {
      setActiveTable(tableNames[0] || "");
    }
  }, [activeTable, tableNames]);

  useEffect(() => {
    if (state.hasFetchedColumns) {
      return;
    }
    if (state.connection.status !== "connected") {
      return;
    }
    if (tableNames.length === 0) {
      return;
    }

    let cancelled = false;

    const run = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await client.fetchColumnMetadata(
          state.sessionId,
          state.connection.database,
          state.connection.schema,
          tableNames,
          toSchemaConfigForApi(state.tables)
        );

        if (cancelled) {
          return;
        }

        dispatch({ type: "SET_COLUMNS", payload: response.tables_config });
        dispatch({ type: "MARK_FETCHED", key: "hasFetchedColumns" });
      } catch (runError) {
        if (!cancelled) {
          setError(runError.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [
    dispatch,
    state.connection.database,
    state.connection.schema,
    state.connection.status,
    state.hasFetchedColumns,
    state.sessionId,
    state.tables,
    tableNames
  ]);

  const columnEntries = activeTable ? Object.entries(state.columns[activeTable] || {}) : [];

  const addColumn = () => {
    if (!activeTable || !newColumn.trim()) {
      return;
    }

    dispatch({
      type: "ADD_COLUMN",
      payload: {
        table: activeTable,
        column: newColumn
      }
    });
    setNewColumn("");
  };

  return (
    <section>
      <h2>Step 5: Column Roles</h2>
      <p>Review and adjust PK, FK, Faker, and Correlative role assignments.</p>

      {error && <p className="error-message">{error}</p>}

      {loading && (
        <div className="card">
          <Skeleton className="skeleton-row" />
          <Skeleton className="skeleton-row" />
          <Skeleton className="skeleton-row" />
        </div>
      )}

      {!loading && tableNames.length === 0 && (
        <p className="muted">No tables available. Configure tables in Step 4 first.</p>
      )}

      {!loading && tableNames.length > 0 && (
        <>
          <div className="tabs">
            {tableNames.map((table) => (
              <button
                key={table}
                type="button"
                className={activeTable === table ? "tab active" : "tab"}
                onClick={() => setActiveTable(table)}
              >
                <span className="mono">{table}</span>
              </button>
            ))}
          </div>

          {activeTable && (
            <div className="card">
              <div className="row-inline">
                <input
                  value={newColumn}
                  onChange={(event) => setNewColumn(event.target.value)}
                  placeholder="Add column"
                />
                <button type="button" onClick={addColumn}>
                  Add Column
                </button>
              </div>

              <div className="stack-gap">
                {columnEntries.map(([column, definition]) => (
                  <div key={`${activeTable}-${column}`} className="column-row">
                    <span className="mono column-label">{column}</span>

                    <select
                      value={definition.role}
                      onChange={(event) =>
                        dispatch({
                          type: "SET_COLUMN_ROLE",
                          payload: {
                            table: activeTable,
                            column,
                            role: event.target.value
                          }
                        })
                      }
                    >
                      <option value="PK">PK</option>
                      <option value="FK">FK</option>
                      <option value="Faker">Faker</option>
                      <option value="Correlative">Correlative</option>
                    </select>

                    {definition.role === "FK" && (
                      <>
                        <select
                          value={definition.references_table || ""}
                          onChange={(event) =>
                            dispatch({
                              type: "SET_COLUMN_FK_REF",
                              payload: {
                                table: activeTable,
                                column,
                                references_table: event.target.value,
                                references_column: definition.references_column || ""
                              }
                            })
                          }
                        >
                          <option value="">Reference table</option>
                          {tableNames.map((tableName) => (
                            <option key={tableName} value={tableName}>
                              {tableName}
                            </option>
                          ))}
                        </select>
                        <input
                          value={definition.references_column || ""}
                          onChange={(event) =>
                            dispatch({
                              type: "SET_COLUMN_FK_REF",
                              payload: {
                                table: activeTable,
                                column,
                                references_table: definition.references_table || "",
                                references_column: event.target.value.toUpperCase()
                              }
                            })
                          }
                          placeholder="Reference column"
                        />
                      </>
                    )}

                    <button
                      type="button"
                      className="danger"
                      onClick={() =>
                        dispatch({
                          type: "REMOVE_COLUMN",
                          payload: { table: activeTable, column }
                        })
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}

                {columnEntries.length === 0 && (
                  <p className="muted">No columns for this table yet.</p>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
