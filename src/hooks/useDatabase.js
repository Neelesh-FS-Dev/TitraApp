import { useEffect } from 'react';
import { createTables, initDB } from '../database/db';
export const useDatabase = () => {
  useEffect(() => {
    const init = async () => {
      const db = await initDB();
      await createTables(db);
      console.log('Database initialized');
    };

    init();
  }, []);
};
