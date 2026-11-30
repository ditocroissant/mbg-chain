// Pantau batch untuk pengawas BGN / Dinkes (UC-09, UC-11): hanya membaca blockchain, tanpa login.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMuat, useSesi } from '../../lib/sesi.jsx';
import { berandaUntuk, durasi, jam, tanggal } from '../../lib/format.js';
import { AppBar, ChipBatch, Halaman, Kosong, Pesan, Skeleton, useKelayakan } from '../../components/ui.jsx';

const FILTER = [
  { kode: 'risiko', teks: 'Berisiko' },
  { kode: 'jalan', teks: 'Berjalan' },
  { kode: 'selesai', teks: 'Selesai' },
  { kode: 'semua', teks: 'Semua' },
];

export default function Pantau() {
  const { klien, profil, sekarang, detak } = useSesi();
  const nilaiK = useKelayakan();
  const { data, loading, error, reload } = useMuat(() => klien.semuaBatch(), []);
  useEffect(() => { if (detak && detak % 2 === 0) reload(true); }, [detak]); // segarkan tiap 30 detik
  const [filter, setFilter] = useState('risiko');

  const now = sekarang();
  const semua = (data || []).map((b) => ({ b, k: nilaiK(b) })).sort((p, q) => (p.k.batas || 9e12) - (q.k.batas || 9e12));
  const jalan = semua.filter((x) => x.b.status >= 1 && x.b.status <= 3);
  const berisiko = jalan.filter((x) => x.k.kode >= 2);
  const lewat = jalan.filter((x) => x.k.kode === 3);
  const selesai = semua.filter((x) => x.b.status >= 4);
  const ditolak = selesai.filter((x) => x.b.status === 5);
  const insiden = semua.reduce((n, x) => n + x.b.jumlahInsiden, 0);
  const tampil = { risiko: berisiko, jalan, selesai, semua }[filter];

  const keterangan = ({ b, k }) => {
    if (b.status >= 4) return b.status === 4 ? `${b.porsiSelesai} porsi disajikan ${jam(b.riwayat.at(-1)?.waktu)}` : `Ditolak: ${b.alasanTolak}`;
    if (!b.waktuMasak) return 'Belum dimasak';
    return k.kode === 3 ? `Lewat ${durasi(k.lewat)}` : `Sisa ${durasi(k.sisa)} · batas ${jam(k.batas)}`;
  };

  return (
    <Halaman lebar>
      <AppBar judul="Pantau batch" eyebrow="Pengawas BGN / Dinkes" kembali={profil ? berandaUntuk(profil) : '/masuk'} />
      <div className="content">
        <div className="date">{tanggal(now)} · pukul {jam(now)} · data langsung dari blockchain</div>
        <div className="stats" role="list">
          <div className="stat pend" role="listitem"><b>{jalan.length}</b><span>Batch berjalan</span></div>
          <div className="stat warn" role="listitem"><b>{berisiko.length - lewat.length}</b><span>Mendekati batas</span></div>
          <div className="stat bad" role="listitem"><b>{lewat.length}</b><span>Lewat batas, belum ditolak</span></div>
          <div className="stat ok" role="listitem"><b>{selesai.length - ditolak.length}</b><span>Disajikan</span></div>
          <div className="stat" role="listitem"><b>{ditolak.length}</b><span>Ditolak sekolah</span></div>
          <div className="stat" role="listitem"><b>{insiden}</b><span>Laporan insiden</span></div>
        </div>
        {lewat.length > 0 && (
          <Pesan>{lewat.length} batch sudah lewat batas 4 jam tetapi belum ditolak sekolah. Hubungi sekolah tujuan agar batch tidak disajikan.</Pesan>
        )}
        <div className="seg" role="group" aria-label="Saring batch">
          {FILTER.map((f) => (
            <button key={f.kode} type="button" aria-pressed={filter === f.kode} onClick={() => setFilter(f.kode)}>
              {f.teks} ({{ risiko: berisiko, jalan, selesai, semua }[f.kode].length})
            </button>
          ))}
        </div>
        {loading && !data && <Skeleton n={3} teks="Membaca semua batch dari blockchain…" />}
        {error && <Pesan>{error.message}</Pesan>}
        {data && (tampil.length ? (
          <div className="tabel-wrap">
            <table className="tabel">
              <thead><tr><th>Batch</th><th>Sekolah</th><th>Dapur</th><th>Status</th><th>Waktu</th><th>Insiden</th></tr></thead>
              <tbody>
                {tampil.map((x) => (
                  <tr key={x.b.id}>
                    <td><Link to={`/verifikasi/${x.b.kode}`}><b>{x.b.kode}</b></Link></td>
                    <td>{x.b.sekolah}</td>
                    <td>{x.b.dapur}</td>
                    <td><ChipBatch b={x.b} k={x.k} /></td>
                    <td className={x.b.status < 4 && x.b.waktuMasak ? `t-${['netral', 'ok', 'warn', 'bad'][x.k.kode]}` : 'muted'} style={{ fontWeight: 700 }}>{keterangan(x)}</td>
                    <td>{x.b.jumlahInsiden || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Kosong ikon="shield" judul={filter === 'risiko' ? 'Tidak ada batch berisiko' : 'Tidak ada batch'}>
            {filter === 'risiko' ? 'Semua batch yang sedang berjalan masih jauh dari batas 4 jam.' : 'Belum ada batch pada kategori ini.'}
          </Kosong>
        ))}
      </div>
    </Halaman>
  );
}
