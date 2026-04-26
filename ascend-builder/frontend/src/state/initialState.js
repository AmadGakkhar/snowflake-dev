export const initialState = {
  currentStep: 0,
  sessionId: "",
  connection: {
    account: "",
    url: "",
    user: "",
    password: "",
    warehouse: "",
    database: "",
    schema: "",
    role: "",
    status: "idle",
    error: "",
    connectedAs: ""
  },
  output: {
    db: "",
    schema: "",
    warehouse: "",
    role: ""
  },
  operatingMode: "balanced",
  tables: {},
  columns: {},
  fakerMethods: {},
  hasFetchedTables: false,
  hasFetchedColumns: false,
  hasFetchedFakers: false,
  toast: null
};
