// A "fault" is logged against a contractor when they miss the completion
// estimate they themselves gave when work started — either they're still
// working past their own deadline right now, or they finished late.
// This is deliberately objective: it's their own committed number, not a
// judgment call by the department or supervisor.

export function estimateToMs(value, unit) {
  const hours = unit === 'days' ? Number(value) * 24 : Number(value);
  return hours * 60 * 60 * 1000;
}

export function isFaultComplaint(c, now = Date.now()) {
  if (!c.assigned_contractor || !c.work_started_at || !c.estimate_value) return false;
  const startedAt = new Date(c.work_started_at).getTime();
  const dueBy = startedAt + estimateToMs(c.estimate_value, c.estimate_unit);
  if (c.status === 'InProgress') return now > dueBy;
  if (c.status === 'Completed' && c.completed_at) {
    return new Date(c.completed_at).getTime() > dueBy;
  }
  return false;
}

export function summarizeContractors(complaints) {
  const byContractor = {};
  complaints
    .filter((c) => c.assigned_contractor)
    .forEach((c) => {
      const key = c.assigned_contractor;
      if (!byContractor[key]) {
        byContractor[key] = { name: key, depts: new Set(), jobs: 0, faults: 0, faultJobs: [] };
      }
      byContractor[key].jobs += 1;
      byContractor[key].depts.add(c.department);
      if (isFaultComplaint(c)) {
        byContractor[key].faults += 1;
        byContractor[key].faultJobs.push(c);
      }
    });
  return Object.values(byContractor).sort((a, b) => b.faults - a.faults);
}
