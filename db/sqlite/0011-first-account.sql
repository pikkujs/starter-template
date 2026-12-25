-- One row at most: whoever inserts it is the person creating the app's first account. The primary key is what stops two
-- people who submit the form at the same moment from both becoming its admin.
create table "first_account_claim" ("id" integer primary key check ("id" = 1), "claimed_at" text not null);
