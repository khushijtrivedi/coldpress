const RULES: [pattern: RegExp, label: string, check?: (match: string) => boolean][] = [
    [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email]"],
    [/\b(?:sk-|gsk_|AIza|ghp_)[\w-]{16,}/g, "[secret]"],
    [/\b\d(?:[ -]?\d){12,18}\b/g, "[card]", isCardNumber],
    [/\b[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}\b/g, "[aadhaar]"],
    [/\b[A-Z]{5}\d{4}[A-Z]\b/g, "[pan]"],
    [/\+\d{1,3}(?:[ -]?\d){7,12}\b/g, "[phone]"], // +91 98765 43210
    [/\b[6-9]\d{4}[ -]?\d{5}\b/g, "[phone]"], // 98765 43210
    [/(?:\(\d{3}\) ?|\b\d{3}[ .-])\d{3}[ .-]\d{4}\b/g, "[phone]"], // (415) 555-0132
];

/** Hides personal details. It works by pattern, so names and addresses are not caught. */
export function redact(text: string) {
    return RULES.reduce(
        (result, [pattern, label, check]) =>
            result.replace(pattern, (match) => (!check || check(match) ? label : match)),
        text,
    );
}

/** Real card numbers pass the Luhn check, so other long numbers are left alone. */
function isCardNumber(text: string) {
    const digits = [...text.replace(/\D/g, "")].reverse().map(Number);
    const sum = digits.reduce((total, digit, index) => {
        if (index % 2 === 0) return total + digit;
        return total + (digit > 4 ? digit * 2 - 9 : digit * 2);
    }, 0);
    return sum % 10 === 0;
}