import Dexie, { Table } from 'dexie';
import { KeyRecord } from './models/key-record.models';
import { prefixStorageKey } from './utils/store.utils';

/** The name alnitak's database had before it was prefixed. */
export const LEGACY_DB_NAME = 'appDB';

export class AppDB extends Dexie {
  keyRecords!: Table<KeyRecord, number>;

  constructor() {
    super(prefixStorageKey('appDB'));
    this.version(1).stores({
      keyRecords: '++id, timestamp, topicId, lessonId, isCorrect',
    });
  }
}

export const db = new AppDB();
