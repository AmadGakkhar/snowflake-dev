import { useState } from "react";

export default function TagInput({ tags, onChange, placeholder = "Add value" }) {
  const [draft, setDraft] = useState("");

  const addTag = () => {
    const cleaned = draft.trim().toUpperCase();
    if (!cleaned || tags.includes(cleaned)) {
      setDraft("");
      return;
    }

    onChange([...tags, cleaned]);
    setDraft("");
  };

  const removeTag = (tag) => {
    onChange(tags.filter((value) => value !== tag));
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTag();
    }
  };

  return (
    <div className="tag-input">
      <div className="tag-list">
        {tags.map((tag) => (
          <span key={tag} className="tag-pill">
            {tag}
            <button type="button" onClick={() => removeTag(tag)}>
              ×
            </button>
          </span>
        ))}
      </div>
      <input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
      />
      <button type="button" className="subtle" onClick={addTag}>
        Add
      </button>
    </div>
  );
}
