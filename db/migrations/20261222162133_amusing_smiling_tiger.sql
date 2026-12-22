CREATE TABLE `agentRegistration` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`claimToken` text,
	`attempt` text,
	`userCode` text NOT NULL,
	`codeExpiresAt` integer NOT NULL,
	`triesLeft` integer NOT NULL,
	`polledAt` integer,
	`userId` text,
	`createdAt` integer NOT NULL,
	`expiresAt` integer NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `agentRegistration_claimToken_unique` ON `agentRegistration` (`claimToken`);--> statement-breakpoint
CREATE UNIQUE INDEX `agentRegistration_attempt_unique` ON `agentRegistration` (`attempt`);--> statement-breakpoint
CREATE INDEX `agentRegistration_userId_idx` ON `agentRegistration` (`userId`);