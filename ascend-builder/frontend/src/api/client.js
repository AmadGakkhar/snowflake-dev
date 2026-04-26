const JSON_HEADERS = {
  "Content-Type": "application/json"
};

async function postJson(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(body)
  });

  const data = await response.json();
  if (!data.success) {
    throw new Error(data.error || "Request failed");
  }

  return data;
}

export async function testConnection(credentials) {
  return postJson("/api/connect", credentials);
}

export async function fetchTables(sessionId, database, schema) {
  return postJson("/api/tables", {
    session_id: sessionId,
    database,
    schema
  });
}

export async function fetchSchemaMetadata(sessionId, database, schema, tables) {
  return postJson("/api/schema-metadata", {
    session_id: sessionId,
    database,
    schema,
    tables
  });
}

export async function fetchColumnMetadata(sessionId, database, schema, tables, schemaConfig) {
  return postJson("/api/column-metadata", {
    session_id: sessionId,
    database,
    schema,
    tables,
    schema_config: schemaConfig
  });
}

export async function disconnect(sessionId) {
  return postJson("/api/disconnect", {
    session_id: sessionId
  });
}

const FAKER_PATTERN_MAP = [
  { pattern: /FIRST_NAME/i, method: "first_name" },
  { pattern: /LAST_NAME/i, method: "last_name" },
  { pattern: /EMAIL/i, method: "email" },
  { pattern: /PHONE/i, method: "phone_number" },
  { pattern: /ADDRESS/i, method: "address" },
  { pattern: /CITY/i, method: "city" },
  { pattern: /STATE/i, method: "state" },
  { pattern: /ZIP|POSTAL/i, method: "zipcode" },
  { pattern: /SSN/i, method: "ssn" },
  { pattern: /DOB|BIRTH/i, method: "date_of_birth" },
  { pattern: /NAME/i, method: "name" }
];

export async function fetchFakerDefaults(columnsByTable) {
  const defaults = {};

  Object.entries(columnsByTable).forEach(([table, columns]) => {
    Object.entries(columns).forEach(([column, definition]) => {
      if (definition.role !== "Faker") {
        return;
      }

      if (!defaults[table]) {
        defaults[table] = {};
      }

      const match = FAKER_PATTERN_MAP.find((entry) => entry.pattern.test(column));
      defaults[table][column] = match ? match.method : "";
    });
  });

  return defaults;
}
