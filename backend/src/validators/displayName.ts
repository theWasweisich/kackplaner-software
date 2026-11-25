
interface SizeConstraint {
    min: number;
    max: number;
}

export const DISPLAY_NAME_SIZE_CONSTRAINT: SizeConstraint = {
    max: 50,
    min: 2,
}

export type ValidationResult<T> =
    | { ok: true; value: T }
    | { ok: false; error: string; }

const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/;

export function parseDisplayName(value: unknown): ValidationResult<string> {
    if (typeof value !== "string") {
        return { ok: false, error: "displayName must be a string" };
    }

    const trimmed = value.trim();
    if (trimmed.length === 0 || trimmed.length < DISPLAY_NAME_SIZE_CONSTRAINT.min || trimmed.length > DISPLAY_NAME_SIZE_CONSTRAINT.max) {
        return {
            ok: false,
            error: `displayName must be between ${DISPLAY_NAME_SIZE_CONSTRAINT.min} and ${DISPLAY_NAME_SIZE_CONSTRAINT.max} characters long.`
        };
    }

    if (CONTROL_CHARS_REGEX.test(trimmed)) {
        return {
            ok: false,
            error: "displayName must not contain control characters"
        };
    }

    return { ok: true, value: trimmed };
}