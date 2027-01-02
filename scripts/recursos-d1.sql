-- Base de datos D1 «psq-recursos» (Cloudflare): recursos que añade la gente en psqaldia.com/recursos.
-- Enlazada al proyecto de Pages «psqaldia» con el nombre RECURSOS_DB; la usa functions/api/recursos.js.
-- Ocultar un recurso a mano: UPDATE recursos SET oculto = 1 WHERE id = …;
CREATE TABLE IF NOT EXISTS recursos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL, clave TEXT NOT NULL, area TEXT NOT NULL, direccion TEXT NOT NULL,
  telefono TEXT NOT NULL, web TEXT NOT NULL, lat REAL NOT NULL, lon REAL NOT NULL,
  categoria TEXT NOT NULL, descripcion TEXT NOT NULL,
  origen TEXT NOT NULL, creado TEXT NOT NULL DEFAULT (datetime('now')), oculto INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS recursos_creado ON recursos (creado);
CREATE INDEX IF NOT EXISTS recursos_clave ON recursos (clave);
CREATE TABLE IF NOT EXISTS avisos (
  recurso INTEGER NOT NULL, origen TEXT NOT NULL, creado TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (recurso, origen)
);
-- Valor aleatorio para no guardar nunca la IP, solo una huella irreconocible
CREATE TABLE IF NOT EXISTS ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL);
INSERT OR IGNORE INTO ajustes VALUES ('sal', lower(hex(randomblob(32))));
