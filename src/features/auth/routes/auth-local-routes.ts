import { Router } from "express";
import { loginController, logoutController, googleStatusController } from "../controllers/auth-local-controller.js";

const router: Router = Router();

router.post("/login", loginController);
router.post("/logout", logoutController);
router.get("/google-status", googleStatusController);

export default router;
