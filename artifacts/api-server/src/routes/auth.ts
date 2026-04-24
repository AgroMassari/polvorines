import { Router } from "express";
import type { AuthedRequest } from "../middlewares/requireAuth";

const router = Router();

router.get("/auth/me", (req: AuthedRequest, res) => {
  res.json({
    id: req.userId,
    email: req.userEmail,
    name: req.userName,
    role: req.userRole,
  });
});

export default router;
