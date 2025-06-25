CREATE TYPE "public"."product_status" AS ENUM('AVAILABLE', 'RESERVED', 'SOLD');--> statement-breakpoint
CREATE TABLE "anonymous_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"user_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendance" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "attendance_subjects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sl_no" text NOT NULL,
	"subject_code" text NOT NULL,
	"subject_name" text NOT NULL,
	"faculty_name" text NOT NULL,
	"present_total" text NOT NULL,
	"attendance_percentage" text NOT NULL,
	"attendance_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conversation_users" (
	"conversation_id" uuid NOT NULL,
	"user_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"last_message_at" timestamp DEFAULT now(),
	"name" text,
	"is_group" boolean,
	"is_anonymous" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "daily_attendance" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "daily_attendance_subjects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_code" text NOT NULL,
	"subject_name" text NOT NULL,
	"faculty_name" text NOT NULL,
	"attended_classes" integer NOT NULL,
	"total_classes" integer NOT NULL,
	"daily_attendance_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "message_seen" (
	"message_id" uuid NOT NULL,
	"user_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"body" text,
	"image" text,
	"created_at" timestamp DEFAULT now(),
	"conversation_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "product_interested_users" (
	"product_id" uuid NOT NULL,
	"user_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"price" real NOT NULL,
	"status" "product_status" DEFAULT 'AVAILABLE',
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"category" text NOT NULL,
	"condition" text,
	"hostel" text,
	"main_image" text NOT NULL,
	"images" text[],
	"payment_qr" text,
	"seller_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subject_metrics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_code" text NOT NULL,
	"subject_name" text NOT NULL,
	"subject_professor" text NOT NULL,
	"attended_classes" integer DEFAULT 0,
	"total_classes" integer DEFAULT 0,
	"attendance_percentage" real DEFAULT 0,
	"is_above_75" boolean DEFAULT false,
	"classes_needed" integer DEFAULT 0,
	"classes_can_skip" integer DEFAULT 0,
	"user_id" uuid NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" RENAME COLUMN "name" TO "username";--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "id" SET DATA TYPE uuid;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "image" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "hashed_password" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "nit_username" text NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "nit_password" text NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "verify_code" text NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "verify_code_expiry" timestamp NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "is_verified" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "is_accepting_anonymous_messages" boolean DEFAULT true;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "course" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "batch" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "branch" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "login_days" integer;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "login_streak" integer;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "honor_score" integer DEFAULT 100;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "last_seen" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "active_status" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "created_at" timestamp DEFAULT now();--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "mobile_number" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "hostel" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "overall_attended_classes" integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "overall_total_classes" integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "overall_percentage" real DEFAULT 0;--> statement-breakpoint
ALTER TABLE "anonymous_messages" ADD CONSTRAINT "anonymous_messages_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_subjects" ADD CONSTRAINT "attendance_subjects_attendance_id_attendance_id_fk" FOREIGN KEY ("attendance_id") REFERENCES "public"."attendance"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_users" ADD CONSTRAINT "conversation_users_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_users" ADD CONSTRAINT "conversation_users_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_attendance" ADD CONSTRAINT "daily_attendance_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_attendance_subjects" ADD CONSTRAINT "daily_attendance_subjects_daily_attendance_id_daily_attendance_id_fk" FOREIGN KEY ("daily_attendance_id") REFERENCES "public"."daily_attendance"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_seen" ADD CONSTRAINT "message_seen_message_id_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_seen" ADD CONSTRAINT "message_seen_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_interested_users" ADD CONSTRAINT "product_interested_users_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_interested_users" ADD CONSTRAINT "product_interested_users_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_seller_id_users_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subject_metrics" ADD CONSTRAINT "subject_metrics_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_username_unique" UNIQUE("username");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_email_unique" UNIQUE("email");