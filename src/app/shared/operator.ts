/**
 * Who runs the shop. Shown in the legal notice and the privacy policy.
 * The shop is a demo, so name and email are enough. A real shop also needs the full address.
 */
export const OPERATOR = {
  name: 'Marius Gerhard',
  street: '',
  city: '',
  country: '',
  email: '',
};

export type Operator = typeof OPERATOR;

const REQUIRED = ['name', 'email'] as const;

/** Required fields that still have to be filled in. */
export function missingOperatorFields(operator: Operator = OPERATOR): string[] {
  return REQUIRED.filter((key) => !operator[key].trim());
}
