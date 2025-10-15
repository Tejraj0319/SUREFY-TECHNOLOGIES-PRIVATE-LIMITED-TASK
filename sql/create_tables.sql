-- create_tables.sql

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE
);

-- Events
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  event_datetime TIMESTAMP WITH TIME ZONE NOT NULL,
  location TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity > 0 AND capacity <= 1000),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Registrations - join table
CREATE TABLE IF NOT EXISTS registrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  registered_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE (user_id, event_id)  -- prevent duplicate registration
);

-- Index to speed counting registrations per event
CREATE INDEX IF NOT EXISTS idx_registrations_event ON registrations(event_id);

-- Sample seeds
INSERT INTO users (name, email) VALUES 
  ('Rajesh', 'rajesh@example.com'), 
  ('Sarvesh', 'sarversh@example.com')
ON CONFLICT (email) DO NOTHING;  -- prevent duplicate seed errors
