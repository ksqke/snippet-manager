CREATE TABLE users (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email         text NOT NULL,
    password_hash text NOT NULL,
    username      text NOT NULL,
    created_at    timestamptz NOT NULL DEFAULT now()
);

-- Emails are compared case-insensitively (Alice@example.com == alice@example.com).
CREATE UNIQUE INDEX users_email_lower_key ON users (lower(email));
CREATE UNIQUE INDEX users_username_key ON users (username);
