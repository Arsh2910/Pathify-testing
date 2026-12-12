import express from "express";
import { randomBytes } from "node:crypto";
import rateLimit from "express-rate-limit";
import Roadmap from "../models/Roadmap.model";
import Phase from "../models/Phase.model";
import Milestone from "../models/Milestone.model";
import { recommendRevision } from "../services/ai.service";
import * as roadmapController from "../controllers/roadmap.controller";
import { protect } from "../middlewares/auth.middleware";
import { validateRequest } from "../middlewares/validate.middleware";
import { createRoadmapSchema } from "../validators/roadmap.validator";
import { roadmapLimiter } from "../middlewares/rateLimiter.middleware";

const router = express.Router();

// Only explicitly published outlines are accessible without an account.
router.get("/shared/:token", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const token = req.params.token;
  const map = /^[a-f0-9]{64}$/.test(token)
    ? await Roadmap.findOne({ shareToken: token }).select("goal") : null;
  if (!map) return res.status(404).json({ message: "Link unavailable" });
  const phases = await Phase.find({ roadmap: map._id }).sort("order").select("title");
  const tasks = await Milestone.find({ phase: { $in: phases.map(p => p._id) } })
    .select("phase title").sort("order");
  return res.json({ data: { goal: map.goal, phases: phases.map(p => ({
    title: p.title, titles: tasks.filter(t => t.phase.equals(p._id)).map(t => t.title),
  })) } });
});

router.use(protect);

router.get("/:id/share", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const map = await Roadmap.findOne({ _id: req.params.id, user: req.user!._id }).select("+shareToken");
  if (!map) return res.sendStatus(404);
  return res.json({ token: map.shareToken ?? null });
});

router.patch("/:id/share", async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (typeof req.body?.enabled !== "boolean") return res.sendStatus(400);
  const token = req.body.enabled ? randomBytes(32).toString("hex") : null;
  const map = await Roadmap.findOneAndUpdate(
    { _id: req.params.id, user: req.user!._id },
    token ? { $set: { shareToken: token } } : { $unset: { shareToken: 1 } },
    { timestamps: false },
  );
  if (!map) return res.sendStatus(404);
  return res.json({ token });
});

router.post("/:id/revision", rateLimit({ windowMs: 3600000, max: 20 }), async (req, res) => {
  const map = await Roadmap.findOne({ _id: req.params.id, user: req.user!._id });
  if (!map) return res.sendStatus(404);
  const phases = await Phase.find({ roadmap: map._id }).distinct("_id");
  const topics = await Milestone.find({ phase: { $in: phases }, isCompleted: true })
    .sort("-completedAt").limit(10).select("title");
  if (!topics.length) return res.status(400).json({ message: "Complete a milestone first" });
  try {
    return res.json({ exercises: await recommendRevision(topics.map(t => t.title.slice(0, 200))) });
  } catch {
    return res.status(503).json({ message: "Revision unavailable" });
  }
});

router
  .route("/")
  .get(roadmapController.getRoadmaps)
  .post(
    roadmapLimiter,
    validateRequest(createRoadmapSchema),
    roadmapController.createRoadmap,
  );

router.get("/activity-stats", roadmapController.getActivityStats);

router.route("/:id").get(roadmapController.getRoadmapDetails);
router.patch(
  "/:id/phases/:phaseId/regenerate",
  roadmapLimiter,
  roadmapController.regeneratePhase,
);
router.get("/:id/next", roadmapController.getNextTask);
router.patch("/:id/abandon", roadmapController.abandonRoadmap);
router.delete("/:id", roadmapController.deleteRoadmap);
export default router;
