const db = require("../../config/db");

// Creating Event
async function createEvent({ title, event_datetime, location, capacity }) {
  const q = `INSERT INTO events (title, event_datetime, location, capacity)
             VALUES ($1, $2, $3, $4) RETURNING id`;
  const { rows } = await db.query(q, [
    title,
    event_datetime,
    location,
    capacity,
  ]);
  return rows[0]; //return first row
}

// Get event details with registered users
async function getEventDetails(eventId) {
  const eventQ = `SELECT id, title, event_datetime, location, capacity FROM events WHERE id = $1`;
  const eventRes = await db.query(eventQ, [eventId]);
  const event = eventRes.rows[0]; //select first roow
  if (!event) {
    return null;
  }
  const usersQ = `
    SELECT u.id, u.name, u.email, r.registered_at
    FROM registrations r
    JOIN users u ON u.id = r.user_id
    WHERE r.event_id = $1
    ORDER BY r.registered_at ASC
  `;
  const usersRes = await db.query(usersQ, [eventId]);

  return { ...event, registrations: usersRes.rows };
}

// Register for event with concurrency safety
async function registerForEvent(eventId, userId) {
  const client = await db.getClient();
  try {
    await client.query("BEGIN");

    // Lock the event row to avoid race conditions
    const evRes = await client.query(
      "SELECT id, event_datetime, capacity FROM events WHERE id = $1 FOR UPDATE",
      [eventId]
    );
    if (evRes.rowCount === 0) {
      throw { status: 404, message: "Event not found" };
    }
    const event = evRes.rows[0];

    // Disallow past event registration
    const nowRes = await client.query("SELECT now() as now");
    const now = nowRes.rows[0].now;
    if (new Date(event.event_datetime) <= new Date(now)) {
      throw { status: 400, message: "Cannot register for past events" };
    }

    // Check existing registration (quick check before attempt)
    const dupCheck = await client.query(
      "SELECT 1 FROM registrations WHERE user_id = $1 AND event_id = $2",
      [userId, eventId]
    );
    if (dupCheck.rowCount > 0) {
      throw { status: 409, message: "User already registered for event" };
    }

    // Count current registrations
    const countRes = await client.query(
      "SELECT COUNT(*)::int AS cnt FROM registrations WHERE event_id = $1",
      [eventId]
    );
    const currentCount = countRes.rows[0].cnt;

    if (currentCount >= event.capacity) {
      throw { status: 400, message: "Event is full" };
    }

    // Insert registration (unique constraint also helps)
    const ins = await client.query(
      "INSERT INTO registrations (user_id, event_id) VALUES ($1, $2) RETURNING id",
      [userId, eventId]
    );

    await client.query("COMMIT");
    return ins.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    if (err.code === "23505") {
      // unique_violation
      throw { status: 409, message: "User already registered for event" };
    }
    // normalize thrown shape
    if (err.status) throw err;
    console.error("registerForEvent error", err);
    throw { status: 500, message: "Failed to register" };
  } finally {
    client.release();
  }
}

// Cancel registration
async function cancelRegistration(eventId, userId) {
  const client = await db.getClient();
  try {
    await client.query("BEGIN");

    const deleteRegistration = await client.query(
      "DELETE FROM registrations WHERE event_id = $1 AND user_id = $2 RETURNING id",
      [eventId, userId]
    );
    if (deleteRegistration.rowCount === 0) {
      await client.query("ROLLBACK");
      throw {
        status: 404,
        message: "This User Not Registered For This Event!!!",
      };
    }

    await client.query("COMMIT");
    return;
  } 
  catch (err) {
    await client.query("ROLLBACK");
    console.error("cancelRegistration err", err);
    throw { status: 500, message: "Failed to cancel registration" };
  } 
  finally {
    client.release();
  }
}

// List upcoming events
async function listUpcomingEvents() {
  const q = `SELECT id, title, event_datetime, location, capacity FROM events WHERE event_datetime > now()`;
  const res = await db.query(q);
  const events = res.rows;
  events.sort((a, b) => {
    const dateA = new Date(a.event_datetime).getTime();
    const dateB = new Date(b.event_datetime).getTime();
    if (dateA !== dateB) return dateA - dateB;
    // Sorting Location Alphabetically
    return String(a.location).localeCompare(String(b.location));
  });
  return events;
}

// Event stats
async function getEventStats(eventId) {
  const eventRes = await db.query(
    "SELECT id, title, capacity FROM events WHERE id = $1",
    [eventId]
  );
  if (eventRes.rowCount === 0) {
    return null;
  }
  const event = eventRes.rows[0];
  const countRegistrations = await db.query(
    "SELECT COUNT(*)::int AS cnt FROM registrations WHERE event_id = $1",
    [eventId]
  );
  const totalRegistrations = countRegistrations.rows[0].cnt;
  const remaining = event.capacity - totalRegistrations;
  const percentage =
    Math.round((totalRegistrations / event.capacity) * 10000) / 100; // 2 decimals
  return {
    totalRegistrations,
    remainingCapacity: remaining >= 0 ? remaining : 0,
    percentageUsed: percentage,
  };
}

module.exports = {
  createEvent,
  getEventDetails,
  registerForEvent,
  cancelRegistration,
  listUpcomingEvents,
  getEventStats,
};
