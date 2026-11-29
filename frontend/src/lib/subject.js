// Picks a small icon for a subject from its title, so every class does not look the same.
const RULES = [
  [/web|html|css|front.?end/i, "globe"],
  [/data ?base|sql|information management/i, "database"],
  [/data ?science|analytics|statistic|mining/i, "chart"],
  [/integration|architecture|system/i, "layers"],
  [/multimedia|media|graphic|animation|video/i, "film"],
  [/security|assurance|ethic|forensic/i, "shield"],
  [/network|hardware|embedded|computing|computer organization/i, "cpu"],
  [/program|software|algorithm|application|development|code|capstone/i, "code"],
];

export function subjectIcon(course) {
  const text = `${course.title ?? ""} ${course.code ?? ""}`;
  const hit = RULES.find(([re]) => re.test(text));
  return hit ? hit[1] : "book";
}
