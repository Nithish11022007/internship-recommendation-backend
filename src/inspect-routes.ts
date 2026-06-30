import { auth } from "./providers/auth.js";

// Inspect the endpoints registered by better-auth
console.log("Registered Endpoints:");
// The endpoints are stored in auth.routes or similar. Let's dump the structure of auth.
const endpoints = Object.keys(auth.api || {});
console.log("auth.api endpoints:", endpoints);

// Let's also look if there are other internal structures containing routes
const routeKeys = Object.keys(auth).filter(k => k.includes("route") || k.includes("path") || k.includes("url") || k.includes("api"));
console.log("auth keys relating to routes:", routeKeys);

if ((auth as unknown as Record<string, unknown>).routes) {
  console.log("auth.routes:", Object.keys((auth as unknown as Record<string, unknown>).routes as object));
}
if ((auth as unknown as Record<string, unknown>).endpoints) {
  console.log("auth.endpoints:", Object.keys((auth as unknown as Record<string, unknown>).endpoints as object));
}
