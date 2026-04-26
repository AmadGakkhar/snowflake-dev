import { initialState } from "./initialState";

function normalizeTables(schemaConfig) {
  const next = {};

  Object.entries(schemaConfig || {}).forEach(([table, definition]) => {
    next[table] = {
      primaryKeys: [...(definition.primary_keys || [])],
      foreignKeys: { ...(definition.foreign_keys || {}) }
    };
  });

  return next;
}

function normalizeColumns(tablesConfig, tables) {
  const next = {};

  Object.entries(tablesConfig || {}).forEach(([table, columns]) => {
    next[table] = {};

    Object.entries(columns || {}).forEach(([column, role]) => {
      const fk = tables?.[table]?.foreignKeys?.[column] || {};
      next[table][column] = {
        role,
        references_table: fk.references_table || "",
        references_column: fk.references_column || ""
      };
    });
  });

  return next;
}

function removeNestedKey(map, key) {
  const next = { ...map };
  delete next[key];
  return next;
}

export function reducer(state, action) {
  switch (action.type) {
    case "SET_STEP": {
      return {
        ...state,
        currentStep: action.payload
      };
    }

    case "SET_CONNECTION_FIELD": {
      const { field, value } = action.payload;
      return {
        ...state,
        connection: {
          ...state.connection,
          [field]: value
        }
      };
    }

    case "SET_CONNECTION_STATUS": {
      const payload = typeof action.payload === "string"
        ? { status: action.payload }
        : action.payload;

      return {
        ...state,
        connection: {
          ...state.connection,
          status: payload.status,
          error: payload.error || ""
        }
      };
    }

    case "SET_SESSION": {
      const { sessionId, connectedAs } = action.payload;
      return {
        ...state,
        sessionId,
        connection: {
          ...state.connection,
          connectedAs
        }
      };
    }

    case "SET_OUTPUT_FIELD": {
      const { field, value } = action.payload;
      return {
        ...state,
        output: {
          ...state.output,
          [field]: value
        }
      };
    }

    case "SET_OPERATING_MODE": {
      return {
        ...state,
        operatingMode: action.payload
      };
    }

    case "SET_TABLES": {
      return {
        ...state,
        tables: normalizeTables(action.payload)
      };
    }

    case "ADD_TABLE": {
      const table = action.payload.trim().toUpperCase();
      if (!table || state.tables[table]) {
        return state;
      }

      return {
        ...state,
        tables: {
          ...state.tables,
          [table]: {
            primaryKeys: [],
            foreignKeys: {}
          }
        },
        columns: {
          ...state.columns,
          [table]: state.columns[table] || {}
        }
      };
    }

    case "REMOVE_TABLE": {
      const table = action.payload;
      return {
        ...state,
        tables: removeNestedKey(state.tables, table),
        columns: removeNestedKey(state.columns, table),
        fakerMethods: removeNestedKey(state.fakerMethods, table)
      };
    }

    case "SET_TABLE_PKS": {
      const { table, primaryKeys } = action.payload;
      const existing = state.tables[table] || { primaryKeys: [], foreignKeys: {} };

      return {
        ...state,
        tables: {
          ...state.tables,
          [table]: {
            ...existing,
            primaryKeys: [...new Set(primaryKeys.map((x) => x.trim()).filter(Boolean))]
          }
        }
      };
    }

    case "SET_TABLE_FK": {
      const { table, column, references_table, references_column } = action.payload;
      const existing = state.tables[table] || { primaryKeys: [], foreignKeys: {} };

      return {
        ...state,
        tables: {
          ...state.tables,
          [table]: {
            ...existing,
            foreignKeys: {
              ...existing.foreignKeys,
              [column]: {
                references_table: references_table || "",
                references_column: references_column || ""
              }
            }
          }
        }
      };
    }

    case "REMOVE_TABLE_FK": {
      const { table, column } = action.payload;
      const existing = state.tables[table] || { primaryKeys: [], foreignKeys: {} };
      const nextForeignKeys = { ...existing.foreignKeys };
      delete nextForeignKeys[column];

      return {
        ...state,
        tables: {
          ...state.tables,
          [table]: {
            ...existing,
            foreignKeys: nextForeignKeys
          }
        }
      };
    }

    case "SET_COLUMNS": {
      return {
        ...state,
        columns: normalizeColumns(action.payload, state.tables)
      };
    }

    case "ADD_COLUMN": {
      const { table, column } = action.payload;
      const normalizedColumn = column.trim().toUpperCase();
      if (!normalizedColumn) {
        return state;
      }

      const tableColumns = state.columns[table] || {};
      if (tableColumns[normalizedColumn]) {
        return state;
      }

      return {
        ...state,
        columns: {
          ...state.columns,
          [table]: {
            ...tableColumns,
            [normalizedColumn]: {
              role: "Correlative",
              references_table: "",
              references_column: ""
            }
          }
        }
      };
    }

    case "REMOVE_COLUMN": {
      const { table, column } = action.payload;
      const nextTableColumns = { ...(state.columns[table] || {}) };
      delete nextTableColumns[column];

      const tableDefinition = state.tables[table] || { primaryKeys: [], foreignKeys: {} };
      const nextPrimaryKeys = tableDefinition.primaryKeys.filter((value) => value !== column);
      const nextForeignKeys = { ...tableDefinition.foreignKeys };
      delete nextForeignKeys[column];

      const nextFakerMethods = { ...(state.fakerMethods[table] || {}) };
      delete nextFakerMethods[column];

      return {
        ...state,
        columns: {
          ...state.columns,
          [table]: nextTableColumns
        },
        tables: {
          ...state.tables,
          [table]: {
            ...tableDefinition,
            primaryKeys: nextPrimaryKeys,
            foreignKeys: nextForeignKeys
          }
        },
        fakerMethods: {
          ...state.fakerMethods,
          [table]: nextFakerMethods
        }
      };
    }

    case "SET_COLUMN_ROLE": {
      const { table, column, role } = action.payload;
      const columnDef = state.columns[table]?.[column] || {
        role: "Correlative",
        references_table: "",
        references_column: ""
      };

      const tableDefinition = state.tables[table] || { primaryKeys: [], foreignKeys: {} };
      const nextPrimaryKeys = new Set(tableDefinition.primaryKeys);
      const nextForeignKeys = { ...tableDefinition.foreignKeys };

      if (role === "PK") {
        nextPrimaryKeys.add(column);
        delete nextForeignKeys[column];
      } else if (role === "FK") {
        nextPrimaryKeys.delete(column);
        nextForeignKeys[column] = nextForeignKeys[column] || {
          references_table: columnDef.references_table || "",
          references_column: columnDef.references_column || ""
        };
      } else {
        nextPrimaryKeys.delete(column);
        delete nextForeignKeys[column];
      }

      const nextFakerMethods = { ...state.fakerMethods };
      if (role === "Faker") {
        nextFakerMethods[table] = {
          ...(nextFakerMethods[table] || {}),
          [column]: nextFakerMethods[table]?.[column] || ""
        };
      } else if (nextFakerMethods[table]?.[column] !== undefined) {
        const nextTableMethods = { ...nextFakerMethods[table] };
        delete nextTableMethods[column];
        nextFakerMethods[table] = nextTableMethods;
      }

      return {
        ...state,
        columns: {
          ...state.columns,
          [table]: {
            ...(state.columns[table] || {}),
            [column]: {
              ...columnDef,
              role,
              references_table: role === "FK"
                ? (nextForeignKeys[column]?.references_table || "")
                : "",
              references_column: role === "FK"
                ? (nextForeignKeys[column]?.references_column || "")
                : ""
            }
          }
        },
        tables: {
          ...state.tables,
          [table]: {
            ...tableDefinition,
            primaryKeys: Array.from(nextPrimaryKeys),
            foreignKeys: nextForeignKeys
          }
        },
        fakerMethods: nextFakerMethods
      };
    }

    case "SET_COLUMN_FK_REF": {
      const { table, column, references_table, references_column } = action.payload;
      const tableDefinition = state.tables[table] || { primaryKeys: [], foreignKeys: {} };
      const currentColumn = state.columns[table]?.[column] || {
        role: "FK",
        references_table: "",
        references_column: ""
      };

      return {
        ...state,
        columns: {
          ...state.columns,
          [table]: {
            ...(state.columns[table] || {}),
            [column]: {
              ...currentColumn,
              role: "FK",
              references_table,
              references_column
            }
          }
        },
        tables: {
          ...state.tables,
          [table]: {
            ...tableDefinition,
            foreignKeys: {
              ...tableDefinition.foreignKeys,
              [column]: {
                references_table,
                references_column
              }
            }
          }
        }
      };
    }

    case "SET_FAKER_METHODS": {
      return {
        ...state,
        fakerMethods: action.payload
      };
    }

    case "SET_FAKER_METHOD": {
      const { table, column, method } = action.payload;
      return {
        ...state,
        fakerMethods: {
          ...state.fakerMethods,
          [table]: {
            ...(state.fakerMethods[table] || {}),
            [column]: method
          }
        }
      };
    }

    case "MARK_FETCHED": {
      return {
        ...state,
        [action.key]: true
      };
    }

    case "SET_TOAST": {
      return {
        ...state,
        toast: action.payload
      };
    }

    case "RESET": {
      return initialState;
    }

    default:
      return state;
  }
}
