import api from "./api.js";

const getTodaySchedule = async () => {
  const response = await api.get("/hearings/today");
  return response.data;
};

const getStats = async () => {
  const response = await api.get("/hearings/stats");
  return response.data;
};

const scheduleHearing = async (data) => {
  const response = await api.post("/hearings", data);
  return response.data;
};

export { getStats, getTodaySchedule, scheduleHearing };
