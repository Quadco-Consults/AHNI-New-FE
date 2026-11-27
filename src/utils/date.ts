export const formatDate = (dateString: string | Date) => {
  if (!dateString) return "";

  // Already a plain date: keep it exactly as picked.
  if (typeof dateString === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return dateString;
  }

  const dateObject = new Date(dateString);

  // Check if date is valid
  if (isNaN(dateObject.getTime())) {
    return "";
  }

  // Use the local calendar date. toISOString() converts to UTC, so a date picked at local
  // midnight in Nigeria (UTC+1) was saved as the previous day.
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dateObject.getFullYear()}-${pad(dateObject.getMonth() + 1)}-${pad(dateObject.getDate())}`;
};

export function convertDateFormat(
  isoDateString: string,
  targetDay?: number,
  targetMonth?: number,
  targetYear?: number
): string {
  // Parse the ISO date string
  const date = new Date(isoDateString);

  // Override date parts if provided
  if (targetDay !== undefined) {
    date.setDate(targetDay);
  }

  if (targetMonth !== undefined) {
    date.setMonth(targetMonth);
  }

  if (targetYear !== undefined) {
    date.setFullYear(targetYear);
  }

  // Create array of month names
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  // Format the date as "MMM DD, YYYY"
  const day = date.getDate();
  const month = monthNames[date.getMonth()];
  const year = date.getFullYear();

  return `${month} ${day}, ${year}`;
}

export const formatDateTime = (dateString: string | Date) => {
  if (!dateString) return "";

  const dateObject = new Date(dateString);

  // Check if date is valid
  if (isNaN(dateObject.getTime())) {
    return "";
  }

  // Format as "MMM DD, YYYY at HH:MM AM/PM"
  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];

  const day = dateObject.getDate();
  const month = monthNames[dateObject.getMonth()];
  const year = dateObject.getFullYear();

  let hours = dateObject.getHours();
  const minutes = dateObject.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';

  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'

  return `${month} ${day}, ${year} at ${hours}:${minutes} ${ampm}`;
};
