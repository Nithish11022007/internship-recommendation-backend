import { Router } from "express";
import { loginController, logoutController } from "../controllers/auth-local-controller.js";

const router: Router = Router();

router.post("/login", loginController);
router.post("/logout", logoutController);

export default router;
