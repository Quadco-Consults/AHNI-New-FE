// "YYYY-MM-DD" for the user's own calendar day. toISOString() gives the UTC day, which in Nigeria
// (UTC+1) is still yesterday between midnight and 1am.
export const localISODate = (d: Date = new Date()): string => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
