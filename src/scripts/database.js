const DB_NAME = 'story-app';
const DB_VERSION = 7;

const idb = (() => {
    function promisifyRequest(request) {
        return new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    function createStore(db, storeName) {
        return {
            get(key) {
                const tx = db.transaction(storeName, 'readonly');
                return promisifyRequest(tx.objectStore(storeName).get(key));
            },
            getAll() {
                const tx = db.transaction(storeName, 'readonly');
                return promisifyRequest(tx.objectStore(storeName).getAll());
            },
            add(value) {
                const tx = db.transaction(storeName, 'readwrite');
                return promisifyRequest(tx.objectStore(storeName).add(value));
            },
            put(value) {
                const tx = db.transaction(storeName, 'readwrite');
                return promisifyRequest(tx.objectStore(storeName).put(value));
            },
            delete(key) {
                const tx = db.transaction(storeName, 'readwrite');
                return promisifyRequest(tx.objectStore(storeName).delete(key));
            },
        };
    }

    async function openDB(name, version, { upgrade } = {}) {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(name, version);

            request.onupgradeneeded = (event) => {
                const db = request.result;
                upgrade?.(db, event.oldVersion, event.newVersion, request.transaction);
            };

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    return { openDB, createStore };
})();

let dbInstance = null;

async function getDB() {
    if (dbInstance) return dbInstance;

    try {
        const db = await idb.openDB(DB_NAME, DB_VERSION, {
            upgrade(db, oldVersion) {
                if (!db.objectStoreNames.contains('pending-stories')) {
                    db.createObjectStore('pending-stories', { keyPath: 'id', autoIncrement: true });
                    console.log(`✅ Object store "pending-stories" dibuat pada upgrade dari versi ${oldVersion}`);
                }
                if (!db.objectStoreNames.contains('saved-stories')) {
                    db.createObjectStore('saved-stories', { keyPath: 'id' });
                    console.log(`✅ Object store "saved-stories" dibuat pada upgrade dari versi ${oldVersion}`);
                }
            },
        });

        dbInstance = db;
        return dbInstance;
    } catch (err) {
        console.error('❌ Gagal buka database:', err);
        throw err;
    }
}

const Database = {
    async putPendingStory(story) {
        const db = await getDB();
        return idb.createStore(db, 'pending-stories').put(story);
    },
    async getAllPendingStories() {
        const db = await getDB();
        return idb.createStore(db, 'pending-stories').getAll();
    },
    async removePendingStory(id) {
        const db = await getDB();
        return idb.createStore(db, 'pending-stories').delete(id);
    },
    async putSavedStory(story) {
        const db = await getDB();
        return idb.createStore(db, 'saved-stories').put(story);
    },
    async getAllSavedStories() {
        const db = await getDB();
        return idb.createStore(db, 'saved-stories').getAll();
    },
    async getSavedStory(id) {
        const db = await getDB();
        return idb.createStore(db, 'saved-stories').get(id);
    },
    async removeSavedStory(id) {
        const db = await getDB();
        return idb.createStore(db, 'saved-stories').delete(id);
    },
};

export default Database;
