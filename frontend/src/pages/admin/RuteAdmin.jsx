// Admin BGN: mengelola peserta jaringan berizin (organisasi dan petugas).
import { useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import Profil from '../Profil.jsx';
import { TABS_ADMIN } from '../tabs.js';
import { useMuat, useSesi, useTx } from '../../lib/sesi.jsx';
import { jam } from '../../lib/format.js';
import { AppBar, Chip, Galat, Halaman, Ikon, Overlay, Pesan, Skeleton, TabBar } from '../../components/ui.jsx';
import TxLayar from '../../components/TxLayar.jsx';

const JENIS = [
  { kode: 1, teks: 'SPPG (dapur)' },
  { kode: 2, teks: 'Mitra distribusi (kurir)' },
  { kode: 3, teks: 'Sekolah' },
  { kode: 4, teks: 'Puskesmas' },
];
const NADA_JENIS = { 1: 'warn', 2: 'pend', 3: 'ok', 4: 'bad' };

function LayarTx({ tx, teks, tutup, ulangi, reload }) {
  return (
    <Halaman lebar>
      <TxLayar tx={tx} teks={teks} labelSelesai="Kembali ke daftar"
        onSelesai={() => { tutup(); reload(); }} onKembali={() => { tutup(); reload(); }} onUlang={ulangi} />
    </Halaman>
  );
}

function Organisasi() {
  const { klien, sekarang } = useSesi();
  const { data, loading, error, reload } = useMuat(() => klien.daftarOrganisasi(), []);
  const { tx, jalankan, ulangi, tutup } = useTx();
  const [jenis, setJenis] = useState('');
  const [nama, setNama] = useState('');
  const [galat, setGalat] = useState({});
  const [tinjau, setTinjau] = useState(false);

  if (tx) {
    return <LayarTx tx={tx} tutup={() => { tutup(); setNama(''); setJenis(''); }} ulangi={ulangi} reload={reload}
      teks={{ menunggu: 'Mendaftarkan organisasi…', tercatat: 'Organisasi terdaftar', ditolak: 'Pendaftaran ditolak sistem',
        pesan: (x) => `${nama.trim()} terdaftar sebagai ${JENIS.find((j) => String(j.kode) === jenis)?.teks} dengan ID ${x.event.OrganisasiDidaftarkan?.id}.` }} />;
  }
  const periksa = (e) => {
    e.preventDefault();
    const g = {};
    if (!jenis) g.jenis = 'Pilih jenis organisasi.';
    if (nama.trim().length < 3) g.nama = 'Isi nama organisasi.';
    setGalat(g);
    if (!Object.keys(g).length) setTinjau(true);
  };
  return (
    <Halaman lebar>
      <AppBar judul="Organisasi" eyebrow="Admin BGN · peserta jaringan" />
      <div className="content">
        <Pesan jenis="info" ikon="shield">Hanya organisasi dan petugas yang didaftarkan di sini yang dapat mencatat transaksi. Peran petugas mengikuti jenis organisasinya.</Pesan>
        {loading && !data && <Skeleton n={2} />}
        {error && <Pesan>{error.message}</Pesan>}
        {data && (
          <table className="tabel">
            <thead><tr><th>ID</th><th>Nama</th><th>Jenis</th></tr></thead>
            <tbody>{data.map((o) => <tr key={o.id}><td>{o.id}</td><td><b>{o.nama}</b></td><td><Chip nada={NADA_JENIS[o.jenis]}>{o.jenisTeks}</Chip></td></tr>)}</tbody>
          </table>
        )}
        <form className="card form" onSubmit={periksa} noValidate>
          <h3>Tambah organisasi</h3>
          <div className="field">
            <label htmlFor="jenis">Jenis *</label>
            <select id="jenis" value={jenis} onChange={(e) => setJenis(e.target.value)} aria-invalid={!!galat.jenis || undefined}>
              <option value="">Pilih jenis…</option>
              {JENIS.map((j) => <option key={j.kode} value={j.kode}>{j.teks}</option>)}
            </select>
            {galat.jenis && <Galat>{galat.jenis}</Galat>}
          </div>
          <div className="field">
            <label htmlFor="nama-org">Nama *</label>
            <input id="nama-org" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="SDN Pulo Gebang 06" maxLength={80} aria-invalid={!!galat.nama || undefined} />
            {galat.nama && <Galat>{galat.nama}</Galat>}
          </div>
          <button type="submit" className="btn primary"><Ikon n="plus" />Tinjau organisasi</button>
        </form>
      </div>
      <TabBar items={TABS_ADMIN} />
      {tinjau && (
        <Overlay jenis="dialog" label="Tinjau organisasi">
          <h2>Daftarkan organisasi?</h2>
          <dl className="kv"><dt>Nama</dt><dd>{nama.trim()}</dd><dt>Jenis</dt><dd>{JENIS.find((j) => String(j.kode) === jenis)?.teks}</dd><dt>Waktu</dt><dd>{jam(sekarang())}</dd></dl>
          <div className="row">
            <button type="button" className="btn secondary" onClick={() => setTinjau(false)}>Ubah</button>
            <button type="button" className="btn primary" onClick={() => { setTinjau(false); jalankan((onStatus) => klien.daftarkanOrganisasi(Number(jenis), nama.trim(), { onStatus })); }}>Daftarkan</button>
          </div>
        </Overlay>
      )}
    </Halaman>
  );
}

function Petugas() {
  const { klien, kontrak } = useSesi();
  const { data, loading, error, reload } = useMuat(async () => {
    const [petugas, organisasi, akun] = await Promise.all([klien.daftarPetugas(), klien.daftarOrganisasi(), klien.akunNode().catch(() => [])]);
    return { petugas, organisasi, akun };
  }, []);
  const { tx, jalankan, ulangi, tutup } = useTx();
  const [akun, setAkun] = useState('');
  const [org, setOrg] = useState('');
  const [nama, setNama] = useState('');
  const [galat, setGalat] = useState({});
  const [tanya, setTanya] = useState(null); // { jenis: 'daftar' } | { jenis: 'nonaktif', p }

  if (tx) {
    const nonaktif = tanya?.jenis === 'nonaktif';
    return <LayarTx tx={tx} tutup={() => { tutup(); setTanya(null); setAkun(''); setNama(''); }} ulangi={ulangi} reload={reload}
      teks={nonaktif
        ? { menunggu: 'Menonaktifkan petugas…', tercatat: 'Petugas dinonaktifkan', ditolak: 'Ditolak sistem', pesan: `${tanya.p.nama} tidak dapat lagi mencatat transaksi.` }
        : { menunggu: 'Mendaftarkan petugas…', tercatat: 'Petugas terdaftar', ditolak: 'Pendaftaran ditolak sistem', pesan: `${nama.trim()} sekarang dapat masuk dan mencatat sesuai peran organisasinya.` }} />;
  }

  const terdaftar = new Set((data?.petugas || []).map((p) => p.akun.toLowerCase()));
  const admin = kontrak && data ? null : null;
  void admin;
  const akunBebas = (data?.akun || []).filter((a, i) => i > 0 && !terdaftar.has(a.toLowerCase()));
  const periksa = (e) => {
    e.preventDefault();
    const g = {};
    if (!/^0x[0-9a-fA-F]{40}$/.test(akun.trim())) g.akun = 'Pilih atau isi alamat akun yang valid (0x…).';
    if (!org) g.org = 'Pilih organisasi.';
    if (nama.trim().length < 2) g.nama = 'Isi nama petugas.';
    setGalat(g);
    if (!Object.keys(g).length) setTanya({ jenis: 'daftar' });
  };
  const namaOrg = (id) => data?.organisasi.find((o) => o.id === id)?.nama;

  return (
    <Halaman lebar>
      <AppBar judul="Petugas" eyebrow="Admin BGN · peserta jaringan" />
      <div className="content">
        {loading && !data && <Skeleton n={2} />}
        {error && <Pesan>{error.message}</Pesan>}
        {data && (
          <table className="tabel">
            <thead><tr><th>Nama</th><th>Organisasi</th><th>Akun</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.petugas.map((p) => (
                <tr key={p.akun}>
                  <td><b>{p.nama}</b></td><td>{p.organisasi}<br /><span className="muted" style={{ fontSize: 12.5 }}>{p.peran}</span></td>
                  <td className="mono">{p.akun.slice(0, 8)}…{p.akun.slice(-4)}</td>
                  <td>{p.aktif ? <Chip nada="ok" ikon="check">Aktif</Chip> : <Chip nada="netral">Nonaktif</Chip>}</td>
                  <td>{p.aktif && <button type="button" className="mini" style={{ color: 'var(--bad)' }} onClick={() => setTanya({ jenis: 'nonaktif', p })}>Nonaktifkan</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && (
          <form className="card form" onSubmit={periksa} noValidate>
            <h3>Tambah petugas</h3>
            <div className="field">
              <label htmlFor="akun">Akun *</label>
              <select id="akun" value={akunBebas.includes(akun) ? akun : ''} onChange={(e) => setAkun(e.target.value)}>
                <option value="">Pilih akun dari node…</option>
                {akunBebas.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
              <input aria-label="Atau isi alamat akun" placeholder="atau isi alamat 0x…" value={akun} onChange={(e) => setAkun(e.target.value)} className="mono" aria-invalid={!!galat.akun || undefined} />
              {galat.akun ? <Galat>{galat.akun}</Galat> : <p className="help">Prototype: akun dikelola node Ganache, jadi petugas tidak memerlukan dompet.</p>}
            </div>
            <div className="field">
              <label htmlFor="org">Organisasi *</label>
              <select id="org" value={org} onChange={(e) => setOrg(e.target.value)} aria-invalid={!!galat.org || undefined}>
                <option value="">Pilih organisasi…</option>
                {data.organisasi.map((o) => <option key={o.id} value={o.id}>{o.nama} · {o.jenisTeks}</option>)}
              </select>
              {galat.org && <Galat>{galat.org}</Galat>}
            </div>
            <div className="field">
              <label htmlFor="nama-p">Nama petugas *</label>
              <input id="nama-p" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama lengkap" maxLength={60} aria-invalid={!!galat.nama || undefined} />
              {galat.nama && <Galat>{galat.nama}</Galat>}
            </div>
            <button type="submit" className="btn primary"><Ikon n="plus" />Tinjau petugas</button>
          </form>
        )}
      </div>
      <TabBar items={TABS_ADMIN} />

      {tanya?.jenis === 'daftar' && (
        <Overlay jenis="dialog" label="Tinjau petugas">
          <h2>Daftarkan petugas?</h2>
          <dl className="kv"><dt>Nama</dt><dd>{nama.trim()}</dd><dt>Organisasi</dt><dd>{namaOrg(Number(org))}</dd><dt>Akun</dt><dd className="mono">{akun.trim()}</dd></dl>
          <div className="row">
            <button type="button" className="btn secondary" onClick={() => setTanya(null)}>Ubah</button>
            <button type="button" className="btn primary" onClick={() => jalankan((onStatus) => klien.daftarkanPetugas(akun.trim(), Number(org), nama.trim(), { onStatus }))}>Daftarkan</button>
          </div>
        </Overlay>
      )}
      {tanya?.jenis === 'nonaktif' && (
        <Overlay jenis="dialog" label="Nonaktifkan petugas">
          <h2>Nonaktifkan {tanya.p.nama}?</h2>
          <p className="warn-line" style={{ fontSize: 14 }}>Petugas tidak dapat lagi mencatat transaksi. Riwayat yang sudah tercatat tetap ada.</p>
          <div className="row">
            <button type="button" className="btn secondary" onClick={() => setTanya(null)}>Batal</button>
            <button type="button" className="btn primary" style={{ background: 'var(--bad)' }} onClick={() => jalankan((onStatus) => klien.nonaktifkanPetugas(tanya.p.akun, { onStatus }))}>Nonaktifkan</button>
          </div>
        </Overlay>
      )}
    </Halaman>
  );
}

export default function RuteAdmin() {
  return (
    <Routes>
      <Route index element={<Organisasi />} />
      <Route path="petugas" element={<Petugas />} />
      <Route path="profil" element={<Profil tabs={TABS_ADMIN} lebar />} />
    </Routes>
  );
}
