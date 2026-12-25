// SQL for the state of file request r in folder d
export const REQUEST_STATUS = `
  CASE
    WHEN d.trashed_at IS NOT NULL THEN 'in_trash'
    WHEN r.closed_at IS NOT NULL THEN 'closed'
    WHEN r.expires_at <= now() THEN 'expired'
    ELSE 'open'
  END`;
