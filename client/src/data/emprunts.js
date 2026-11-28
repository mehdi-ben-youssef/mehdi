import { request } from "./api.js";

export function getEmprunts() {
  return request("/loans");
}
