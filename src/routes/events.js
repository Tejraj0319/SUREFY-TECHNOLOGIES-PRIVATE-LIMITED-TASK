const express = require('express');
const router = express.Router();
const {validationForEventSchema,idParam} = require("../modules/eventValidators");
const controller = require("../modules/eventsController")

// Creating Event
router.post("/", validationForEventSchema, async (req, res, next) => {
  try {
    const { title, event_datetime, location, capacity } = req.body;
    const event = await controller.createEvent({
      title,
      event_datetime,
      location,
      capacity,
    });
    res
      .status(201)
      .json({
        message: "Your Event Created Successfully!!!!",
        eventId: event.id,
      });
  } catch (err) {
    console.log(err);
    next(err);
  }
});

// Get Event Details With Registered Users
router.get("/:eventId", idParam, async (req, res, next) => {
  try {
    const event = await controller.getEventDetails(req.params.eventId);
    if (!event) {
      return res.status(404).json({ error: "Event With This ID Not Found!!!" });
    }
    res.status(200).json(event);
  } catch (err) {
    console.log(err);
    next(err);
  }
});

// Register User For Event
router.post("/:eventId/register", idParam, async (req, res, next) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }
    await controller.registerForEvent(req.params.eventId, userId);
    res
      .status(201)
      .json({ message: "Congratulations Yor Have Registered Successfully" });
  } catch (err) {
    next(err);
  }
});

// Cancel Registration
router.post("/:eventId/cancel", idParam, async (req, res, next) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }
    await controller.cancelRegistration(req.params.eventId, userId);
    res.json({ message: "Your Registration Cancelled" });
  } catch (err) {
    next(err);
  }
});

// List Upcoming Events
router.get("/upcoming/list", async (req, res, next) => {
  try {
    const events = await controller.listUpcomingEvents();
    res.status(200).json(events);
  } catch (err) {
    next(err);
  }
});

// Event Stats
router.get("/:eventId/stats", idParam, async (req, res, next) => {
  try {
    const stats = await controller.getEventStats(req.params.eventId);
    if (!stats) {
      return res.status(404).json({ error: "Event Not Found" });
    }
    res.status(201).json(stats);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
