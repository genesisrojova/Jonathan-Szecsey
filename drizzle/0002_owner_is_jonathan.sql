-- Jonathan runs the books himself: move the seeded deadlines that named Genesis to him.
UPDATE "deadlines" SET "who" = 'Jonathan / CPA' WHERE "who" = 'Genesis / CPA';--> statement-breakpoint
UPDATE "deadlines" SET "who" = 'Jonathan' WHERE "who" = 'Jonathan / Genesis';--> statement-breakpoint
UPDATE "deadlines" SET "who" = 'Jonathan', "notes" = 'CPA Packet page: Email packet to CPA' WHERE "who" = 'Genesis' AND "what" LIKE 'Year-end packet%';--> statement-breakpoint
UPDATE "deadlines" SET "who" = 'Jonathan / CPA' WHERE "who" = 'Genesis' AND "what" LIKE 'Monthly or quarterly: Georgia sales tax%';--> statement-breakpoint
UPDATE "deadlines" SET "what" = 'By the 10th of every month: close the previous month', "who" = 'Jonathan', "notes" = 'Match the records to bank and card statements, then use Send by email on the Dashboard' WHERE "what" = 'By the 10th of every month: Genesis closes the previous month';
