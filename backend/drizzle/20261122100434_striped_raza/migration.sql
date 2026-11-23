PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_api_clients` (
	`client_id` text PRIMARY KEY,
	`token` text NOT NULL,
	`description` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
INSERT INTO `__new_api_clients`(`client_id`, `token`, `description`, `created_at`) SELECT `client_id`, `token`, `description`, `created_at` FROM `api_clients`;--> statement-breakpoint
DROP TABLE `api_clients`;--> statement-breakpoint
ALTER TABLE `__new_api_clients` RENAME TO `api_clients`;--> statement-breakpoint
PRAGMA foreign_keys=ON;