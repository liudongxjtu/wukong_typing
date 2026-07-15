import { pgTable, serial, text, timestamp, integer } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  openid: text('openid').notNull().unique(),
  nickname: text('nickname').default(''),
  avatarUrl: text('avatar_url').default(''),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const scores = pgTable('scores', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  playerName: text('player_name').notNull(),
  correctCount: integer('correct_count').notNull(),
  totalAttempts: integer('total_attempts').notNull(),
  accuracy: integer('accuracy').notNull(),
  mode: text('mode').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});
