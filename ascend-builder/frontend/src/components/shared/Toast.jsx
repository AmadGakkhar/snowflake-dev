export default function Toast({ toast, onClose }) {
  if (!toast) {
    return null;
  }

  return (
    <div className={`toast toast-${toast.tone || "neutral"}`}>
      <div>{toast.message}</div>
      <button type="button" onClick={onClose}>
        Dismiss
      </button>
    </div>
  );
}
