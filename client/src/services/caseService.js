import api from "./api.js";

const createCase = async (data) => {
  const response = await api.post("/cases", data);
  return response.data;
};

const getCaseJudges = async () => {
  const response = await api.get("/cases/judges");
  return response.data;
};

const getCourtCases = async () => {
  const response = await api.get("/cases");
  return response.data;
};

export { createCase, getCaseJudges, getCourtCases };
