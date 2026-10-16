// A weekday at least two days ahead, inside the default hours (weekdays 09:00–12:00, 13:00–17:00).
// Sets output.date ("YYYY-MM-DD"), output.dayLabel ("Monday 19 October", as the calendar reads it)
// and output.sameMonth (whether it's in the month the calendar opens on).
var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
var pad = function (n) {
  return (n < 10 ? "0" : "") + n;
};

var today = new Date();
var day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2);
while (day.getDay() === 0 || day.getDay() === 6) day.setDate(day.getDate() + 1);

output.date = day.getFullYear() + "-" + pad(day.getMonth() + 1) + "-" + pad(day.getDate());
output.dayLabel = DAYS[day.getDay()] + " " + day.getDate() + " " + MONTHS[day.getMonth()];
output.sameMonth = day.getMonth() === today.getMonth() ? "yes" : "no";
