export default function StepsFooter({ currentStep, canNext, onBack, onNext }) {
  return (
    <footer className="steps-footer">
      <button
        type="button"
        className="subtle"
        disabled={currentStep === 0}
        onClick={onBack}
      >
        Back
      </button>
      <button
        type="button"
        disabled={currentStep === 6 || !canNext}
        onClick={onNext}
      >
        {currentStep === 0 ? "Continue" : "Next"}
      </button>
    </footer>
  );
}
