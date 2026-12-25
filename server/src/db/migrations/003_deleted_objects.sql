-- Files to remove from storage, saved in the same transaction as the delete
CREATE TABLE deleted_objects (
  s3_key TEXT PRIMARY KEY,
  queued_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE FUNCTION queue_deleted_object() RETURNS trigger AS $$
BEGIN
  INSERT INTO deleted_objects (s3_key) VALUES (OLD.s3_key)
  ON CONFLICT DO NOTHING;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER files_queue_deleted_object
AFTER DELETE ON files
FOR EACH ROW EXECUTE FUNCTION queue_deleted_object();
