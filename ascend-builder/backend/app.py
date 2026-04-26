from __future__ import annotations

from uuid import uuid4

from flask import Flask, jsonify, request
from flask_cors import CORS
from snowflake.connector.errors import DatabaseError

from snowflake_client import (
    connect_and_validate,
    disconnect,
    get_column_metadata,
    get_schema_metadata,
    list_tables,
)

app = Flask(__name__)
CORS(app)

sessions = {}


ERROR_SESSION_NOT_FOUND = "Session not found. Please reconnect."


def _db_error_message(exc: Exception) -> str:
    message = getattr(exc, "msg", None)
    if isinstance(message, str) and message.strip():
        return message
    return str(exc)


def _success(data):
    payload = {"success": True}
    payload.update(data)
    return jsonify(payload), 200


def _failure(message: str):
    return jsonify({"success": False, "error": message}), 200


def _get_session(session_id: str):
    if not session_id or session_id not in sessions:
        raise KeyError(ERROR_SESSION_NOT_FOUND)
    return sessions[session_id]


@app.post("/api/connect")
def api_connect():
    payload = request.get_json(silent=True) or {}

    try:
        conn, details = connect_and_validate(payload)
        session_id = str(uuid4())
        sessions[session_id] = conn
        return _success({"session_id": session_id, **details})
    except DatabaseError as exc:
        return _failure(_db_error_message(exc))
    except Exception as exc:
        return _failure(_db_error_message(exc))


@app.post("/api/tables")
def api_tables():
    payload = request.get_json(silent=True) or {}

    try:
        conn = _get_session(payload.get("session_id", ""))
        tables = list_tables(conn, payload.get("database", ""), payload.get("schema", ""))
        return _success({"tables": tables})
    except KeyError:
        return _failure(ERROR_SESSION_NOT_FOUND)
    except DatabaseError as exc:
        return _failure(_db_error_message(exc))
    except Exception as exc:
        return _failure(_db_error_message(exc))


@app.post("/api/schema-metadata")
def api_schema_metadata():
    payload = request.get_json(silent=True) or {}

    try:
        conn = _get_session(payload.get("session_id", ""))
        schema_config = get_schema_metadata(
            conn,
            payload.get("database", ""),
            payload.get("schema", ""),
            payload.get("tables", []),
        )
        return _success({"schema_config": schema_config})
    except KeyError:
        return _failure(ERROR_SESSION_NOT_FOUND)
    except DatabaseError as exc:
        return _failure(_db_error_message(exc))
    except Exception as exc:
        return _failure(_db_error_message(exc))


@app.post("/api/column-metadata")
def api_column_metadata():
    payload = request.get_json(silent=True) or {}

    try:
        conn = _get_session(payload.get("session_id", ""))
        tables_config = get_column_metadata(
            conn,
            payload.get("database", ""),
            payload.get("schema", ""),
            payload.get("tables", []),
            payload.get("schema_config", {}),
        )
        return _success({"tables_config": tables_config})
    except KeyError:
        return _failure(ERROR_SESSION_NOT_FOUND)
    except DatabaseError as exc:
        return _failure(_db_error_message(exc))
    except Exception as exc:
        return _failure(_db_error_message(exc))


@app.post("/api/disconnect")
def api_disconnect():
    payload = request.get_json(silent=True) or {}

    try:
        session_id = payload.get("session_id", "")
        conn = _get_session(session_id)
        disconnect(conn)
        sessions.pop(session_id, None)
        return _success({})
    except KeyError:
        return _failure(ERROR_SESSION_NOT_FOUND)
    except DatabaseError as exc:
        return _failure(_db_error_message(exc))
    except Exception as exc:
        return _failure(_db_error_message(exc))


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
