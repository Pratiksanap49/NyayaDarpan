export const getApiErrorMessage = (error, fallback) => {
  if (!error?.response) {
    return "Cannot reach the server. Please try again.";
  }

  return error.response.data?.message || fallback;
};
