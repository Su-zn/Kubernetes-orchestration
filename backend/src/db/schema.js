import { pgTable, text, timestamp, uuid, pgEnum } from 'drizzle-orm/pg-core';

export const jobStatusEnum = pgEnum('job_status_enum', [
  'SUBMITTED',
  'RUNNABLE',
  'RUNNING',
  'SUCCEEDED',
  'FAILED',
]);

export const jobStatusEnumValues = jobStatusEnum.enumValues;

export const jobstable = pgTable('jobs', {
  id: uuid('id').primaryKey().defaultRandom(),
  image: text('image').notNull(),

  state: jobStatusEnum().notNull().default('SUBMITTED'),
  containerId: text('containerId'),
  cmd: text('cmd'),
  logs: text('logs'),
  events: text('events'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull().$onUpdate(() => new Date()),
});