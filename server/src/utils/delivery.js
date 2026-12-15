// Delivery date estimates in India time. Working days skip Sundays.
const IST_OFFSET_MIN = 330;

function istNow(now = new Date()) {
  // A Date whose UTC fields read as the current India time
  return new Date(now.getTime() + IST_OFFSET_MIN * 60000);
}

function addWorkingDays(d, days) {
  const out = new Date(d);
  let left = days;
  while (left > 0) {
    out.setUTCDate(out.getUTCDate() + 1);
    if (out.getUTCDay() !== 0) left -= 1;
  }
  return out;
}

// Returns { from, to } as ISO date strings (YYYY-MM-DD, India dates)
function estimate(settings, option = 'standard', now = new Date()) {
  const t = istNow(now);
  let start = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()));
  let dispatch = settings.dispatchDays ?? 1;
  if (t.getUTCHours() >= (settings.cutoffHour ?? 14)) dispatch += 1;
  if (start.getUTCDay() === 0 && dispatch === 0) dispatch = 1;
  const shipped = addWorkingDays(start, dispatch);
  const [min, max] =
    option === 'express'
      ? [settings.expressMinDays ?? 1, settings.expressMaxDays ?? 2]
      : [settings.standardMinDays ?? 3, settings.standardMaxDays ?? 7];
  const iso = (d) => d.toISOString().slice(0, 10);
  // Express leaves the same day it is ordered when placed before the cut-off
  const base = option === 'express' ? addWorkingDays(start, t.getUTCHours() >= (settings.cutoffHour ?? 14) ? 1 : 0) : shipped;
  start = base;
  return { from: iso(addWorkingDays(start, Math.max(0, min))), to: iso(addWorkingDays(start, Math.max(min, max))) };
}

module.exports = { estimate, addWorkingDays };
