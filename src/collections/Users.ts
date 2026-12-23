import {
  type Access,
  APIError,
  type CollectionAfterChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionConfig,
} from 'payload';

import { hasRole, hiddenForEditors, isAdmin, isAdminField, isStaff } from '@/access/roles';
import { pendingSchedulesOf } from '@/admin/calendar';
import {
  auditCollection,
  auditForgotPassword,
  auditLogin,
  auditLogout,
  writeAudit,
} from '@/hooks/audit';
import { firstUserIsAdmin } from '@/hooks/firstUserIsAdmin';
import { normalizeFields } from '@/hooks/normalize';
import { enforcePasswordPolicy } from '@/hooks/passwordPolicy';
import { readEnv } from '@/lib/env';

// Audited: account creation, name, email, role and password changes, sign-in, sign-out, reset
// requests.
const audit = auditCollection({ only: ['name', 'email', 'role'] });

// Payload strips the password and its hash from `doc`, so the stored hash tells that it changed.
const auditPassword: CollectionAfterChangeHook = async ({ doc, operation, previousDoc, req }) => {
  if (operation !== 'update') return doc;
  const stored = await req.payload.db.findOne<{ id: number; hash?: string | null }>({
    collection: 'users',
    where: { id: { equals: doc.id } },
    req,
  });
  if (stored?.hash === previousDoc.hash) return doc;
  await writeAudit(req, {
    action: 'update',
    entityType: 'collection',
    entitySlug: 'users',
    docId: String(doc.id),
    docLabel: doc.name,
    changedFields: ['password'],
  });
  return doc;
};

// A schedule runs as the account that made it: without the account it fails and nothing happens.
const refuseWithSchedules: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const pending = await pendingSchedulesOf(req, id);
  if (pending.length === 0) return;
  throw new APIError(
    `این کاربر انتشار زمان‌بندی‌شده دارد و هنوز حذف نمی‌شود: ${pending.join('، ')}. زمان‌بندی هر مورد را در صفحهٔ خودش حذف کنید و با حساب خودتان دوباره بگذارید. بعد کاربر را حذف کنید.`,
    400,
    null,
    true,
  );
};

const adminOrSelf: Access = ({ req }) => {
  if (hasRole(req.user, 'admin')) return true;
  return req.user ? { id: { equals: req.user.id } } : false;
};

// Admins delete other accounts, never their own.
const deleteOthers: Access = ({ req }) =>
  req.user && hasRole(req.user, 'admin') ? { id: { not_equals: req.user.id } } : false;

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'کاربر', plural: 'کاربران' },
  admin: {
    group: 'سیستم',
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role', 'updatedAt'],
    hidden: hiddenForEditors,
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    tokenExpiration: 8 * 60 * 60,
    useSessions: true,
    // The session lives in the HttpOnly cookie only: no response body carries the JWT (SEC-4).
    removeTokenFromResponses: true,
    cookies: { sameSite: 'Strict', secure: readEnv().nodeEnv === 'production' },
  },
  access: {
    admin: isStaff,
    create: isAdmin,
    read: adminOrSelf,
    update: adminOrSelf,
    delete: deleteOthers,
    // Default unlock access is any signed-in user; it also lifts TOTP code locks.
    unlock: isAdmin,
  },
  hooks: {
    beforeOperation: [enforcePasswordPolicy],
    beforeValidate: [normalizeFields({ names: ['name'] })],
    beforeChange: [firstUserIsAdmin],
    afterChange: [audit.afterChange, auditPassword],
    beforeDelete: [refuseWithSchedules],
    afterDelete: [audit.afterDelete],
    afterLogin: [auditLogin],
    afterLogout: [auditLogout],
    afterForgotPassword: [auditForgotPassword],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      label: 'نام',
      required: true,
      maxLength: 60,
      admin: { description: 'نام کامل، در سابقهٔ تغییرات و یادداشت‌ها دیده می‌شود.' },
    },
    {
      name: 'role',
      type: 'select',
      label: 'نقش',
      required: true,
      index: true,
      saveToJWT: true,
      defaultValue: 'editor',
      options: [
        { label: 'مدیر', value: 'admin' },
        { label: 'ویراستار پذیرش', value: 'editor' },
      ],
      // No self-promotion: only admins set or change roles.
      access: { create: isAdminField, update: isAdminField },
      admin: {
        description:
          'نقش کاربر. ویراستار فقط مقاله، نمونهٔ قبل و بعد، نظر بیماران و نوبت‌ها را می‌بیند.',
      },
    },
  ],
};
