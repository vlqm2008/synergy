// The landing page reads the same figures as the workspace: js/campuses.js, loaded before this module.
export const campusRecords = Object.entries(network).map(([id, d]) => ({
  id,
  title: d.title,
  year: d.year,
  start: d.start,
  load: d.load,
  history: d.history ?? null,
  days: d.days,
  ef: d.efPresets[0],
}));

export const yearlyElectricity = annualElectricity;
