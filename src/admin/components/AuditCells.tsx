import type { DefaultServerCellComponentProps, FlattenedField } from 'payload';

import { LOCATION_LABELS, PAGE_TYPE_LABELS } from '@/admin/eventLabels';
import { adminText } from '@/i18n/fa-admin';
import { formatNumberFa } from '@/lib/persianText';

/** The collection or global an `entitySlug` names. */
const entityOf = (payload: DefaultServerCellComponentProps['payload'], slug: string) =>
  payload.config.collections.find((c) => c.slug === slug) ??
  payload.config.globals.find((g) => g.slug === slug);

/** `entitySlug` of the audit log: the name the menu uses; a slug that has none stays as it is. */
export function EntityCell({ cellData, payload }: DefaultServerCellComponentProps) {
  const slug = String(cellData ?? '');
  const entity = entityOf(payload, slug);
  const label = entity && ('labels' in entity ? entity.labels.plural : entity.label);
  return <span>{typeof label === 'string' ? label : slug}</span>;
}

const NAMES_SHOWN = 3;

/** Fields Payload adds itself; the config labels them in no language or in English. */
const SYSTEM_FIELDS: Record<string, string> = {
  _status: adminText('admin.audit.status'),
  deletedAt: adminText('admin.audit.deletedAt'),
};

/**
 * `changedFields` of the audit log: up to three field names as the form shows them, else how many
 * fields; the exact paths stay on hover and in the record. Nothing (not `[]`) for a sign-in.
 */
export function ChangedFieldsCell({ cellData, payload, rowData }: DefaultServerCellComponentProps) {
  const paths = (Array.isArray(cellData) ? cellData : []).map(String);
  if (paths.length === 0) return null;
  const fields: FlattenedField[] =
    entityOf(payload, String(rowData?.entitySlug ?? ''))?.flattenedFields ?? [];
  const names = new Set(
    paths.map((path) => {
      const key = path.split('.')[0]!;
      const field = fields.find((f) => f.name === key);
      const label = field && 'label' in field ? field.label : undefined;
      return typeof label === 'string' ? label : (SYSTEM_FIELDS[key] ?? key);
    }),
  );
  return (
    <span title={paths.join(', ')}>
      {names.size <= NAMES_SHOWN
        ? [...names].join('، ')
        : adminText('admin.audit.fields', { n: formatNumberFa(names.size) })}
    </span>
  );
}

/** `actorLabel`: a person's name as it is, the system's own labels in words. */
export function ActorCell({ cellData }: DefaultServerCellComponentProps) {
  const actor = String(cellData ?? '');
  const system: Record<string, string> = {
    system: adminText('admin.audit.system'),
    'system:seed': adminText('admin.audit.seed'),
    'system:copy-sync': adminText('admin.audit.copySync'),
    'system:job:schedulePublish': adminText('admin.audit.schedule'),
    'public:forgot-password': adminText('admin.audit.forgotPassword'),
  };
  const text = system[actor] ?? (actor.startsWith('system:') ? system.system : actor);
  return <span title={text === actor ? undefined : actor}>{text}</span>;
}

const DIMENSIONS: Record<string, Record<string, string>> = {
  location: LOCATION_LABELS,
  pageType: PAGE_TYPE_LABELS,
  serviceKey: { none: adminText('admin.stats.noService') },
};

/** The codes of the daily counters in words; a code without a word (a service key) stays. */
export function EventCodeCell({ cellData, field }: DefaultServerCellComponentProps) {
  const code = String(cellData ?? '');
  const text = ('name' in field && DIMENSIONS[String(field.name)]?.[code]) || code;
  return <span title={text === code ? undefined : code}>{text}</span>;
}
