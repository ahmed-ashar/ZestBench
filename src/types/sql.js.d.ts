declare module "sql.js" {
  interface SqlJsConfig {
    locateFile?: (url: string, scriptDirectory: string) => string;
  }

  interface QueryExecResult {
    columns: string[];
    values: Array<Array<number | string | Uint8Array | null>>;
  }

  class Database {
    constructor(data?: ArrayLike<number> | Buffer | null);
    run(sql: string): Database;
    exec(sql: string): QueryExecResult[];
    close(): void;
  }

  interface SqlJsStatic {
    Database: typeof Database;
  }

  function initSqlJs(config?: SqlJsConfig): Promise<SqlJsStatic>;
  export default initSqlJs;
}
