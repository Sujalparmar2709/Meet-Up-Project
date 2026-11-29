import express from "express";
import { protect } from "../middleware/auth.js"
import { creatingMeeting, getMeeting, getMeetingStats, getSessionDetails, getUserSessions } from "../controllers/meetingController.js";

const meetingRouter = express.Router();

meetingRouter.post("/", protect, creatingMeeting);
meetingRouter.post("/stats", protect, getMeetingStats);
meetingRouter.post("/sessions", protect, getUserSessions);
meetingRouter.post("/sessions/:id", protect, getSessionDetails);
meetingRouter.post("/:meetingId", protect, getMeeting);

export default meetingRouter;