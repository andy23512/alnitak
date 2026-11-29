import Dexie from 'dexie';
import { AppDB, db, LEGACY_DB_NAME } from './db';
import { KeyRecord } from './models/key-record.models';

function isSameRecord(a: KeyRecord | undefined, b: KeyRecord): boolean {
  return (
    !!a &&
    a.timestamp === b.timestamp &&
    a.topicId === b.topicId &&
    a.lessonId === b.lessonId &&
    a.targetKey === b.targetKey &&
    a.inputKey === b.inputKey &&
    a.combo === b.combo
  );
}

/**
 * Moves the key records saved in the old, unprefixed `appDB` into the
 * prefixed database, then deletes the old one. Does nothing when there is no
 * old database.
 *
 * The copy is one transaction, so it either happens completely or not at all,
 * and the old database is only deleted after it succeeded. Records that are
 * already in the new database (same id and content) are not copied again, so
 * running it again after an interruption (copied, but not yet deleted) does
 * not create duplicates.
 *
 * Returns how many records were moved.
 */
export async function migrateLegacyDatabase(
  target: AppDB = db,
  legacyName: string = LEGACY_DB_NAME,
): Promise<number> {
  if (!(await Dexie.exists(legacyName))) {
    return 0;
  }

  // No version given: Dexie opens the database with the schema it already has.
  const legacy = new Dexie(legacyName);
  let records: KeyRecord[] = [];
  try {
    await legacy.open();
    if (legacy.tables.some((table) => table.name === 'keyRecords')) {
      records = await legacy.table<KeyRecord>('keyRecords').toArray();
    }
  } finally {
    legacy.close();
  }

  if (records.length > 0) {
    await target.transaction('rw', target.keyRecords, async () => {
      if ((await target.keyRecords.count()) === 0) {
        await target.keyRecords.bulkPut(records);
        return;
      }
      // The new database already has records. Skip the ones that were
      // already copied (same id, same content), add the rest with new ids.
      const existing = await target.keyRecords.bulkGet(
        records.map((record) => record.id as number),
      );
      const pending = records.filter(
        (record, i) => !isSameRecord(existing[i], record),
      );
      await target.keyRecords.bulkAdd(
        pending.map(({ id: _id, ...record }) => record),
      );
    });
  }

  await Dexie.delete(legacyName);
  return records.length;
}
