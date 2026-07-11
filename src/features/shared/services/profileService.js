import axiosClient from "../../../services/axiosClient";

export const getMyProfile = () => axiosClient.get("/profile/me");
export const updateMyProfile = (payload) =>
  axiosClient.put("/profile/me", payload);
export const changeMyPassword = (payload) =>
  axiosClient.post("/profile/change-password", payload);
