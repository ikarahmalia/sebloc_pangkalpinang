import { Database, FolderGit2, Layers, MapPin, ShieldCheck, Terminal } from 'lucide-react';

export function GuideView() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F2937]">
          Panduan Integrasi Laragon, phpMyAdmin & Visual Studio Code
        </h1>
        <p className="text-sm sm:text-base text-[#4B5563] max-w-3xl">
          Dokumentasi teknis arsitektur terpisah SELBOC (`frontend` dan `backend`), hasil audit skema MySQL 8.4.3 (`sebloc`), serta langkah menjalankan dua server secara bersamaan.
        </p>
      </header>

      {/* Audit Database Summary */}
      <section className="bg-white rounded-2xl border border-[#FDE68A] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Database className="w-5 h-5 text-[#F97316]" />
          <h2 className="font-display text-lg font-bold text-[#1F2937]">
            01. Audit Skema Database MySQL 8.4.3 (`sebloc`)
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-4 text-sm text-[#4B5563]">
          <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FEF3C7] space-y-1.5">
            <div className="font-semibold text-[#1F2937]">Relasi 7 Tabel & Foreign Key</div>
            <p className="text-xs leading-relaxed">
              Seluruh tabel (`users`, `seblak_places`, `seblak_categories`, `place_categories`, `seblak_menus`, `place_reviews`, `favorites`) sudah memiliki Primary Key, Foreign Key `ON DELETE CASCADE`, dan `SPATIAL KEY idx_location` pada kolom `location`.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FEF3C7] space-y-1.5">
            <div className="font-semibold text-[#1F2937]">Upgrade Aman Tabel `users` & Validasi</div>
            <p className="text-xs leading-relaxed">
              Skrip <code className="font-mono-num text-[#EA580C]">backend/sql/01_alter_sebloc_safe.sql</code> menambahkan kolom unik <code className="font-mono-num">phone_number</code>, mengubah <code className="font-mono-num">email</code> menjadi opsional (<code className="font-mono-num">NULL</code>), dan menambahkan <code className="font-mono-num">CHECK (rating BETWEEN 1 AND 5)</code>.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FEF3C7] space-y-1.5">
            <div className="font-semibold text-[#1F2937]">Urutan Koordinat SRID 4326 MySQL 8.4.3</div>
            <p className="text-xs leading-relaxed">
              MySQL 8.4.3 EPSG:4326 memakai urutan <code className="font-mono-num">POINT(latitude longitude)</code>. Semua query insert/update menggunakan <code className="font-mono-num">ST_GeomFromText('POINT(-2.1264 106.1038)', 4326)</code> dan kalkulasi jarak memakai <code className="font-mono-num">ST_Distance_Sphere</code>.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FEF3C7] space-y-1.5">
            <div className="font-semibold text-[#1F2937]">Data Awal 16 UMKM Pangkalpinang</div>
            <p className="text-xs leading-relaxed">
              Skrip <code className="font-mono-num text-[#EA580C]">backend/sql/02_seed_sebloc.sql</code> dan <code className="font-mono-num text-[#EA580C]">sebloc_complete.sql</code> mengisi 16 tempat seblak, 6 kategori, 33 menu, ulasan, favorit, serta akun Admin & Pengguna.
            </p>
          </div>
        </div>
      </section>

      {/* Laragon & phpMyAdmin Steps */}
      <section className="bg-white rounded-2xl border border-[#FDE68A] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Layers className="w-5 h-5 text-[#F97316]" />
          <h2 className="font-display text-lg font-bold text-[#1F2937]">
            02. Langkah Impor di Laragon & phpMyAdmin
          </h2>
        </div>
        <ol className="list-decimal list-inside space-y-2 text-sm text-[#4B5563]">
          <li>Buka <strong>Laragon</strong> lalu klik <strong>Start All</strong> (pastikan MySQL 8.4.3 berjalan di port <code className="font-mono-num">3306</code>).</li>
          <li>Buka <strong>phpMyAdmin</strong> (<code className="font-mono-num">http://localhost/phpmyadmin</code>).</li>
          <li>Jika database belum dibuat, klik tab <strong>Import</strong> dan pilih file <code className="font-mono-num text-[#EA580C]">backend/sql/sebloc_complete.sql</code>.</li>
          <li>Jika database <code className="font-mono-num">sebloc</code> sudah ada, pilih database tersebut lalu jalankan <code className="font-mono-num text-[#EA580C]">01_alter_sebloc_safe.sql</code> diikuti <code className="font-mono-num text-[#EA580C]">02_seed_sebloc.sql</code>.</li>
        </ol>
      </section>

      {/* Dual Terminal VS Code */}
      <section className="bg-white rounded-2xl border border-[#FDE68A] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Terminal className="w-5 h-5 text-[#F97316]" />
          <h2 className="font-display text-lg font-bold text-[#1F2937]">
            03. Menjalankan Dua Aplikasi Terpisah di Visual Studio Code
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#1F2937] text-[#FFFBEB] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#FDBA74]">
              <FolderGit2 className="w-4 h-4" />
              <span>Terminal 1 — Back-end (Port 5000)</span>
            </div>
            <pre className="text-xs font-mono-num overflow-x-auto leading-relaxed">
{`cd backend
cp .env.example .env
npm install
npm run dev`}
            </pre>
          </div>

          <div className="rounded-xl bg-[#1F2937] text-[#FFFBEB] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#FDBA74]">
              <MapPin className="w-4 h-4" />
              <span>Terminal 2 — Front-end (Port 5173)</span>
            </div>
            <pre className="text-xs font-mono-num overflow-x-auto leading-relaxed">
{`cd frontend
cp .env.example .env
npm install
npm run dev`}
            </pre>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] flex items-start gap-3 text-xs text-[#4B5563]">
          <ShieldCheck className="w-5 h-5 text-[#DC2626] shrink-0" />
          <div className="space-y-1">
            <div className="font-semibold text-[#1F2937]">Akun Default Seeder</div>
            <div>
              Admin: No. HP <code className="font-mono-num font-semibold">081271000001</code> · Password <code className="font-mono-num font-semibold">AdminSelboc2026!</code>
            </div>
            <div>
              Pengguna: No. HP <code className="font-mono-num font-semibold">081271000002</code> · Password <code className="font-mono-num font-semibold">UserSelboc2026!</code>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
