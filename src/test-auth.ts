import { auth } from "./providers/auth.js";
console.log("Better Auth baseURL:", auth.options.baseURL);
console.log("Better Auth trustedOrigins:", auth.options.trustedOrigins);
