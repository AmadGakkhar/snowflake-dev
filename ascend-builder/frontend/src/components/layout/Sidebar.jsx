const STEP_TITLES = [
  "1. Connection",
  "2. Output Target",
  "3. Operating Mode",
  "4. Schema Config",
  "5. Column Roles",
  "6. Faker Config",
  "7. Review & Export"
];

export default function Sidebar({ currentStep, onSelect }) {
  return (
    <aside className="sidebar">
      <h2>Builder Steps</h2>
      <nav>
        {STEP_TITLES.map((title, index) => (
          <button
            key={title}
            type="button"
            className={currentStep === index ? "step-link active" : "step-link"}
            onClick={() => onSelect(index)}
          >
            {title}
          </button>
        ))}
      </nav>
    </aside>
  );
}
