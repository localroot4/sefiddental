import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "_service_categories_v" DROP CONSTRAINT "_service_categories_v_version_standalone_service_id_services_id_fk";
  
  ALTER TABLE "_service_categories_v" ADD CONSTRAINT "_service_categories_v_version_standalone_service_id_6207c28d_fk" FOREIGN KEY ("version_standalone_service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "_service_categories_v" DROP CONSTRAINT "_service_categories_v_version_standalone_service_id_6207c28d_fk";
  
  ALTER TABLE "_service_categories_v" ADD CONSTRAINT "_service_categories_v_version_standalone_service_id_services_id_fk" FOREIGN KEY ("version_standalone_service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;`)
}
