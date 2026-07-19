import axios from 'axios';
import axiosClient from "./axiosClient";

const AI_SERVICE_URL = "http://localhost:8082/api/v1/ai";

export const getAiTripRecommendationApi = (data) => {
  return axios.post(`${AI_SERVICE_URL}/recommend`, data);
};

export const postAiChatApi = (data) => {
  return axios.post(`${AI_SERVICE_URL}/chat`, data);
};

export const analyzeDamageApi = (data) => {
  return axios.post(`${AI_SERVICE_URL}/analyze-damage`, data);
};
