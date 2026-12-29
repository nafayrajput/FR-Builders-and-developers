import copy from "./copy.js";
export const routes = ["/", "/about-us", "/services", "/contact-us"],
  names = ["Home", "About Us", "Services", "Contact Us"],
  services = copy[2].slice(2, 7),
  ids = services.map((s) => s[0].toLowerCase().replace(" ", "-")),
  brand = "FR Builders & Developers";
export const fields = ["name", "email", "phone", "service", "message"],
  options = [...ids, "unsure"];
export function errors(data) {
  let out = {};
  for (let [i, key] of fields.entries()) {
    let v = data[key];
    if (
      typeof v !== "string" ||
      !v.trim() ||
      v.length > [120, 254, 32, 32, 4000][i] ||
      v.includes("\0") ||
      ![
        v.trim().length >= 2,
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
        /^\+?[\d ()-]+$/.test(v) && v.replace(/\D/g, "").length >= 7,
        options.includes(v),
        v.trim().length >= 5,
      ][i]
    )
      out[key] = [
        "Enter your full name.",
        "Enter a valid email.",
        "Enter a valid phone number.",
        "Choose a service.",
        "Enter 5 to 4000 characters.",
      ][i];
  }
  return out;
}
