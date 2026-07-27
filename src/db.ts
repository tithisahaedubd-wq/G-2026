/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as XLSX from 'xlsx';

export interface IdentityRecord {
  id?: number;
  idName: string;
  idType: string;
  idNo: string;
  rate: number;
  extraRate?: number;
  createdAt: number;
  updatedAt: number;
}

export interface TransactionRecord {
  id?: number;
  idName: string;
  idType: string;
  idNo: string;
  date: string;
  profitLoss: 'Profit' | 'Loss';
  profitLossAmount: number;
  rate: number;
  extraRate?: number;
  amount: number;
  extra: string;
  extraAmount: number;
  netAmount: number;
  createdAt: number;
  updatedAt: number;
}

const DB_NAME = 'identity-vault-db';
const DB_VERSION = 3;
const STORE_NAME = 'identities';
const DATA_STORE_NAME = 'transactions';

export function initDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      console.error('IndexedDB error:', event);
      reject(new Error('Failed to open database'));
    };

    request.onsuccess = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: 'id',
          autoIncrement: true,
        });
        store.createIndex('idName', 'idName', { unique: false });
        store.createIndex('idType', 'idType', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(DATA_STORE_NAME)) {
        const store = db.createObjectStore(DATA_STORE_NAME, {
          keyPath: 'id',
          autoIncrement: true,
        });
        store.createIndex('idName', 'idName', { unique: false });
        store.createIndex('date', 'date', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings');
      }
    };
  });
}

export async function getAllIdentities(): Promise<IdentityRecord[]> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      const records = request.result as IdentityRecord[];
      records.sort((a, b) => b.updatedAt - a.updatedAt);
      resolve(records);
    };

    request.onerror = () => {
      reject(new Error('Failed to fetch records'));
    };
  });
}

export async function addIdentity(record: Omit<IdentityRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const now = Date.now();
    const newRecord: IdentityRecord = {
      ...record,
      createdAt: now,
      updatedAt: now,
    };
    const request = store.add(newRecord);

    request.onsuccess = () => {
      resolve(request.result as number);
    };

    request.onerror = () => {
      reject(new Error('Failed to add record'));
    };
  });
}

export async function updateIdentity(record: IdentityRecord): Promise<void> {
  const db = await initDB();
  if (!record.id) {
    throw new Error('ID is required to update a record');
  }
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put({
      ...record,
      updatedAt: Date.now(),
    });

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = () => {
      reject(new Error('Failed to update record'));
    };
  });
}

export async function deleteIdentity(id: number): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = () => {
      reject(new Error('Failed to delete record'));
    };
  });
}

// Transaction data store operations
export async function getAllTransactions(): Promise<TransactionRecord[]> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(DATA_STORE_NAME, 'readonly');
    const store = transaction.objectStore(DATA_STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      const records = request.result as TransactionRecord[];
      records.sort((a, b) => b.updatedAt - a.updatedAt);
      resolve(records);
    };

    request.onerror = () => {
      reject(new Error('Failed to fetch transaction records'));
    };
  });
}

export async function addTransaction(record: Omit<TransactionRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(DATA_STORE_NAME, 'readwrite');
    const store = transaction.objectStore(DATA_STORE_NAME);
    const now = Date.now();
    const newRecord: TransactionRecord = {
      ...record,
      createdAt: now,
      updatedAt: now,
    };
    const request = store.add(newRecord);

    request.onsuccess = () => {
      resolve(request.result as number);
    };

    request.onerror = () => {
      reject(new Error('Failed to add transaction record'));
    };
  });
}

export async function updateTransaction(record: TransactionRecord): Promise<void> {
  const db = await initDB();
  if (!record.id) {
    throw new Error('ID is required to update a transaction record');
  }
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(DATA_STORE_NAME, 'readwrite');
    const store = transaction.objectStore(DATA_STORE_NAME);
    const request = store.put({
      ...record,
      updatedAt: Date.now(),
    });

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = () => {
      reject(new Error('Failed to update transaction record'));
    };
  });
}

export async function deleteTransaction(id: number): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(DATA_STORE_NAME, 'readwrite');
    const store = transaction.objectStore(DATA_STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = () => {
      reject(new Error('Failed to delete transaction record'));
    };
  });
}

export async function getSetting(key: string): Promise<any> {
  const db = await initDB();
  return new Promise((resolve) => {
    try {
      const transaction = db.transaction('settings', 'readonly');
      const store = transaction.objectStore('settings');
      const request = store.get(key);
      request.onsuccess = () => {
        resolve(request.result || null);
      };
      request.onerror = () => {
        resolve(null);
      };
    } catch (e) {
      resolve(null);
    }
  });
}

export async function setSetting(key: string, value: any): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction('settings', 'readwrite');
      const store = transaction.objectStore('settings');
      const request = store.put(value, key);
      request.onsuccess = () => {
        resolve();
      };
      request.onerror = () => {
        reject(new Error('Failed to save setting'));
      };
    } catch (e) {
      reject(e);
    }
  });
}

export async function deleteSetting(key: string): Promise<void> {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction('settings', 'readwrite');
      const store = transaction.objectStore('settings');
      const request = store.delete(key);
      request.onsuccess = () => {
        resolve();
      };
      request.onerror = () => {
        reject(new Error('Failed to delete setting'));
      };
    } catch (e) {
      reject(e);
    }
  });
}

export interface BackupData {
  version: number;
  timestamp: number;
  identities: IdentityRecord[];
  transactions: TransactionRecord[];
  settings: Record<string, any>;
}

export async function exportBackupToExcel(): Promise<Uint8Array> {
  const db = await initDB();
  const identities = await getAllIdentities();
  const transactions = await getAllTransactions();

  const settings: Record<string, any> = {};
  await new Promise<void>((resolve, reject) => {
    try {
      const transaction = db.transaction('settings', 'readonly');
      const store = transaction.objectStore('settings');
      const request = store.openCursor();
      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>).result;
        if (cursor) {
          settings[cursor.primaryKey as string] = cursor.value;
          cursor.continue();
        } else {
          resolve();
        }
      };
      request.onerror = () => {
        reject(new Error('Failed to export settings'));
      };
    } catch (e) {
      reject(e);
    }
  });

  const wb = XLSX.utils.book_new();

  // Define headers for robust structures
  const identitiesHeaders = ['id', 'idName', 'idType', 'idNo', 'rate', 'extraRate', 'createdAt', 'updatedAt'];
  const transactionsHeaders = [
    'id', 'idName', 'idType', 'idNo', 'date', 'profitLoss', 'profitLossAmount',
    'rate', 'extraRate', 'amount', 'extra', 'extraAmount', 'netAmount', 'createdAt', 'updatedAt'
  ];
  const settingsHeaders = ['key', 'value'];
  const metadataHeaders = ['property', 'value'];

  // 1. Identities Sheet
  const wsIdentities = XLSX.utils.json_to_sheet(identities, { header: identitiesHeaders });
  XLSX.utils.book_append_sheet(wb, wsIdentities, 'Identities');

  // 2. Transactions Sheet
  const wsTransactions = XLSX.utils.json_to_sheet(transactions, { header: transactionsHeaders });
  XLSX.utils.book_append_sheet(wb, wsTransactions, 'Transactions');

  // 3. Settings Sheet
  const settingsArray = Object.entries(settings).map(([key, value]) => ({
    key,
    value: typeof value === 'object' ? JSON.stringify(value) : String(value)
  }));
  const wsSettings = XLSX.utils.json_to_sheet(settingsArray, { header: settingsHeaders });
  XLSX.utils.book_append_sheet(wb, wsSettings, 'Settings');

  // 4. Metadata Sheet
  const metadataArray = [
    { property: 'backup_version', value: '1' },
    { property: 'timestamp', value: String(Date.now()) },
    { property: 'exporter', value: 'Identity Vault Cryptographic Terminal' }
  ];
  const wsMetadata = XLSX.utils.json_to_sheet(metadataArray, { header: metadataHeaders });
  XLSX.utils.book_append_sheet(wb, wsMetadata, 'Metadata');

  // Generate binary output
  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Uint8Array(wbout);
}

export async function parseBackupFromExcel(arrayBuffer: ArrayBuffer): Promise<BackupData> {
  const wb = XLSX.read(arrayBuffer, { type: 'array' });

  // 1. Dynamic Sheet Finder
  let identitiesSheetName = wb.SheetNames.find(name => {
    const n = name.toLowerCase();
    return n.includes('identit') || n === 'id' || n === 'ids';
  });

  let transactionsSheetName = wb.SheetNames.find(name => {
    const n = name.toLowerCase();
    return n.includes('transaction') || n.includes('trans') || n.includes('tx') || n.includes('log') || n.includes('history') || n.includes('ledger');
  });

  let settingsSheetName = wb.SheetNames.find(name => {
    const n = name.toLowerCase();
    return n.includes('setting') || n.includes('config') || n.includes('theme');
  });

  let metadataSheetName = wb.SheetNames.find(name => {
    const n = name.toLowerCase();
    return n.includes('meta') || n.includes('prop');
  });

  // Fallbacks: If sheets are not matched by keywords, but there's only 1 or 2 sheets, map them intelligently
  if (wb.SheetNames.length === 1) {
    const singleSheet = wb.SheetNames[0];
    // Check if it looks more like transactions or identities
    const ws = wb.Sheets[singleSheet];
    const rawRows = XLSX.utils.sheet_to_json<any>(ws);
    if (rawRows.length > 0) {
      const firstRowKeys = Object.keys(rawRows[0]).map(k => k.toLowerCase().replace(/[^a-z0-9]/g, ''));
      const hasTxKeys = firstRowKeys.some(k => k.includes('profit') || k.includes('loss') || k.includes('tx') || k.includes('date') || k.includes('net'));
      if (hasTxKeys) {
        if (!transactionsSheetName) transactionsSheetName = singleSheet;
      } else {
        if (!identitiesSheetName) identitiesSheetName = singleSheet;
      }
    } else {
      if (!transactionsSheetName) transactionsSheetName = singleSheet;
    }
  } else if (wb.SheetNames.length === 2) {
    if (!identitiesSheetName && !transactionsSheetName) {
      identitiesSheetName = wb.SheetNames[0];
      transactionsSheetName = wb.SheetNames[1];
    }
  }

  // Helper for field resolution
  const normalizeRow = (row: any): Record<string, any> => {
    const normalized: Record<string, any> = {};
    for (const [key, val] of Object.entries(row)) {
      const k = key.toLowerCase().replace(/[^a-z0-9]/g, '');
      normalized[k] = val;
    }
    return normalized;
  };

  const getField = (normalized: Record<string, any>, options: string[]): any => {
    for (const opt of options) {
      if (normalized[opt] !== undefined && normalized[opt] !== null && normalized[opt] !== '') {
        return normalized[opt];
      }
    }
    return undefined;
  };

  const ID_NAME_OPTS = ['idname', 'identityname', 'name', 'idtitle', 'title', 'nameid', 'merchant'];
  const ID_TYPE_OPTS = ['idtype', 'identitytype', 'type', 'idcategory', 'category'];
  const ID_NO_OPTS = ['idno', 'identityno', 'idnumber', 'identitynumber', 'no', 'number', 'serial'];
  const RATE_OPTS = ['rate', 'exchangerate', 'price', 'unitprice'];
  const EXTRA_RATE_OPTS = ['extrarate', 'extra_rate', 'bonusrate', 'bonus_rate', 'extramultiplyamount', 'extra_multiply_amount', 'multiplyamount', 'multiply_amount'];
  const DATE_OPTS = ['date', 'txdate', 'transactiondate', 'time', 'timestamp'];
  const PL_OPTS = ['profitloss', 'pl', 'type', 'direction', 'status', 'inflowoutflow', 'side'];
  const PL_AMOUNT_OPTS = ['profitlossamount', 'plamount', 'amount', 'value', 'grossamount', 'gross', 'size'];
  const EXTRA_OPTS = ['extra', 'extraremark', 'remark', 'remarks', 'notes', 'note', 'description', 'comments'];
  const EXTRA_AMOUNT_OPTS = ['extraamount', 'extrafee', 'fee', 'charges', 'tax', 'extra_amount'];
  const NET_AMOUNT_OPTS = ['netamount', 'netvalue', 'net', 'payout', 'total'];
  const CREATED_AT_OPTS = ['createdat', 'created', 'datecreated', 'timecreated'];
  const UPDATED_AT_OPTS = ['updatedat', 'updated', 'dateupdated', 'timeupdated'];

  const parseExcelDate = (val: any): string => {
    const todayStr = new Date().toISOString().split('T')[0];
    if (val === undefined || val === null) return todayStr;
    if (val instanceof Date) {
      return val.toISOString().split('T')[0];
    }
    if (typeof val === 'number') {
      const date = new Date(Math.round((val - 25569) * 86400 * 1000));
      if (!isNaN(date.getTime())) {
        return date.toISOString().split('T')[0];
      }
    }
    const str = String(val).trim();
    if (!str) return todayStr;

    if (/^\d{10,13}$/.test(str)) {
      const d = new Date(Number(str));
      if (!isNaN(d.getTime())) {
        return d.toISOString().split('T')[0];
      }
    }

    // Try standard JS date parsing
    const parsedDate = new Date(str);
    if (!isNaN(parsedDate.getTime())) {
      return parsedDate.toISOString().split('T')[0];
    }

    // Direct parsers for common formats that might fail in standard JS Date
    // 1. DD/MM/YYYY or DD-MM-YYYY
    const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (dmyMatch) {
      const day = dmyMatch[1].padStart(2, '0');
      const month = dmyMatch[2].padStart(2, '0');
      const year = dmyMatch[3];
      let d = day;
      let m = month;
      if (Number(month) > 12 && Number(day) <= 12) {
        d = month;
        m = day;
      }
      return `${year}-${m}-${d}`;
    }

    // 2. YYYY/MM/DD
    const ymdMatch = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
    if (ymdMatch) {
      const year = ymdMatch[1];
      const month = ymdMatch[2].padStart(2, '0');
      const day = ymdMatch[3].padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    return todayStr;
  };

  // 2. Parse Metadata
  let version = 1;
  let timestamp = Date.now();
  if (metadataSheetName) {
    const wsMetadata = wb.Sheets[metadataSheetName];
    const metaRows = XLSX.utils.sheet_to_json<any>(wsMetadata);
    const versionRow = metaRows.find(r => {
      const k = String(r.property || r.key || '').toLowerCase();
      return k.includes('version');
    });
    const timestampRow = metaRows.find(r => {
      const k = String(r.property || r.key || '').toLowerCase();
      return k.includes('timestamp') || k.includes('time') || k.includes('date');
    });
    if (versionRow) version = Number(versionRow.value || versionRow.val || 1);
    if (timestampRow) timestamp = Number(timestampRow.value || timestampRow.val || Date.now());
  }

  // 3. Parse Transactions
  const transactions: TransactionRecord[] = [];
  if (transactionsSheetName) {
    const wsTransactions = wb.Sheets[transactionsSheetName];
    const transactionsRaw = XLSX.utils.sheet_to_json<any>(wsTransactions);
    transactionsRaw.forEach((row, i) => {
      const norm = normalizeRow(row);
      
      let idName = String(getField(norm, ID_NAME_OPTS) || '').trim();
      let idType = String(getField(norm, ID_TYPE_OPTS) || 'General').trim();
      let idNo = String(getField(norm, ID_NO_OPTS) || '').trim();

      if (!idName) {
        if (idNo) {
          idName = `Identity ${idNo}`;
        } else {
          idName = `Auto Restore ${i + 1}`;
        }
      }
      if (!idNo) {
        let hash = 0;
        for (let j = 0; j < idName.length; j++) {
          hash = (hash << 5) - hash + idName.charCodeAt(j);
          hash |= 0;
        }
        idNo = `ID-${Math.abs(hash % 100000).toString().padStart(5, '0')}`;
      }

      // Resolve Profit/Loss
      let profitLoss: 'Profit' | 'Loss' = 'Profit';
      const plRaw = String(getField(norm, PL_OPTS) || '').toLowerCase();
      
      const rawPlAmt = getField(norm, PL_AMOUNT_OPTS);
      const rawNetAmt = getField(norm, NET_AMOUNT_OPTS);

      const isNegativeValue = (typeof rawPlAmt === 'number' && rawPlAmt < 0) || 
                              (typeof rawNetAmt === 'number' && rawNetAmt < 0);

      if (isNegativeValue) {
        profitLoss = 'Loss';
      } else if (plRaw) {
        const isLoss = plRaw.includes('loss') || 
                       plRaw.includes('spent') || 
                       plRaw.includes('outflow') || 
                       plRaw.includes('lose') || 
                       plRaw.includes('debit') || 
                       plRaw.includes('dr') || 
                       plRaw.includes('pay') || 
                       plRaw.includes('-') ||
                       plRaw.includes('withdraw');
        if (isLoss) {
          profitLoss = 'Loss';
        }
      }

      // Safe number parsing
      const extra = String(getField(norm, EXTRA_OPTS) || '').trim();
      const extraAmount = Math.max(0, Number(getField(norm, EXTRA_AMOUNT_OPTS) || 0));

      let profitLossAmount = Math.abs(Number(rawPlAmt || 0));
      let netAmount = Math.abs(Number(rawNetAmt !== undefined ? rawNetAmt : 0));
      let rate = Math.abs(Number(getField(norm, RATE_OPTS) || 0));
      let amount = Math.abs(Number(getField(norm, ['amount', 'quantity', 'qty', 'volume']) || 0));

      // Intelligent Math Solver/Recovery for missing values
      if (profitLossAmount === 0 && netAmount > 0) {
        profitLossAmount = Math.max(0, netAmount - extraAmount);
      }
      if (profitLossAmount === 0 && amount > 0 && rate > 0) {
        profitLossAmount = amount * rate;
      }

      if (netAmount === 0) {
        netAmount = profitLossAmount + extraAmount;
      }

      if (rate === 0) {
        if (amount > 0) {
          rate = profitLossAmount / amount;
        }
        if (rate === 0) {
          rate = 1.0;
        }
      }

      if (amount === 0) {
        if (rate > 0) {
          amount = profitLossAmount / rate;
        }
        if (amount === 0) {
          amount = 1.0;
        }
      }

      const createdAt = Number(getField(norm, CREATED_AT_OPTS) || Date.now());
      const updatedAt = Number(getField(norm, UPDATED_AT_OPTS) || Date.now());
      let extraRate = Number(getField(norm, EXTRA_RATE_OPTS) || 1);
      if (extraRate <= 0) {
        extraRate = 1;
      }

      transactions.push({
        id: norm.id !== undefined && norm.id !== '' && !isNaN(Number(norm.id)) ? Number(norm.id) : undefined,
        idName,
        idType,
        idNo,
        date: parseExcelDate(getField(norm, DATE_OPTS)),
        profitLoss,
        profitLossAmount,
        rate,
        extraRate,
        amount,
        extra,
        extraAmount,
        netAmount,
        createdAt,
        updatedAt
      });
    });
  }

  // 4. Parse Identities
  const identities: IdentityRecord[] = [];
  const parsedIdentityNames = new Set<string>();

  if (identitiesSheetName) {
    const wsIdentities = wb.Sheets[identitiesSheetName];
    const identitiesRaw = XLSX.utils.sheet_to_json<any>(wsIdentities);
    identitiesRaw.forEach((row, i) => {
      const norm = normalizeRow(row);
      
      let idName = String(getField(norm, ID_NAME_OPTS) || '').trim();
      let idType = String(getField(norm, ID_TYPE_OPTS) || 'General').trim();
      let idNo = String(getField(norm, ID_NO_OPTS) || '').trim();

      if (!idName) {
        if (idNo) {
          idName = `Identity ${idNo}`;
        } else {
          return; // Skip invalid row completely
        }
      }

      if (!idNo) {
        let hash = 0;
        for (let j = 0; j < idName.length; j++) {
          hash = (hash << 5) - hash + idName.charCodeAt(j);
          hash |= 0;
        }
        idNo = `ID-${Math.abs(hash % 100000).toString().padStart(5, '0')}`;
      }

      const rate = Number(getField(norm, RATE_OPTS) || 1.0);
      const extraRate = Number(getField(norm, EXTRA_RATE_OPTS) || 0.0);
      const createdAt = Number(getField(norm, CREATED_AT_OPTS) || Date.now());
      const updatedAt = Number(getField(norm, UPDATED_AT_OPTS) || Date.now());

      identities.push({
        id: norm.id !== undefined && norm.id !== '' && !isNaN(Number(norm.id)) ? Number(norm.id) : undefined,
        idName,
        idType,
        idNo,
        rate,
        extraRate,
        createdAt,
        updatedAt
      });
      parsedIdentityNames.add(idName.toLowerCase());
    });
  }

  // 5. Intelligent Recovery: If we have transaction records referencing identities that are NOT in the identities table,
  // we auto-derive and restore those identities dynamically!
  transactions.forEach(t => {
    const lowerName = t.idName.toLowerCase();
    if (!parsedIdentityNames.has(lowerName)) {
      parsedIdentityNames.add(lowerName);
      identities.push({
        idName: t.idName,
        idType: t.idType || 'General',
        idNo: t.idNo || `AUTO-${Math.floor(1000 + Math.random() * 9000)}`,
        rate: t.rate || 1.0,
        createdAt: t.createdAt || Date.now(),
        updatedAt: t.updatedAt || Date.now()
      });
    }
  });

  // 6. Parse Settings
  const settings: Record<string, any> = {};
  if (settingsSheetName) {
    const wsSettings = wb.Sheets[settingsSheetName];
    const settingsRaw = XLSX.utils.sheet_to_json<any>(wsSettings);
    for (const row of settingsRaw) {
      const norm = normalizeRow(row);
      const key = String(norm.key || getField(norm, ['settingkey', 'setting', 'property']) || '');
      if (key) {
        let val = row.value || row.val || getField(norm, ['settingvalue', 'val']);
        if (typeof val === 'string') {
          try {
            val = JSON.parse(val);
          } catch (e) {
            // Keep as string
          }
        }
        settings[key] = val;
      }
    }
  }

  return {
    version,
    timestamp,
    identities,
    transactions,
    settings
  };
}

export async function restoreBackup(backup: BackupData): Promise<void> {
  const db = await initDB();

  if (!backup || typeof backup !== 'object') {
    throw new Error('Invalid backup file');
  }
  if (!Array.isArray(backup.identities) || !Array.isArray(backup.transactions)) {
    throw new Error('Backup file does not contain valid identities or transactions lists');
  }

  // Use a transaction across all 3 stores to restore
  const transaction = db.transaction(['identities', 'transactions', 'settings'], 'readwrite');

  const identitiesStore = transaction.objectStore('identities');
  const transactionsStore = transaction.objectStore('transactions');
  const settingsStore = transaction.objectStore('settings');

  // Clear existing data
  identitiesStore.clear();
  transactionsStore.clear();
  settingsStore.clear();

  // Restore identities
  for (const item of backup.identities) {
    const toPut = { ...item };
    if (toPut.id === undefined || toPut.id === null || isNaN(toPut.id)) {
      delete toPut.id;
    }
    identitiesStore.put(toPut);
  }

  // Restore transactions
  for (const item of backup.transactions) {
    const toPut = { ...item };
    if (toPut.id === undefined || toPut.id === null || isNaN(toPut.id)) {
      delete toPut.id;
    }
    transactionsStore.put(toPut);
  }

  // Restore settings
  if (backup.settings && typeof backup.settings === 'object') {
    for (const [key, val] of Object.entries(backup.settings)) {
      settingsStore.put(val, key);
    }
  }

  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => {
      resolve();
    };
    transaction.onerror = (e) => {
      console.error('Restore transaction error:', e);
      reject(new Error('Failed to complete restore transaction'));
    };
  });
}

