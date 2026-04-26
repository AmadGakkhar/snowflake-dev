export default function FormInput({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
  required = false,
  disabled = false
}) {
  return (
    <label className="form-input">
      <span className="form-input-label">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
      />
    </label>
  );
}
