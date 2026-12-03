// Zoom, read-only, for the coach dashboard: after each 1:1, finds the Zoom meeting at that time and brings back
// the AI Companion summary, the transcript and the cloud recording link.
// Setup: marketplace.zoom.us → Develop → Build App → Server-to-Server OAuth. Add these scopes:
//   cloud_recording:read:list_user_recordings:admin, cloud_recording:read:list_recording_files:admin,
//   meeting:read:summary:admin (or meeting_summary:read:admin), meeting:read:list_summaries:admin
// Activate it, then add its three values in Netlify → Environment variables (never paste them anywhere else):
//   ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET
// Optional: ZOOM_USER_EMAIL, the Zoom login whose recordings to read (defaults to the app's owner).
const { requireAdmin, json } = require('../lib/admin');
const { findZoom } = require('../lib/zoom');

exports.handler = async (event) => {
  const w = await requireAdmin(event); if (w.error) return w.error;
  if (!(process.env.ZOOM_ACCOUNT_ID && process.env.ZOOM_CLIENT_ID && process.env.ZOOM_CLIENT_SECRET)) return json({ setup: true, found: {} });
  let want = [];
  try { want = (JSON.parse(event.body || '{}').sessions || []).filter(s => s && s.key && s.start && Date.parse(s.start) < Date.now()).slice(0, 60); } catch (e) {}
  if (!want.length) return json({ found: {} });
  return json(await findZoom(want));
};
