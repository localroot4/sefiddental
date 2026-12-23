'use client';

import {
  DefaultCell,
  useConfig,
  useDocumentInfo,
  useDocumentTitle,
  useTranslation,
} from '@payloadcms/ui';
import type { DefaultCellComponentProps } from 'payload';
import { useEffect } from 'react';

import { fallbackTitle } from '@/admin/titles';

/** The entity's singular label, a plain Persian string in every collection here. */
function useLabel(collectionSlug?: string): string {
  const { getEntityConfig } = useConfig();
  if (!collectionSlug) return '';
  return String(getEntityConfig({ collectionSlug })?.labels.singular ?? '');
}

/** The list cell of a collection's title: Payload's own, with a name for a row that has none. */
export function TitleCell(props: DefaultCellComponentProps) {
  const { cellData, collectionSlug, rowData } = props;
  const label = useLabel(collectionSlug);
  const title =
    typeof cellData === 'string' && cellData.trim() === ''
      ? null
      : (cellData as string | null | undefined);
  return (
    <DefaultCell
      {...props}
      cellData={title ?? rowData?.filename ?? fallbackTitle(label, rowData?.id)}
    />
  );
}

/**
 * `edit.beforeDocumentControls`: Payload titles a document without one «[بدون عنوان]» or its bare
 * ID, in the header and the breadcrumb; this replaces both. Renders nothing.
 */
export function DocumentTitle() {
  const { id, collectionSlug, data } = useDocumentInfo();
  const { title, setDocumentTitle } = useDocumentTitle();
  const { t } = useTranslation();
  const label = useLabel(collectionSlug);
  const missing = !title || title === `[${t('general:untitled')}]` || title === String(id);
  const filename = (data as { filename?: string } | undefined)?.filename;
  useEffect(() => {
    if (!missing || !label) return;
    // After Payload's own effect: the provider above sets its title in the same pass, and last.
    const timer = setTimeout(() => setDocumentTitle(filename ?? fallbackTitle(label, id)));
    return () => clearTimeout(timer);
  }, [missing, label, filename, id, setDocumentTitle]);
  return null;
}
