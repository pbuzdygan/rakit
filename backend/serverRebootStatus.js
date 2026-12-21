export const resultTimeSql = "COALESCE(datetime(?, 'subsec'), datetime('now', 'subsec'))";

export const saveRebootResult = (db, serverId, result, finishedAt) => db.prepare(`
  INSERT INTO server_update_status(server_id, reboot_required, check_result, last_reboot_at)
  SELECT id, ?, 'stale', ${resultTimeSql} FROM servers WHERE id=?
  ON CONFLICT(server_id) DO UPDATE SET
    reboot_required=CASE
      WHEN MAX(COALESCE(julianday(checked_at), 0), COALESCE(julianday(last_update_at), 0)) > julianday(excluded.last_reboot_at)
      THEN reboot_required ELSE excluded.reboot_required END,
    check_result=CASE
      WHEN julianday(checked_at) > julianday(excluded.last_reboot_at)
      THEN check_result ELSE 'stale' END,
    last_reboot_at=excluded.last_reboot_at
  WHERE last_reboot_at IS NULL OR julianday(last_reboot_at) <= julianday(excluded.last_reboot_at)
`).run(result?.rebootRequired === true ? 1 : 0, finishedAt, serverId);
