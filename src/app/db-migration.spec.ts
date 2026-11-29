import Dexie from 'dexie';
import { AppDB, LEGACY_DB_NAME } from './db';
import { migrateLegacyDatabase } from './db-migration';

function record(topicId: string, id?: number) {
  return {
    ...(id === undefined ? {} : { id }),
    timestamp: 1,
    topicId,
    lessonId: 'l',
    targetKey: 'a',
    inputKey: 'a',
    isCorrect: true,
    intervalToPreviousCorrectKey: null,
    cpm: null,
    combo: 1,
  };
}

async function createLegacyDb(records: ReturnType<typeof record>[]) {
  const legacy = new Dexie(LEGACY_DB_NAME);
  legacy.version(1).stores({
    keyRecords: '++id, timestamp, topicId, lessonId, isCorrect',
  });
  await legacy.table('keyRecords').bulkAdd(records);
  legacy.close();
}

describe('migrateLegacyDatabase', () => {
  let target: AppDB;

  beforeEach(async () => {
    await Dexie.delete(LEGACY_DB_NAME);
    await new AppDB().delete();
    target = new AppDB();
  });

  afterEach(async () => {
    target.close();
    await new AppDB().delete();
    await Dexie.delete(LEGACY_DB_NAME);
  });

  it('does nothing when there is no old database', async () => {
    expect(await migrateLegacyDatabase(target)).toBe(0);
    expect(await target.keyRecords.count()).toBe(0);
    expect(await Dexie.exists(LEGACY_DB_NAME)).toBeFalse();
  });

  it('copies the records, keeps their ids, and deletes the old database', async () => {
    await createLegacyDb([record('a'), record('b'), record('c')]);

    expect(await migrateLegacyDatabase(target)).toBe(3);

    const moved = await target.keyRecords.orderBy('id').toArray();
    expect(moved.map((r) => [r.id, r.topicId])).toEqual([
      [1, 'a'],
      [2, 'b'],
      [3, 'c'],
    ]);
    expect(await Dexie.exists(LEGACY_DB_NAME)).toBeFalse();
  });

  it('keeps counting ids from the copied records', async () => {
    await createLegacyDb([record('a'), record('b')]);
    await migrateLegacyDatabase(target);

    const id = await target.keyRecords.add(record('new') as never);

    expect(id).toBe(3);
  });

  it('does not duplicate records when the copy is run again before the old database was deleted', async () => {
    await createLegacyDb([record('a'), record('b')]);
    await migrateLegacyDatabase(target);
    await createLegacyDb([record('a'), record('b')]);

    await migrateLegacyDatabase(target);

    expect(await target.keyRecords.count()).toBe(2);
  });

  it('adds the old records after the ones already in the new database', async () => {
    await target.keyRecords.add(record('existing') as never);
    await createLegacyDb([record('a'), record('b')]);

    await migrateLegacyDatabase(target);

    expect(
      (await target.keyRecords.orderBy('id').toArray()).map((r) => r.topicId),
    ).toEqual(['existing', 'a', 'b']);
  });

  it('removes an old database that has no records', async () => {
    await createLegacyDb([]);

    expect(await migrateLegacyDatabase(target)).toBe(0);
    expect(await Dexie.exists(LEGACY_DB_NAME)).toBeFalse();
  });

  it('keeps the old database when copying fails', async () => {
    await createLegacyDb([record('a')]);
    spyOn(target.keyRecords, 'bulkPut').and.rejectWith(new Error('boom'));

    await expectAsync(migrateLegacyDatabase(target)).toBeRejected();

    expect(await Dexie.exists(LEGACY_DB_NAME)).toBeTrue();
  });
});
