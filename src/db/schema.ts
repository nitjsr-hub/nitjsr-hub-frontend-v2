import { pgTable, uuid, text, boolean, timestamp, integer, real, pgEnum } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// Enum for Product Status
export const productStatusEnum = pgEnum('product_status', ['AVAILABLE', 'RESERVED', 'SOLD']);

// User Table
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  username: text('username').unique().notNull(),
  email: text('email').unique().notNull(),
  image: text('image'),
  hashedPassword: text('hashed_password'),
  nitUsername: text('nit_username').notNull(),
  nitPassword: text('nit_password').notNull(),
  verifyCode: text('verify_code').notNull(),
  verifyCodeExpiry: timestamp('verify_code_expiry').notNull(),
  isVerified: boolean('is_verified').default(false),
  isAcceptingAnonymousMessages: boolean('is_accepting_anonymous_messages').default(true),
  course: text('course'),
  batch: text('batch'),
  branch: text('branch'),
  loginDays: integer('login_days'),
  loginStreak: integer('login_streak'),
  honorScore: integer('honor_score').default(100),
  lastSeen: timestamp('last_seen').defaultNow(),
  activeStatus: boolean('active_status').default(false),
  createdAt: timestamp('created_at').defaultNow(),
  mobileNumber: text('mobile_number'),
  hostel: text('hostel'),
  overallAttendedClasses: integer('overall_attended_classes').default(0),
  overallTotalClasses: integer('overall_total_classes').default(0),
  overallPercentage: real('overall_percentage').default(0),
});

// AnonymousMessage Table
export const anonymousMessages = pgTable('anonymous_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
});

// Conversation Table
export const conversations = pgTable('conversations', {
  id: uuid('id').primaryKey().defaultRandom(),
  createdAt: timestamp('created_at').defaultNow(),
  lastMessageAt: timestamp('last_message_at').defaultNow(),
  name: text('name'),
  isGroup: boolean('is_group'),
  isAnonymous: boolean('is_anonymous').default(false),
});

// Many-to-Many: Users and Conversations
export const conversationUsers = pgTable('conversation_users', {
  conversationId: uuid('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
});

// Message Table
export const messages = pgTable('messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  body: text('body'),
  image: text('image'),
  createdAt: timestamp('created_at').defaultNow(),
  conversationId: uuid('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
  senderId: uuid('sender_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
});

// Many-to-Many: Messages Seen by Users
export const messageSeen = pgTable('message_seen', {
  messageId: uuid('message_id').notNull().references(() => messages.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
});

// SubjectMetrics Table
export const subjectMetrics = pgTable('subject_metrics', {
  id: uuid('id').primaryKey().defaultRandom(),
  subjectCode: text('subject_code').notNull(),
  subjectName: text('subject_name').notNull(),
  subjectProfessor: text('subject_professor').notNull(),
  attendedClasses: integer('attended_classes').default(0),
  totalClasses: integer('total_classes').default(0),
  attendancePercentage: real('attendance_percentage').default(0),
  isAbove75: boolean('is_above_75').default(false),
  classesNeeded: integer('classes_needed').default(0),
  classesCanSkip: integer('classes_can_skip').default(0),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
});

// Attendance Table
export const attendance = pgTable('attendance', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  date: timestamp('date').defaultNow(),
});

// AttendanceSubject Table
export const attendanceSubjects = pgTable('attendance_subjects', {
  id: uuid('id').primaryKey().defaultRandom(),
  slNo: text('sl_no').notNull(),
  subjectCode: text('subject_code').notNull(),
  subjectName: text('subject_name').notNull(),
  facultyName: text('faculty_name').notNull(),
  presentTotal: text('present_total').notNull(),
  attendancePercentage: text('attendance_percentage').notNull(),
  attendanceId: uuid('attendance_id').notNull().references(() => attendance.id, { onDelete: 'cascade' }),
});

// DailyAttendance Table
export const dailyAttendance = pgTable('daily_attendance', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  date: timestamp('date').defaultNow(),
});

// DailyAttendanceSubject Table
export const dailyAttendanceSubjects = pgTable('daily_attendance_subjects', {
  id: uuid('id').primaryKey().defaultRandom(),
  subjectCode: text('subject_code').notNull(),
  subjectName: text('subject_name').notNull(),
  facultyName: text('faculty_name').notNull(),
  attendedClasses: integer('attended_classes').notNull(),
  totalClasses: integer('total_classes').notNull(),
  dailyAttendanceId: uuid('daily_attendance_id').notNull().references(() => dailyAttendance.id, { onDelete: 'cascade' }),
});

// Product Table
export const products = pgTable('products', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  price: real('price').notNull(),
  status: productStatusEnum('status').default('AVAILABLE'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  category: text('category').notNull(),
  condition: text('condition'),
  hostel: text('hostel'),
  mainImage: text('main_image').notNull(),
  images: text('images').array(),
  paymentQR: text('payment_qr'),
  sellerId: uuid('seller_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
});

// Many-to-Many: Products and Interested Users
export const productInterestedUsers = pgTable('product_interested_users', {
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
});