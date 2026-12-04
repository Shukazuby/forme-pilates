export const lagos = "Africa/Lagos";
export const weekdayTimes = ["07:00", "12:30", "18:00"];
export const weekendTimes = ["08:00", "12:30", "16:30"];
export const timetable = [[0, 4, 2], [3, 5, 1], [4, 2, 0], [1, 3, 5], [0, 4, 2], [1, 5, 3], [4, 0, 2]];

export function lagosToday() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: lagos, year: "numeric", month: "numeric", day: "numeric" })
    .formatToParts(new Date());
  const get = (name: string) => Number(parts.find(part => part.type === name)?.value);
  return Date.UTC(get("year"), get("month") - 1, get("day"));
}

