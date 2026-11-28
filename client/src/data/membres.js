import { request } from "./api.js";

export function getMembres() {
  return request("/members");
}
