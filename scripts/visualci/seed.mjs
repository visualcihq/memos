// Creates an admin and a month of example memos in a fresh Memos instance, for VisualCI.
//
//   node scripts/visualci/seed.mjs <base-url>
//
// Each memo gets a fixed date in November 2026 (three on the 12th, two on the
// 20th), so the timeline and the calendar read the same on every run.
const [base] = process.argv.slice(2);
const USERNAME = "ada";
// A throwaway password for the throwaway instance the workflow starts (shoot.mjs signs in with it too).
const PASSWORD = "visualci-Demo-Password-1";

const MEMOS = [
  ["2026-11-03T08:30:00Z", "Started reading *The Pragmatic Programmer*. Chapter one is about caring for your craft. #books"],
  ["2026-11-05T17:10:00Z", "Groceries #errands\n\n- [x] Oats\n- [x] Milk\n- [ ] Coffee beans\n- [ ] Lemons"],
  ["2026-11-09T14:00:00Z", "A shell alias I keep retyping:\n\n```bash\nalias gs='git status --short'\n```"],
  ["2026-11-12T09:00:00Z", "Standup: shipped the export fix, reviewing the calendar PR next. #work"],
  ["2026-11-12T12:30:00Z", "Lunch with Sam at the noodle place on 5th. Try the cold sesame noodles next time."],
  ["2026-11-12T18:15:00Z", "Idea: a weekly review template with three questions: what went well, what didn't, what's next. #ideas"],
  ["2026-11-17T10:45:00Z", "> [!TIP]\n> Quick Find opens with Ctrl+K and searches every memo."],
  ["2026-11-20T07:20:00Z", "Ran 5 km in 27 minutes. Cold but clear. #running"],
  ["2026-11-20T19:00:00Z", "Fixed the bike's back brake: the cable had slipped."],
  ["2026-11-24T16:00:00Z", "Reading list #books\n\n| Book | Status |\n| --- | --- |\n| The Pragmatic Programmer | Reading |\n| A Philosophy of Software Design | Next |\n| Designing Data-Intensive Applications | Done |"],
  ["2026-11-26T11:30:00Z", "Booked the dentist for the 3rd of December, 9:30."],
];

let token = "";
async function api(method, path, body) {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: { "content-type": "application/json", ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${JSON.stringify(json)}`);
  return json;
}

await api("POST", "/users", { username: USERNAME, password: PASSWORD, role: "ADMIN" });
({ accessToken: token } = await api("POST", "/auth/signin", { passwordCredentials: { username: USERNAME, password: PASSWORD } }));
for (const [time, content] of MEMOS) {
  const memo = await api("POST", "/memos", { content, visibility: "PUBLIC" });
  await api("PATCH", `/${memo.name}?updateMask=create_time`, { name: memo.name, createTime: time });
  console.log(`${memo.name}: ${time}`);
}
