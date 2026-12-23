type Ref = number | { id: number };

/** The id of a relationship, populated or not; null when it is empty. */
export function idOf(value: Ref): number;
export function idOf(value: Ref | null | undefined): number | null;
export function idOf(value: Ref | null | undefined): number | null {
  return typeof value === 'object' && value !== null ? value.id : (value ?? null);
}
