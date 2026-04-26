import { useEffect, useMemo, useState } from "react";

import * as client from "../../api/client";
import Badge from "../shared/Badge";
import Skeleton from "../shared/Skeleton";
import TagInput from "../shared/TagInput";

function toTitleCase(value) {
  return value ? value : "";
}

export default function Step4SchemaConfig({ state, dispatch }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [newTable, setNewTable] = useState("");

  useEffect(() => {
    if (state.hasFetchedTables) {
      return;
    }

    if (state.connection.status !== "connected") {
      return;
    }

    let cancelled = false;

    const run = async () => {
      setLoading(true);
      setError("");

      try {
        const tablesResult = await client.fetchTables(
          state.sessionId,
          state.connection.database,
          state.connection.schema
        );

        const metadataResult = await client.fetchSchemaMetadata(
          state.sessionId,
          state.connection.database,
          state.connection.schema,
          tablesResult.tables
        );

        if (cancelled) {
          return;
        }

        dispatch({ type: "SET_TABLES", payload: metadataResult.schema_config });
        dispatch({ type: "MARK_FETCHED", key: "hasFetchedTables" });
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
    state.hasFetchedTables,
    state.sessionId
  ]);

  const tableNames = useMemo(() => Object.keys(state.tables), [state.tables]);

  const addTable = () => {
    if (!newTable.trim()) {
      return;
    }

    dispatch({ type: "ADD_TABLE", payload: newTable });
    setNewTable("");
  };

  const addFk = (table) => {
    const tableDef = state.tables[table];
    const nextColumn = `FK_${Object.keys(tableDef.foreignKeys).length + 1}`;
    dispatch({
      type: "SET_TABLE_FK",
      payload: {
        table,
        column: nextColumn,
        references_table: "",
        references_column: ""
      }
    });
  };

  const renameFkColumn = (table, oldColumn, newColumn) => {
    const normalized = newColumn.trim().toUpperCase();
    if (!normalized) {
      return;
    }

    const refs = state.tables[table].foreignKeys[oldColumn];
    dispatch({ type: "REMOVE_TABLE_FK", payload: { table, column: oldColumn } });
    dispatch({
      type: "SET_TABLE_FK",
      payload: {
        table,
        column: normalized,
        references_table: refs.references_table,
        references_column: refs.references_column
      }
    });
  };

  return (
    <section>
      <h2>Step 4: Schema Configuration</h2>
      <p>Auto-discover tables and key relationships, then adjust as needed.</p>

      {state.hasFetchedTables && (
        <Badge tone="success">
          Auto-populated from {toTitleCase(state.connection.database)}.{toTitleCase(state.connection.schema)}
        </Badge>
      )}

      <div className="row-inline add-table-row">
        <input
          value={newTable}
          onChange={(event) => setNewTable(event.target.value)}
          placeholder="Add table name"
        />
        <button type="button" onClick={addTable}>
          Add Table
        </button>
      </div>

      {loading && (
        <div className="stack-gap">
          <div className="card">
            <Skeleton className="skeleton-header" />
            <Skeleton className="skeleton-row" />
            <Skeleton className="skeleton-row" />
          </div>
          <div className="card">
            <Skeleton className="skeleton-header" />
            <Skeleton className="skeleton-row" />
            <Skeleton className="skeleton-row" />
          </div>
          <div className="card">
            <Skeleton className="skeleton-header" />
            <Skeleton className="skeleton-row" />
            <Skeleton className="skeleton-row" />
          </div>
        </div>
      )}

      {error && <p className="error-message">{error}</p>}

      {!loading && tableNames.length === 0 && (
        <p className="muted">No tables configured yet. Add one manually or reconnect and retry.</p>
      )}

      <div className="stack-gap">
        {tableNames.map((table) => {
          const tableDef = state.tables[table];
          const fkEntries = Object.entries(tableDef.foreignKeys || {});

          return (
            <article key={table} className="card">
              <div className="row-inline spread">
                <h3>{table}</h3>
                <button
                  type="button"
                  className="danger"
                  onClick={() => dispatch({ type: "REMOVE_TABLE", payload: table })}
                >
                  Remove Table
                </button>
              </div>

              <div>
                <h4>Primary Keys</h4>
                <TagInput
                  tags={tableDef.primaryKeys || []}
                  onChange={(primaryKeys) =>
                    dispatch({
                      type: "SET_TABLE_PKS",
                      payload: { table, primaryKeys }
                    })
                  }
                  placeholder="Type column name and press Enter"
                />
              </div>

              <div>
                <div className="row-inline spread">
                  <h4>Foreign Keys</h4>
                  <button type="button" className="subtle" onClick={() => addFk(table)}>
                    Add FK
                  </button>
                </div>

                {fkEntries.length === 0 ? (
                  <p className="muted">No foreign keys configured.</p>
                ) : (
                  <div className="stack-gap">
                    {fkEntries.map(([column, refs]) => (
                      <div key={`${table}-${column}`} className="fk-row">
                        <input
                          value={column}
                          onChange={(event) => renameFkColumn(table, column, event.target.value)}
                          placeholder="Child column"
                        />
                        <span className="arrow">→</span>
                        <select
                          value={refs.references_table || ""}
                          onChange={(event) =>
                            dispatch({
                              type: "SET_TABLE_FK",
                              payload: {
                                table,
                                column,
                                references_table: event.target.value,
                                references_column: refs.references_column || ""
                              }
                            })
                          }
                        >
                          <option value="">Select table</option>
                          {tableNames.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                        <input
                          value={refs.references_column || ""}
                          onChange={(event) =>
                            dispatch({
                              type: "SET_TABLE_FK",
                              payload: {
                                table,
                                column,
                                references_table: refs.references_table || "",
                                references_column: event.target.value.toUpperCase()
                              }
                            })
                          }
                          placeholder="Referenced column"
                        />
                        <button
                          type="button"
                          className="danger"
                          onClick={() => dispatch({ type: "REMOVE_TABLE_FK", payload: { table, column } })}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
