import Roadmap from "../models/Roadmap.model";
import Phase from "../models/Phase.model";
import Milestone from "../models/Milestone.model";
import templateService from "./template.service";
import aiService from "./ai.service";
import type { UserPreferences } from "./ai.service";
import AppError from "../utils/appError";
import mongoose from "mongoose";

const estimateTimeframeDays = (timeframe: string): number => {
  const normalized = timeframe.toLowerCase();
  const match = normalized.match(/(\d+(?:\.\d+)?)\s*(day|week|month|year)/);
  if (!match) return 30;
  const amount = Number(match[1]);
  const unit = match[2];
  const multiplier = unit === "day" ? 1 : unit === "week" ? 7 : unit === "year" ? 365 : 30;
  return Math.max(1, Math.round(amount * multiplier));
};

// Populates an already-created roadmap with phases + AI-generated milestones.
// Generation context is shared across phases to avoid repetition and manage the
// learner's overall available study time instead of treating each phase alone.
export async function populateRoadmap(
  roadmapId: string,
  goal: string,
  timeframe: string,
  userPreferences: UserPreferences,
) {
  const roadmap = await Roadmap.findById(roadmapId);
  if (!roadmap) throw new Error(`Roadmap ${roadmapId} not found during population`);

  try {
    const phaseTemplates = templateService.getPhaseTemplates(goal);
    let globalMilestoneOrder = 1;
    const completedMilestoneTitles: string[] = [];
    const totalAvailableHours =
      estimateTimeframeDays(timeframe) * userPreferences.hoursPerDay * (5 / 7);

    for (const pTemplate of phaseTemplates) {
      const milestonesData = await aiService.generateMilestonesForPhase(
        pTemplate.title,
        goal,
        userPreferences,
        timeframe,
        {
          phaseOrder: pTemplate.order,
          totalPhases: phaseTemplates.length,
          totalAvailableHours,
          phaseAvailableHours: totalAvailableHours / phaseTemplates.length,
          previouslyCoveredTopics: completedMilestoneTitles,
          upcomingPhaseTopics: phaseTemplates
            .filter((phase) => phase.order > pTemplate.order)
            .map((phase) => phase.title),
        },
      );

      if (!Array.isArray(milestonesData) || milestonesData.length === 0) {
        throw new Error(`AI returned no milestones for phase: ${pTemplate.title}`);
      }

      const phase = await Phase.create({
        roadmap: roadmap._id,
        title: pTemplate.title,
        order: pTemplate.order,
      });

      const milestonesToInsert = milestonesData.map((milestone) => ({
        ...milestone,
        phase: phase._id,
        order: globalMilestoneOrder++,
      }));

      await Milestone.insertMany(milestonesToInsert);
      completedMilestoneTitles.push(...milestonesData.map((milestone) => milestone.title));
    }

    roadmap.status = "active";
    await roadmap.save();
    return roadmap;
  } catch (error) {
    console.error("Error during roadmap generation:", error);
    const phases = await Phase.find({ roadmap: roadmap._id }).select("_id");
    const phaseIds = phases.map((phase) => phase._id);
    await Milestone.deleteMany({ phase: { $in: phaseIds } });
    await Phase.deleteMany({ roadmap: roadmap._id });
    roadmap.status = "abandoned";
    await roadmap.save();
    throw error;
  }
}

// Generate and validate replacement data before touching the currently visible
// milestones. Insert first, then remove the previous set; if insertion/deletion
// fails, clean up the staged records and leave the old set intact.
export async function regeneratePhaseService(
  phaseId: mongoose.Types.ObjectId,
  roadmapId: mongoose.Types.ObjectId,
  userId: mongoose.Types.ObjectId,
) {
  const roadmap = await Roadmap.findOne({ _id: roadmapId, user: userId });
  if (!roadmap) throw new AppError("Roadmap not found", 404);

  const phase = await Phase.findOne({ _id: phaseId, roadmap: roadmapId });
  if (!phase) throw new AppError("Phase not found", 404);

  const previousMilestones = await Milestone.find({ phase: phase._id }).lean();
  const userPreferences = {
    skillLevel: roadmap.skillLevel,
    hoursPerDay: roadmap.hoursPerDay,
  };

  const roadmapPhases = await Phase.find({ roadmap: roadmap._id })
    .sort("order")
    .select("_id order");
  const previousPhaseIds = roadmapPhases
    .filter((item) => item.order < phase.order)
    .map((item) => item._id);
  const previousPhaseMilestones = previousPhaseIds.length
    ? await Milestone.find({ phase: { $in: previousPhaseIds } }).select("title").lean()
    : [];
  const upcomingPhaseIds = roadmapPhases
    .filter((item) => item.order > phase.order)
    .map((item) => item._id);
  const upcomingPhaseMilestones = upcomingPhaseIds.length
    ? await Milestone.find({ phase: { $in: upcomingPhaseIds } }).select("title").lean()
    : [];
  const phaseTemplates = templateService.getPhaseTemplates(roadmap.goal);
  const totalAvailableHours =
    estimateTimeframeDays(roadmap.targetTimeframe) * roadmap.hoursPerDay * (5 / 7);

  const milestonesData = await aiService.generateMilestonesForPhase(
    phase.title,
    roadmap.goal,
    userPreferences,
    roadmap.targetTimeframe,
    {
      phaseOrder: phase.order,
      totalPhases: phaseTemplates.length,
      totalAvailableHours,
      phaseAvailableHours: totalAvailableHours / phaseTemplates.length,
      previouslyCoveredTopics: previousPhaseMilestones.map((milestone) => milestone.title),
      upcomingPhaseTopics: upcomingPhaseMilestones.map((milestone) => milestone.title),
    },
  );

  if (!Array.isArray(milestonesData) || milestonesData.length === 0) {
    throw new AppError("AI did not return any replacement milestones. Existing milestones were kept.", 502);
  }

  const existingMax = await Milestone.findOne({}).sort("-order").select("order").lean();
  let order = (existingMax?.order || 0) + 1;
  const replacements = milestonesData.map((milestone) => ({
    ...milestone,
    phase: phase._id,
    order: order++,
    isCompleted: false,
  }));

  const oldIds = previousMilestones.map((milestone) => milestone._id);
  const session = await mongoose.startSession();

  try {
    // Both writes commit together. If either fails, MongoDB rolls back the
    // replacement insert and the old milestones remain visible.
    await session.withTransaction(async () => {
      await Milestone.insertMany(replacements, { session });
      if (oldIds.length) {
        await Milestone.deleteMany(
          { _id: { $in: oldIds }, phase: phase._id },
          { session },
        );
      }
    });
  } finally {
    await session.endSession();
  }

  return Milestone.find({ phase: phase._id }).sort("order");
}
