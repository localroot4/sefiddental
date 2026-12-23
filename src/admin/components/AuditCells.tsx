import type { DefaultServerCellComponentProps } from 'payload';

/** `entitySlug` of the audit log: the name the menu uses; a slug that has none stays as it is. */
export function EntityCell({ cellData, payload }: DefaultServerCellComponentProps) {
  const slug = String(cellData ?? '');
  const label =
    payload.config.collections.find((c) => c.slug === slug)?.labels.plural ??
    payload.config.globals.find((g) => g.slug === slug)?.label;
  return <span>{typeof label === 'string' ? label : slug}</span>;
}

/** `changedFields` of the audit log: the field paths, and nothing (not `[]`) for a sign-in. */
export function ChangedFieldsCell({ cellData }: DefaultServerCellComponentProps) {
  const paths = Array.isArray(cellData) ? cellData : [];
  return paths.length > 0 ? <bdi dir="ltr">{paths.join(', ')}</bdi> : null;
}
