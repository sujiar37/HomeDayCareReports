import { Router } from "express";
import { children } from "../config/children.js";

const router = Router();

// GET /children -> returns all children
router.get("/", (req, res) => {
  res.json(children);
});

export default router;