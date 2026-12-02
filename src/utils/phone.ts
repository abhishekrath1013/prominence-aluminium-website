/**
 * Indian mobile numbers, as typed into the enquiry forms.
 *
 * A number is accepted when, after spaces, dashes, dots and brackets are taken out, it is exactly ten digits, optionally written
 * with a leading 0 or +91 in front (0 98765 43210, +91 98765-43210, 9876543210). Anything else is refused, in particular an
 * eleven-digit number that does not start with 0 (a digit too many), or a number with some other country code.
 *
 * What is sent on to us is always the bare ten digits: the 0 or +91 is dropped.
 */
export const PHONE_HINT = "Enter a 10-digit mobile number. You may start it with 0 or +91.";

/** the ten digits, or null if the text is not an acceptable number */
export function normalizeMobile(raw: string): string | null {
  const text = raw.trim().replace(/[\s\-.()]/g, "");
  const m = /^(?:\+91|0)?(\d{10})$/.exec(text);
  return m ? m[1] : null;
}

/**
 * Wire a phone input: it is refused (with the hint as the message) until it holds an acceptable number, and `clean()` gives the
 * ten digits to send. An empty field is fine unless the input is `required`.
 */
export function watchMobile(input: HTMLInputElement) {
  const check = () => {
    const v = input.value.trim();
    input.setCustomValidity(v && !normalizeMobile(v) ? PHONE_HINT : "");
  };
  input.addEventListener("input", check);
  check();
  return {
    check,
    /** the ten digits typed, or "" when the field is empty */
    clean: () => normalizeMobile(input.value) ?? "",
  };
}
