import axios from "axios";

export const backendUrl = "http://localhost:3000";

const backend = axios.create({
    baseURL: backendUrl,
    withCredentials: true,
});

export default backend;
