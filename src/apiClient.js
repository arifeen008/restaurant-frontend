// restaurant-frontend/src/apiClient.js
import axios from "axios";

const apiClient = axios.create({
  baseURL: "http://localhost:8000/api", // ต้องตรงกับ URL ของ Laravel API ของคุณ
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
  // withCredentials: true, // ถ้าใช้ Laravel Sanctum (สำหรับการยืนยันตัวตน)
});

export default apiClient;
