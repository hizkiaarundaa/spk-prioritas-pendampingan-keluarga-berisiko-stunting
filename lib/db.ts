import { DatabaseSync } from "node:sqlite"
import { mkdirSync } from "node:fs"
import path from "node:path"
import seedData from "@/data/seed.json"
import type { Keluarga, Pendampingan } from "./types"

const DB_DIR = path.join(process.cwd(), "data")
const DB_PATH = path.join(DB_DIR, "sipenting.db")

type SeedRow = Omit<Keluarga, "id"> & { id: number }

declare global {
	// eslint-disable-next-line no-var
	var __sipentingDb: DatabaseSync | undefined
}

function createDb(): DatabaseSync {
	mkdirSync(DB_DIR, { recursive: true })
	const db = new DatabaseSync(DB_PATH)

	db.exec(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS keluarga (
      id INTEGER PRIMARY KEY,
      desa TEXT NOT NULL,
      rt TEXT NOT NULL,
      dusun TEXT NOT NULL,
      no INTEGER NOT NULL,
      kki TEXT NOT NULL,
      kepala TEXT NOT NULL,
      istri TEXT,
      anak023 TEXT NOT NULL,
      anak2459 TEXT NOT NULL,
      pus TEXT NOT NULL,
      pusHamil TEXT NOT NULL,
      air TEXT NOT NULL,
      jamban TEXT NOT NULL,
      muda TEXT NOT NULL,
      tua TEXT NOT NULL,
      dekat TEXT NOT NULL,
      banyak TEXT NOT NULL,
      bukanKb TEXT NOT NULL,
      kategori TEXT NOT NULL,
      peringkat TEXT NOT NULL,
      pendampingan TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pendampingan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      keluargaId INTEGER NOT NULL,
      tanggal TEXT NOT NULL,
      jenis TEXT NOT NULL,
      petugas TEXT NOT NULL,
      catatan TEXT DEFAULT '',
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
  `)

	const count = db.prepare("SELECT COUNT(*) AS c FROM keluarga").get() as {
		c: number
	}

	if (count.c === 0) {
		const insert = db.prepare(`
      INSERT INTO keluarga (
        id, desa, rt, dusun, no, kki, kepala, istri,
        anak023, anak2459, pus, pusHamil, air, jamban, muda, tua,
        dekat, banyak, bukanKb, kategori, peringkat, pendampingan
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

		db.exec("BEGIN")
		try {
			for (const r of seedData as SeedRow[]) {
				insert.run(
					r.id,
					r.desa,
					r.rt,
					r.dusun,
					r.no,
					r.kki,
					r.kepala,
					r.istri ?? "",
					r.anak023,
					r.anak2459,
					r.pus,
					r.pusHamil,
					r.air,
					r.jamban,
					r.muda,
					r.tua,
					r.dekat,
					r.banyak,
					r.bukanKb,
					r.kategori,
					r.peringkat,
					r.pendampingan
				)
			}
			db.exec("COMMIT")
		} catch (err) {
			db.exec("ROLLBACK")
			throw err
		}
	}

	return db
}

export function getDb(): DatabaseSync {
	if (!globalThis.__sipentingDb) {
		globalThis.__sipentingDb = createDb()
	}
	return globalThis.__sipentingDb
}

const KELUARGA_COLUMNS = `
  id, desa, rt, dusun, no, kki, kepala, istri,
  anak023, anak2459, pus, pusHamil, air, jamban, muda, tua,
  dekat, banyak, bukanKb, kategori, peringkat, pendampingan
`

export function getAllKeluarga(): Keluarga[] {
	return getDb().prepare(`SELECT ${KELUARGA_COLUMNS} FROM keluarga ORDER BY id`).all() as unknown as Keluarga[]
}

export function getKeluargaById(id: number): Keluarga | null {
	const row = getDb().prepare(`SELECT ${KELUARGA_COLUMNS} FROM keluarga WHERE id = ?`).get(id) as unknown as
		| Keluarga
		| undefined
	return row ?? null
}

export function getPendampingan(): Pendampingan[] {
	return getDb()
		.prepare(
			`SELECT p.id, p.keluargaId, p.tanggal, p.jenis, p.petugas, p.catatan,
              p.createdAt, k.kepala, k.desa, k.rt
       FROM pendampingan p
       LEFT JOIN keluarga k ON k.id = p.keluargaId
       ORDER BY p.tanggal DESC, p.id DESC`
		)
		.all() as unknown as Pendampingan[]
}

export function addPendampingan(input: {
	keluargaId: number
	tanggal: string
	jenis: string
	petugas: string
	catatan?: string
}): number {
	const result = getDb()
		.prepare(
			`INSERT INTO pendampingan (keluargaId, tanggal, jenis, petugas, catatan)
       VALUES (?, ?, ?, ?, ?)`
		)
		.run(input.keluargaId, input.tanggal, input.jenis, input.petugas, input.catatan ?? "")
	return Number(result.lastInsertRowid)
}

export function getKeluargaSudahDidampingi(): Set<number> {
	const rows = getDb().prepare("SELECT DISTINCT keluargaId FROM pendampingan").all() as unknown as {
		keluargaId: number
	}[]
	return new Set(rows.map((r) => r.keluargaId))
}
