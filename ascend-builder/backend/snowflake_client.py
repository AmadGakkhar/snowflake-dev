from __future__ import annotations

from typing import Dict, List, Tuple

import snowflake.connector

TEXT_TYPES = {"TEXT", "VARCHAR", "STRING", "CHAR", "CHARACTER"}


def _quote_ident(identifier: str) -> str:
    safe = identifier.replace('"', '""')
    return f'"{safe}"'


def _qualified_table(database: str, schema: str, table: str) -> str:
    return f"{_quote_ident(database)}.{_quote_ident(schema)}.{_quote_ident(table)}"


def connect_and_validate(payload: Dict[str, str]):
    conn = snowflake.connector.connect(
        account=payload.get("account", ""),
        user=payload.get("user", ""),
        password=payload.get("password", ""),
        warehouse=payload.get("warehouse", ""),
        database=payload.get("database", ""),
        schema=payload.get("schema", ""),
        role=payload.get("role", ""),
    )

    with conn.cursor() as cur:
        cur.execute("SELECT CURRENT_USER(), CURRENT_WAREHOUSE(), CURRENT_DATABASE()")
        current_user, current_warehouse, current_database = cur.fetchone()

    return conn, {
        "connected_as": current_user,
        "warehouse": current_warehouse,
        "database": current_database,
    }


def list_tables(conn, database: str, schema: str) -> List[str]:
    qualified_schema = f"{_quote_ident(database)}.{_quote_ident(schema)}"

    with conn.cursor() as cur:
        cur.execute(f"SHOW TABLES IN SCHEMA {qualified_schema}")
        rows = cur.fetchall()

    return sorted({row[1] for row in rows})


def get_schema_metadata(conn, database: str, schema: str, tables: List[str]):
    schema_config = {}

    with conn.cursor() as cur:
        for table in tables:
            qualified = _qualified_table(database, schema, table)

            cur.execute(f"SHOW PRIMARY KEYS IN TABLE {qualified}")
            pk_rows = cur.fetchall()
            primary_keys = [row[4] for row in pk_rows]

            cur.execute(f"SHOW IMPORTED KEYS IN TABLE {qualified}")
            fk_rows = cur.fetchall()

            foreign_keys = {}
            for row in fk_rows:
                parent_table = row[3]
                parent_column = row[4]
                child_table = row[7]
                child_column = row[8]

                if child_table.upper() != table.upper():
                    continue

                foreign_keys[child_column] = {
                    "references_table": parent_table,
                    "references_column": parent_column,
                }

            schema_config[table] = {
                "primary_keys": primary_keys,
                "foreign_keys": foreign_keys,
            }

    return schema_config


def get_column_metadata(
    conn,
    database: str,
    schema: str,
    tables: List[str],
    schema_config: Dict[str, Dict],
):
    tables_config = {}
    info_schema = f"{_quote_ident(database)}.INFORMATION_SCHEMA.COLUMNS"

    query = (
        "SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, ORDINAL_POSITION "
        f"FROM {info_schema} "
        "WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s "
        "ORDER BY ORDINAL_POSITION"
    )

    with conn.cursor() as cur:
        for table in tables:
            cur.execute(query, (schema, table))
            rows = cur.fetchall()

            table_schema = schema_config.get(table, {})
            primary_keys = set(table_schema.get("primary_keys", []))
            foreign_keys = set(table_schema.get("foreign_keys", {}).keys())

            tables_config[table] = {}
            for column_name, data_type, _is_nullable, _position in rows:
                normalized_type = str(data_type).upper()
                if column_name in primary_keys:
                    role = "PK"
                elif column_name in foreign_keys:
                    role = "FK"
                elif normalized_type in TEXT_TYPES:
                    role = "Faker"
                else:
                    role = "Correlative"

                tables_config[table][column_name] = role

    return tables_config


def disconnect(conn) -> None:
    conn.close()
