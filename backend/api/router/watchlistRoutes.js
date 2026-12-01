import express from "express";
import {
  addToWatchlist,
  getWatchlist,
  removeFromWatchlist,
} from "../controller/watchlist.controller.js"; // Path fixed (../controller/...)
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protectRoute);

router.post("/add", addToWatchlist);
router.get("/", getWatchlist);
router.delete("/remove/:mediaId", removeFromWatchlist);

export default router;