import { useEffect, useMemo, useState } from "react";

import * as client from "../../api/client";

const COMMON_METHODS = [
  "first_name",
  "last_name",
  "email",
  "name",
  "phone_number",
  "address",
  "city",
  "state",
  "zipcode",
  "ssn",
  "date_of_birth"
];

export default function Step6FakerConfig({ state, dispatch }) {
  const [focused, setFocused] = useState(null);

  const fakerRows = useMemo(() => {
    const rows = [];
    Object.entries(state.columns).forEach(([table, columns]) => {
      Object.entries(columns).forEach(([column, definition]) => {
        if (definition.role === "Faker") {
          rows.push({
            table,
            column,
            method: state.fakerMethods?.[table]?.[column] || ""
          });
        }
      });
    });

    return rows;
  }, [state.columns, state.fakerMethods]);

  useEffect(() => {
    if (state.hasFetchedFakers) {
      return;
    }

    let cancelled = false;

    const run = async () => {
      const defaults = await client.fetchFakerDefaults(state.columns);
      if (cancelled) {
        return;
      }

      dispatch({ type: "SET_FAKER_METHODS", payload: defaults });
      dispatch({ type: "MARK_FETCHED", key: "hasFetchedFakers" });
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [dispatch, state.columns, state.hasFetchedFakers]);

  const applyChip = (method) => {
    if (!focused) {
      return;
    }

    dispatch({
      type: "SET_FAKER_METHOD",
      payload: {
        table: focused.table,
        column: focused.column,
        method
      }
    });
  };

  return (
    <section>
      <h2>Step 6: Faker Configuration</h2>
      <p>Assign faker methods to every column marked with role Faker.</p>

      {fakerRows.length === 0 ? (
        <p className="muted">
          No Faker columns found yet. Go to Step 5 and set one or more columns to Faker.
        </p>
      ) : (
        <>
          <div className="card">
            <table className="faker-table">
              <thead>
                <tr>
                  <th>Table</th>
                  <th>Column</th>
                  <th>Faker Method</th>
                </tr>
              </thead>
              <tbody>
                {fakerRows.map((row) => (
                  <tr key={`${row.table}-${row.column}`}>
                    <td className="mono">{row.table}</td>
                    <td className="mono">{row.column}</td>
                    <td>
                      <input
                        value={row.method}
                        onFocus={() => setFocused({ table: row.table, column: row.column })}
                        onChange={(event) =>
                          dispatch({
                            type: "SET_FAKER_METHOD",
                            payload: {
                              table: row.table,
                              column: row.column,
                              method: event.target.value
                            }
                          })
                        }
                        placeholder="e.g. first_name"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="chip-panel">
            <h4>Common faker methods</h4>
            <div className="chips">
              {COMMON_METHODS.map((method) => (
                <button
                  key={method}
                  type="button"
                  className="chip"
                  onClick={() => applyChip(method)}
                >
                  {method}
                </button>
              ))}
            </div>
            {!focused && <p className="muted">Focus an input field, then click a method chip.</p>}
          </div>
        </>
      )}
    </section>
  );
}
