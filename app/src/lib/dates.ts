// Date words for the screens, written out by hand so they do not depend on
// the phone's locale support.

export const MONTH_NAMES = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
];

const WEEKDAY_NAMES = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
];

// "Sunday, 13 July"
export function formatDayTitle(date: Date): string {
    const weekday = WEEKDAY_NAMES[date.getDay()];
    return `${weekday}, ${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`;
}

// "9:42 pm"
export function formatTime(date: Date): string {
    const hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const suffix = hours < 12 ? "am" : "pm";
    const hour12 = hours % 12 === 0 ? 12 : hours % 12;
    return `${hour12}:${minutes} ${suffix}`;
}

// "21:00" (as reminder_config stores it) to "9:00 pm"
export function formatClock(time: string): string {
    const [hours, minutes] = time.split(":").map(Number);
    return formatTime(new Date(2000, 0, 1, hours, minutes));
}

// "4 Nov"
export function formatShortDate(date: Date): string {
    return `${date.getDate()} ${MONTH_NAMES[date.getMonth()].slice(0, 3)}`;
}
