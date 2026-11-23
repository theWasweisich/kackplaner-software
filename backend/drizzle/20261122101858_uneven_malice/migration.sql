CREATE TABLE `external_identities` (
	`provider` text NOT NULL,
	`external_id` text NOT NULL,
	`user_id` integer NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `external_identities_pk` PRIMARY KEY(`provider`, `external_id`),
	CONSTRAINT `fk_external_identities_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
);
