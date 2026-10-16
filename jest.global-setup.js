// Tests run in UK time, so dates and the clocks changing behave the same on every machine.
module.exports = () => {
  process.env.TZ = "Europe/London";
};
