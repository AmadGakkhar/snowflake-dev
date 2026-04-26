import FormInput from "../shared/FormInput";

export default function Step2OutputTarget({ state, dispatch }) {
  const { output } = state;

  const handleChange = (field, value) => {
    dispatch({
      type: "SET_OUTPUT_FIELD",
      payload: { field, value }
    });
  };

  return (
    <section>
      <h2>Step 2: Output Target</h2>
      <p>Choose where the generated synthetic configuration should write data.</p>

      <div className="card split-2">
        <FormInput
          label="Output Database"
          value={output.db}
          onChange={(value) => handleChange("db", value)}
          placeholder="SYNTHETIC_DB"
        />
        <FormInput
          label="Output Schema"
          value={output.schema}
          onChange={(value) => handleChange("schema", value)}
          placeholder="PUBLIC"
        />
        <FormInput
          label="Output Warehouse"
          value={output.warehouse}
          onChange={(value) => handleChange("warehouse", value)}
          placeholder="COMPUTE_WH"
        />
        <FormInput
          label="Output Role"
          value={output.role}
          onChange={(value) => handleChange("role", value)}
          placeholder="SYSADMIN"
        />
      </div>
    </section>
  );
}
