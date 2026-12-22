/**
 * 极简 IndexedDB 封装：单库、单对象仓库（kv），保存整份应用状态。
 *
 * 选 IndexedDB 而不是 localStorage 的原因：
 *  - localStorage 只有 ~5MB，放几张证件照片就满；
 *  - IndexedDB 支持大对象且异步，不会卡住渲染；
 *  - 数据完全留在本机，卸载/清站点数据即清除，天然隐私友好。
 */

const DB_NAME = 'certtrail';
const DB_VERSION = 1;
const STORE = 'kv';

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in globalThis)) {
      reject(new Error('当前浏览器不支持 IndexedDB'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    let blocked=false
    req.onsuccess = () => {
      const db=req.result
      if(blocked){db.close();return}
      const current=dbPromise
      const forget=()=>{if(dbPromise===current)dbPromise=null}
      db.onversionchange=()=>{db.close();forget()}
      db.onclose=forget
      resolve(db)
    };
    req.onerror = () => reject(req.error || new Error('打开数据库失败'));
    req.onblocked = () => {blocked=true;reject(new Error('数据库被其他标签页占用，请关闭其它窗口后重试'))};
  }).catch(err=>{dbPromise=null;throw err});
  return dbPromise;
}

export async function dbGet(key) {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const t = database.transaction(STORE, 'readonly');
    const req = t.objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function dbSet(key, value) {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const t = database.transaction(STORE, 'readwrite');
    t.objectStore(STORE).put(value, key);
    t.oncomplete = () => resolve(true);
    t.onabort = () => reject(t.error || new Error('存储事务已中断'));
    t.onerror = () => reject(t.error || new Error('写入失败'));
  });
}

export async function dbDel(key) {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const t = database.transaction(STORE, 'readwrite');
    t.objectStore(STORE).delete(key);
    t.oncomplete = () => resolve(true);
    t.onabort = () => reject(t.error || new Error('存储事务已中断'));
    t.onerror = () => reject(t.error);
  });
}

export async function dbClear() {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const t = database.transaction(STORE, 'readwrite');
    t.objectStore(STORE).clear();
    t.oncomplete = () => resolve(true);
    t.onabort = () => reject(t.error || new Error('存储事务已中断'));
    t.onerror = () => reject(t.error);
  });
}

/** 估算本站点已用存储（部分浏览器不支持，返回 null） */
export async function estimateStorage() {
  if (!navigator.storage?.estimate) return null;
  try {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    return { usage, quota };
  } catch {
    return null;
  }
}
