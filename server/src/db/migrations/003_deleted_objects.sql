-- Objects waiting to be removed from storage. The trigger also covers files that
-- are deleted through their folder or owner, and the row is only saved if the
-- delete itself is, so no object is lost or removed too early.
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
