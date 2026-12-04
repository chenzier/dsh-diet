export function mockStorageDomain() {
  let savedGlobal;
  const savedTables = new Map();
  let open = false;
  let failNextTableWrite = false;
  return {
    failTableWrite() { failNextTableWrite = true; },
    async open(spec) {
      if (open) throw new Error('Domain already open');
      let state = savedGlobal === undefined ? structuredClone(spec.global.initial) : spec.global.schema.parse(structuredClone(savedGlobal));
      const tables = new Map(Object.entries(spec.tables).map(([name, { valueSchema }]) => {
        const saved = savedTables.get(name) ?? new Map();
        savedTables.set(name, saved);
        const records = new Map(Array.from(saved, ([key, record]) => [key, valueSchema.parse(structuredClone(record))]));
        return [name, {
          get: key => records.get(key),
          get size() { return records.size; },
          entries: () => records.entries(),
          async put(key, record) {
            if (failNextTableWrite) {
              failNextTableWrite = false;
              throw new Error('simulated storage failure');
            }
            saved.set(key, structuredClone(record));
            records.set(key, record);
          },
          async delete(key) { saved.delete(key); return records.delete(key); },
        }];
      }));
      open = true;
      return {
        global: { get: () => state, async set(value) { savedGlobal = structuredClone(value); state = value; } },
        table: name => tables.get(name),
        async close() { open = false; },
      };
    },
  };
}
