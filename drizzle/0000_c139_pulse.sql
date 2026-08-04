CREATE TABLE `projects` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`client` text NOT NULL,
	`owner` text NOT NULL,
	`amount` integer DEFAULT 0 NOT NULL,
	`stage` text DEFAULT '需求确认' NOT NULL,
	`expected_close` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `weekly_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`week_start` text NOT NULL,
	`reporter` text NOT NULL,
	`c_scores` text NOT NULL,
	`c_evidence` text NOT NULL,
	`f_scores` text NOT NULL,
	`f_evidence` text NOT NULL,
	`w_score` integer NOT NULL,
	`w_evidence` text NOT NULL,
	`evidence_confidence` integer NOT NULL,
	`coach_name` text DEFAULT '' NOT NULL,
	`coach_role` text DEFAULT '' NOT NULL,
	`progress_note` text DEFAULT '' NOT NULL,
	`blocker` text DEFAULT '' NOT NULL,
	`next_action` text DEFAULT '' NOT NULL,
	`probability` integer NOT NULL,
	`momentum` integer DEFAULT 0 NOT NULL,
	`zone` text NOT NULL,
	`progress_label` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_weekly_reports_project_week` ON `weekly_reports` (`project_id`,`week_start`);
