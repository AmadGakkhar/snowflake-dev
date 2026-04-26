export default function JsonPreview({ value }) {
  return (
    <pre className="json-preview">{JSON.stringify(value, null, 2)}</pre>
  );
}
