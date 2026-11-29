// Draws the GitHub profile's activity card from the contribution calendar, in the site's colours:
// <out>/activity.svg and <out>/activity-dark.svg. Run by .github/workflows/profile.yml every day.
// Locally: GITHUB_TOKEN=$(gh auth token) node scripts/profile/activity.mjs dist
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = process.argv[2] ?? "dist";
const user = process.env.PROFILE_USER ?? "danielcmadeley";
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error("GITHUB_TOKEN is required");

const query = `query($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar {
  totalContributions weeks { contributionDays { date contributionCount } } } } } }`;
const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "profile-activity-card" },
  body: JSON.stringify({ query, variables: { login: user } }),
});
const { data, errors } = await response.json();
if (errors || !data?.user) throw new Error(`GitHub API: ${JSON.stringify(errors ?? data)}`);
const calendar = data.user.contributionsCollection.contributionCalendar;
const days = calendar.weeks.flatMap((week) => week.contributionDays);
const weeks = calendar.weeks.map((week) => week.contributionDays.reduce((sum, day) => sum + day.contributionCount, 0));

// Streaks count consecutive days with at least one contribution. Today may still be empty.
let longest = 0, run = 0;
for (const day of days) { run = day.contributionCount ? run + 1 : 0; longest = Math.max(longest, run); }
let current = 0;
for (let i = days.length - 1; i >= 0; i--) {
  if (days[i].contributionCount) current++;
  else if (i === days.length - 1) continue;
  else break;
}
const bestWeek = Math.max(...weeks);
const activeDays = days.filter((day) => day.contributionCount).length;

const W = 840, H = 250, left = 32, right = W - 32, top = 128, bottom = 212;
const x = (i) => left + (i / (weeks.length - 1)) * (right - left);
// A square-root scale keeps quieter weeks visible next to a busy one.
const y = (v) => bottom - Math.sqrt(v / Math.max(1, bestWeek)) * (bottom - top);
// A gently smoothed line through the weekly totals.
const points = weeks.map((v, i) => [x(i), y(v)]);
let line = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`;
for (let i = 1; i < points.length; i++) {
  const [x0, y0] = points[i - 1], [x1, y1] = points[i], mx = (x0 + x1) / 2;
  line += ` C${mx.toFixed(1)},${y0.toFixed(1)} ${mx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
}
const area = `${line} L${right},${bottom} L${left},${bottom} Z`;
// Month labels where a new month starts.
const months = [];
calendar.weeks.forEach((week, i) => {
  const first = new Date(week.contributionDays[0].date);
  const previous = i ? new Date(calendar.weeks[i - 1].contributionDays[0].date) : null;
  if (!previous || first.getUTCMonth() !== previous.getUTCMonth()) months.push([x(i), first.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })]);
});
const number = (n) => n.toLocaleString("en-GB");

const card = (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
<title id="t">${user}: ${number(calendar.totalContributions)} contributions in the last year</title>
<desc id="d">Weekly contributions over the last 12 months. Longest streak ${longest} days, current streak ${current} days, best week ${bestWeek}.</desc>
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.accent}" stop-opacity="0.22"/><stop offset="1" stop-color="${c.accent}" stop-opacity="0"/></linearGradient></defs>
<style>
  text { font-family: ui-sans-serif, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; }
  .mono { font-family: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace; }
  .draw { stroke-dasharray: 2400; stroke-dashoffset: 2400; animation: draw 1.6s cubic-bezier(.2,0,0,1) forwards; }
  .fade { opacity: 0; animation: fade .8s .6s ease forwards; }
  @keyframes draw { to { stroke-dashoffset: 0; } }
  @keyframes fade { to { opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .draw, .fade { animation: none; stroke-dashoffset: 0; opacity: 1; } }
</style>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${c.paper}" stroke="${c.line}"/>
<text x="${left}" y="44" font-size="15" font-weight="600" fill="${c.ink}">Activity</text>
<text x="${left}" y="66" font-size="13" fill="${c.muted}">${number(calendar.totalContributions)} contributions across ${activeDays} days in the last year</text>
${[["Longest streak", `${longest} days`], ["Current streak", `${current} days`], ["Best week", number(bestWeek)]].map(([label, value], i) => `
<text class="mono" x="${right - (2 - i) * 132}" y="44" font-size="11" fill="${c.faint}" text-anchor="end">${label}</text>
<text x="${right - (2 - i) * 132}" y="66" font-size="15" font-weight="600" fill="${c.ink}" text-anchor="end">${value}</text>`).join("")}
<line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" stroke="${c.line}"/>
<path class="fade" d="${area}" fill="url(#g)"/>
<path class="draw" d="${line}" fill="none" stroke="${c.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
${months.slice(1).map(([mx, label]) => `<text class="mono" x="${mx.toFixed(1)}" y="${bottom + 20}" font-size="10" fill="${c.faint}" text-anchor="middle">${label}</text>`).join("\n")}
</svg>
`;

const light = { paper: "#faf9f6", ink: "#21201c", muted: "#63635e", faint: "#8d8d86", line: "#e4e2dc", accent: "#2f5643" };
const dark = { paper: "#161615", ink: "#eeeeec", muted: "#b5b3ad", faint: "#82827c", line: "#2a2a28", accent: "#a3c9ae" };
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "activity.svg"), card(light));
writeFileSync(join(out, "activity-dark.svg"), card(dark));
console.log(`${user}: ${calendar.totalContributions} contributions, longest streak ${longest}, current ${current}, best week ${bestWeek}`);
