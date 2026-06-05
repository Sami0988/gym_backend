import { sql, SQL } from 'drizzle-orm';
import { deletedAt } from './_columns';

export const notDeleted = (): SQL => sql`${deletedAt()} IS NULL`;
