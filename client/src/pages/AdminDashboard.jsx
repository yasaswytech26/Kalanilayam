import { Fragment, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaWhatsapp, FaTimes, FaFileCsv } from 'react-icons/fa';
import api, { API_BASE } from '../services/api';
import AlertModal from '../components/AlertModal';
import ConfirmModal from '../components/ConfirmModal';
import { adminLoginPath } from '../utils/adminHost';
import styles from './Admin.module.css';

const SERVER_ROOT = API_BASE.replace(/\/api\/?$/, '');
const STATUS_LABELS = { PENDING: 'Pending Verification', CONFIRMED: 'Verified', REJECTED: 'Rejected' };

const EVENT_OPTIONS = [
  { value: 'KDC2027', label: '2nd Dance Competition 2027' },
  { value: 'KDC2026', label: '1st Dance Competition 2026' },
  { value: 'ALL', label: 'All Competitions' }
];

const waPhone = (r) => {
  const digits = (r.guardian?.whatsapp || '').replace(/\D/g, '');
  return digits.length === 10 ? `91${digits}` : digits;
};

const formatSlot = (value) => (value ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
const slotLabel = (r) => (r.slotNumber ? `Slot ${r.slotNumber}${r.slot ? ` • ${formatSlot(r.slot)}` : ' (time pending)'}` : '');

const toLocalInput = (value) => {
  if (!value) return '';
  const d = new Date(value);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const nowLocalInput = () => toLocalInput(new Date());
const defaultSlotInput = () => {
  const d = new Date('2027-01-23T10:00:00');
  return toLocalInput(d);
};

const calculateAgeYearsMonths = (dobInput, eventDate) => {
  if (!dobInput) return '';
  const dob = dobInput instanceof Date ? dobInput : new Date(dobInput);
  if (isNaN(dob.getTime())) return '';

  let years = eventDate.getFullYear() - dob.getFullYear();
  let months = eventDate.getMonth() - dob.getMonth();
  let days = eventDate.getDate() - dob.getDate();

  if (days < 0) {
    months--;
  }
  if (months < 0) {
    years--;
    months += 12;
  }

  if (years < 0) return '0 Years 0 Months';
  return `${years} Years ${months} Months`;
};

const participantNames = (r) => (r.participants || []).map(p => p.name).join(', ');

const whatsappLink = (r) => {
  const names = participantNames(r);
  const eventName = r.registrationNumber?.startsWith('KDC2026') ? 'Kalanilayam Dance Competition 2026' : 'Kalanilayam 2nd Dance Competition 2027';
  const message = `Hello ${r.guardian?.name}, this is ${eventName}.\n\nRegistration ID: ${r.registrationNumber}\nParticipant(s): ${names}\nCompetition: ${r.competition}\nStatus: ${STATUS_LABELS[r.status] || r.status}${r.slotNumber ? `\n${slotLabel(r)}` : ''}\n\nThank you for registering!`;
  return `https://wa.me/${waPhone(r)}?text=${encodeURIComponent(message)}`;
};

const slotWhatsappLink = (r) => {
  const names = participantNames(r);
  const eventName = r.registrationNumber?.startsWith('KDC2026') ? 'Kalanilayam Dance Competition 2026' : 'Kalanilayam 2nd Dance Competition (23 Jan 2027)';
  const message = `Hello ${r.guardian?.name}, this is ${eventName}.\n\nYour performance slot has been assigned!\n\nRegistration ID: ${r.registrationNumber}\nParticipant(s): ${names}\nCompetition: ${r.competition}\n${slotLabel(r)}\n\nPlease arrive at least 45 minutes before your slot. Thank you!`;
  return `https://wa.me/${waPhone(r)}?text=${encodeURIComponent(message)}`;
};

const receiptWhatsappLink = (r) => {
  const names = participantNames(r);
  const eventName = r.registrationNumber?.startsWith('KDC2026') ? 'Kalanilayam Dance Competition 2026' : 'Kalanilayam 2nd Dance Competition 2027';
  const message = `Hello ${r.guardian?.name}, this is ${eventName}.\n\nHere is your registration acknowledgement receipt.\n\nRegistration ID: ${r.registrationNumber}\nParticipant(s): ${names}\n\nDownload: ${API_BASE}/registrations/${r.registrationNumber}/pdf\n\nThank you for registering!`;
  return `https://wa.me/${waPhone(r)}?text=${encodeURIComponent(message)}`;
};

export default function AdminDashboard() {
  const [data, setData] = useState({ registrations: [], statistics: {} });
  const [selectedEvent, setSelectedEvent] = useState('KDC2027');
  const [selectedCompetition, setSelectedCompetition] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [guruFilter, setGuruFilter] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(null);
  const [page, setPage] = useState(1);
  const [alertState, setAlertState] = useState({ title: 'Notice', message: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const pageSize = 10;
  const go = useNavigate();

  const load = async () => {
    try {
      setData((await api.get('/admin/registrations', {
        params: {
          search,
          status,
          event: selectedEvent === 'ALL' ? '' : selectedEvent,
          competition: selectedCompetition,
          category: categoryFilter,
          guru: guruFilter
        }
      })).data);
    } catch {
      localStorage.removeItem('kdc_admin_token');
      go(adminLoginPath);
    }
  };

  useEffect(() => { load(); }, [search, status, selectedEvent, selectedCompetition, categoryFilter, guruFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  // Extract unique Guru names across all loaded registrations for quick select
  const uniqueGurus = useMemo(() => {
    const set = new Set();
    (data.registrations || []).forEach(r => {
      const g = (r.performance?.guruName || '').trim();
      if (g) set.add(g);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [data.registrations]);

  // Client-side filtering ensures instant feedback and supports any backend
  const filteredRegistrations = useMemo(() => {
    return (data.registrations || []).filter(r => {
      // 1. Event filter (KDC2027, KDC2026, ALL)
      if (selectedEvent && selectedEvent !== 'ALL') {
        if (!r.registrationNumber?.startsWith(selectedEvent)) return false;
      }
      // 2. Competition format filter (SOLO, GROUP, DUET)
      if (selectedCompetition && selectedCompetition !== 'ALL') {
        if (r.competition !== selectedCompetition) return false;
      }
      // 3. Category filter (Juniors, Seniors)
      if (categoryFilter && categoryFilter !== 'ALL') {
        const match = (r.participants || []).some(p => {
          const cat = (p.category || '').toLowerCase();
          if (categoryFilter === 'Juniors') {
            return cat.includes('junior'); // matches 'Juniors', 'Junior', 'Sub Junior'
          }
          if (categoryFilter === 'Seniors') {
            return cat.includes('senior');
          }
          return cat.includes(categoryFilter.toLowerCase());
        });
        if (!match) return false;
      }
      // 4. Guru filter
      if (guruFilter.trim()) {
        const gName = (r.performance?.guruName || '').toLowerCase();
        if (!gName.includes(guruFilter.trim().toLowerCase())) return false;
      }
      // 5. Status filter
      if (status) {
        if (r.status !== status) return false;
      }
      // 6. Free text search
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const idMatch = (r.registrationNumber || '').toLowerCase().includes(q);
        const nameMatch = (r.participants || []).some(p => (p.name || '').toLowerCase().includes(q));
        const guruMatch = (r.performance?.guruName || '').toLowerCase().includes(q);
        const guardianMatch = (r.guardian?.name || '').toLowerCase().includes(q);
        if (!idMatch && !nameMatch && !guruMatch && !guardianMatch) return false;
      }
      return true;
    });
  }, [data.registrations, selectedEvent, selectedCompetition, categoryFilter, guruFilter, status, search]);

  // Dynamic statistics based on current active filters
  const statistics = useMemo(() => {
    const s = { total: filteredRegistrations.length, PENDING: 0, CONFIRMED: 0, REJECTED: 0 };
    filteredRegistrations.forEach(r => {
      if (s[r.status] !== undefined) s[r.status]++;
    });
    return s;
  }, [filteredRegistrations]);

  useEffect(() => { setPage(1); }, [selectedEvent, selectedCompetition, categoryFilter, guruFilter, status, search]);

  const pages = Math.max(1, Math.ceil(filteredRegistrations.length / pageSize));
  useEffect(() => { if (page > pages) setPage(pages); }, [pages, page]);

  const view = filteredRegistrations.slice((page - 1) * pageSize, page * pageSize);

  const isFiltered = selectedEvent !== 'KDC2027' || !!selectedCompetition || !!categoryFilter || !!guruFilter || !!status || !!search;

  const resetFilters = () => {
    setSelectedEvent('KDC2027');
    setSelectedCompetition('');
    setCategoryFilter('');
    setGuruFilter('');
    setStatus('');
    setSearch('');
    setPage(1);
  };

  const change = async (r, newStatus) => {
    window.open(whatsappLink({ ...r, status: newStatus }), '_blank', 'noopener');
    await api.patch(`/admin/registrations/${r.id}/status`, { status: newStatus });
    load();
  };

  const assignSlot = async (r, slotNumber, slot) => {
    try {
      await api.patch(`/admin/registrations/${r.id}/slot`, { slotNumber, slot });
      load();
      return true;
    } catch (e) {
      setAlertState({ title: 'Slot Assignment', message: e.response?.data?.message || 'Unable to assign slot' });
      return false;
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/registrations/${deleteTarget.id}`);
      if (open === deleteTarget.id) setOpen(null);
      setDeleteTarget(null);
      load();
    } catch (e) {
      setDeleteTarget(null);
      setAlertState({ title: 'Delete Registration', message: e.response?.data?.message || 'Unable to delete registration' });
    } finally {
      setDeleting(false);
    }
  };

  const exportCsv = () => {
    try {
      const headers = ['Registration ID', 'Name', 'Contact', 'Guru', 'Place', 'Age'];
      const rows = [headers.join(',')];

      filteredRegistrations.forEach(r => {
        const eventDate = r.registrationNumber?.startsWith('KDC2026')
          ? new Date('2026-09-06T00:00:00')
          : new Date('2027-01-23T00:00:00');

        const contact = r.guardian?.mobile || r.guardian?.whatsapp || '';
        const guru = r.performance?.guruName || '';
        const place = (r.guardian?.address || '').replace(/[\r\n]+/g, ' ').trim();

        if (r.participants && r.participants.length > 0) {
          r.participants.forEach(p => {
            const ageStr = calculateAgeYearsMonths(p.dateOfBirth, eventDate);
            const row = [
              r.registrationNumber,
              p.name,
              contact,
              guru,
              place,
              ageStr
            ];
            rows.push(row.map(v => `"${String(v || '').replaceAll('"', '""')}"`).join(','));
          });
        } else {
          const row = [r.registrationNumber, '', contact, guru, place, ''];
          rows.push(row.map(v => `"${String(v || '').replaceAll('"', '""')}"`).join(','));
        }
      });

      const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const tag = selectedEvent === 'ALL' ? 'all-events' : selectedEvent.toLowerCase();
      link.download = `kalanilayam-registrations-${tag}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Unable to export CSV.');
    }
  };

  const currentEventLabel = EVENT_OPTIONS.find(e => e.value === selectedEvent)?.label || 'All Competitions';

  return (
    <main className={styles.dashboard}>
      <header>
        <div>
          <p className="eyebrow">Administration</p>
          <h1>Registrations — {currentEventLabel}</h1>
        </div>
        <button className="button secondary" onClick={() => { localStorage.removeItem('kdc_admin_token'); go(adminLoginPath); }}>
          Sign out
        </button>
      </header>

      {/* Real-time stats reflecting current filters */}
      <div className={styles.stats}>
        <div><b>{statistics.total}</b><span>Total</span></div>
        <div><b>{statistics.PENDING}</b><span>Pending</span></div>
        <div><b>{statistics.CONFIRMED}</b><span>Verified</span></div>
        <div><b>{statistics.REJECTED}</b><span>Rejected</span></div>
      </div>

      {/* Filter toolbar */}
      <div className={styles.filterCard}>
        <div className={styles.filterGrid}>
          {/* 1. Search */}
          <input
            placeholder="Search ID, participant, guardian..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            aria-label="Search"
          />

          {/* 2. Event Dropdown */}
          <select value={selectedEvent} onChange={e => setSelectedEvent(e.target.value)} aria-label="Select Event">
            {EVENT_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          {/* 3. Competition Format (Solo, Group, Duet) */}
          <select value={selectedCompetition} onChange={e => setSelectedCompetition(e.target.value)} aria-label="Competition Format">
            <option value="">All Formats (Solo / Group)</option>
            <option value="SOLO">Solo</option>
            <option value="GROUP">Group</option>
            <option value="DUET">Duet (2026)</option>
          </select>

          {/* 4. Age Category (Juniors, Seniors) */}
          <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} aria-label="Age Category">
            <option value="">All Age Categories</option>
            <option value="Juniors">Juniors</option>
            <option value="Seniors">Seniors</option>
          </select>

          {/* 5. Guru Filter */}
          <select value={guruFilter} onChange={e => setGuruFilter(e.target.value)} aria-label="Guru">
            <option value="">All Gurus ({uniqueGurus.length})</option>
            {uniqueGurus.map(g => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>

          {/* 6. Verification Status */}
          <select value={status} onChange={e => setStatus(e.target.value)} aria-label="Status">
            <option value="">All Statuses</option>
            {Object.entries(STATUS_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>

        <div className={styles.filterActions}>
          <div className={styles.filterBadges}>
            <span className={styles.filterCount}>
              Showing <b>{filteredRegistrations.length}</b> registration{filteredRegistrations.length === 1 ? '' : 's'}
            </span>
            {isFiltered && (
              <button type="button" className={styles.clearBtn} onClick={resetFilters}>
                <FaTimes className={styles.btnIcon} /> Reset Filters
              </button>
            )}
          </div>
          <button type="button" className="button secondary" onClick={exportCsv}>
            <FaFileCsv className={styles.btnIcon} /> Export Filtered CSV
          </button>
        </div>
      </div>

      {/* Registrations Table */}
      <div className={styles.tableWrap}>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Participant(s) &amp; Guru</th>
              <th>Format &amp; Category</th>
              <th>Payment</th>
              <th>Slot</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {view.length === 0 ? (
              <tr>
                <td colSpan={7} className={styles.emptyCell}>
                  No registrations found for the selected filters.
                </td>
              </tr>
            ) : (
              view.map(r => (
                <Fragment key={r.id}>
                  <tr>
                    <td>
                      <button className={styles.link} onClick={() => setOpen(open === r.id ? null : r.id)}>
                        {open === r.id ? '▾' : '▸'} {r.registrationNumber}
                      </button>
                    </td>
                    <td>
                      <b>{participantNames(r)}</b>
                      {r.performance?.guruName && (
                        <div className={styles.guruSub}>
                          Guru: <b>{r.performance.guruName}</b>
                        </div>
                      )}
                    </td>
                    <td>
                      <b>{r.competition}</b>
                      <div className={styles.catSub}>
                        {(r.participants || []).map(p => p.category).filter(Boolean).join(', ') || '—'}
                      </div>
                    </td>
                    <td>
                      Rs. {r.payment?.amount}<br />
                      <small>UTR: {r.payment?.utr}</small><br />
                      {r.payment?.screenshotPath && (
                        <a target="_blank" rel="noreferrer" href={`${SERVER_ROOT}${r.payment.screenshotPath}`}>Screenshot</a>
                      )}
                    </td>
                    <td>
                      <form className={styles.slotForm} onSubmit={async e => {
                        e.preventDefault();
                        const form = e.currentTarget;
                        const num = Number(form.slotNumber.value);
                        const time = form.slot.value;
                        if (!num || !time) return;
                        const ok = await assignSlot(r, num, time);
                        if (!ok) form.reset();
                      }}>
                        <input key={`n${r.slotNumber || 'unset'}`} type="number" min="1" required name="slotNumber" placeholder="No." defaultValue={r.slotNumber || ''} />
                        <input key={`t${r.slot || 'unset'}`} type="datetime-local" name="slot" min={nowLocalInput()} required defaultValue={toLocalInput(r.slot) || defaultSlotInput()} />
                        <button type="submit" className="button secondary">{r.slot ? 'Update' : 'Assign'}</button>
                      </form>
                      {r.slotNumber && (
                        r.slot ? (
                          <a className={styles.waLink} href={slotWhatsappLink(r)} target="_blank" rel="noreferrer">
                            <FaWhatsapp /> {slotLabel(r)}
                          </a>
                        ) : (
                          <small className={styles.slotPending}>{slotLabel(r)}</small>
                        )
                      )}
                    </td>
                    <td>{STATUS_LABELS[r.status] || r.status}</td>
                    <td>
                      <select value={r.status} onChange={e => change(r, e.target.value)}>
                        {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                      <a className={styles.waBtn} href={whatsappLink(r)} target="_blank" rel="noreferrer" title="Notify via WhatsApp">
                        <FaWhatsapp />
                      </a>
                      <button type="button" className={styles.deleteBtn} onClick={() => setDeleteTarget(r)} title="Delete registration">
                        Delete
                      </button>
                    </td>
                  </tr>
                  {open === r.id && (
                    <tr className={styles.detailRow}>
                      <td colSpan={7}>
                        <div className={styles.details}>
                          <section>
                            <h4>Participants ({r.participants?.length || 0})</h4>
                            {(r.participants || []).map(p => (
                              <p key={p.id}>
                                {p.position}. <b>{p.name}</b> — {p.gender}, age {p.age}, {p.category}, DOB {new Date(p.dateOfBirth).toLocaleDateString()}
                              </p>
                            ))}
                          </section>
                          <section>
                            <h4>Guardian</h4>
                            <p><b>{r.guardian?.name}</b></p>
                            <p>Mobile: {r.guardian?.mobile}</p>
                            <p>WhatsApp: {r.guardian?.whatsapp} <a className={styles.waLink} href={whatsappLink(r)} target="_blank" rel="noreferrer"><FaWhatsapp /> Notify</a></p>
                            <p>Email: {r.guardian?.email}</p>
                            <p>Address: {r.guardian?.address}</p>
                          </section>
                          <section>
                            <h4>Performance</h4>
                            <p>{r.slotNumber ? slotLabel(r) : 'Slot: Not assigned'}</p>
                            <p>Style: {r.performance?.danceStyle}</p>
                            <p>Guru: <b>{r.performance?.guruName}</b></p>
                            <p>Institution: {r.performance?.academy}</p>
                            <p>Item: {r.performance?.item}</p>
                            <p>Song: {r.performance?.song || '—'}</p>
                            <p>Duration: {r.performance?.duration}</p>
                            <p>Special: {r.performance?.specialRequirements || '—'}</p>
                          </section>
                          <section>
                            <h4>Payment &amp; Meta</h4>
                            <p>Amount: Rs. {r.payment?.amount}</p>
                            <p>UTR: {r.payment?.utr}</p>
                            {r.payment?.screenshotPath && (
                              <p><a target="_blank" rel="noreferrer" href={`${SERVER_ROOT}${r.payment.screenshotPath}`}>View payment screenshot</a></p>
                            )}
                            <p>Submitted: {new Date(r.createdAt).toLocaleString()}</p>
                            <p>
                              <a target="_blank" rel="noreferrer" href={`${API_BASE}/registrations/${r.registrationNumber}/pdf`}>Download acknowledgement PDF</a>
                              {' · '}
                              <a className={styles.waLink} href={receiptWhatsappLink(r)} target="_blank" rel="noreferrer"><FaWhatsapp /> Send Receipt</a>
                            </p>
                            <button type="button" className={styles.detailDeleteBtn} onClick={() => setDeleteTarget(r)}>
                              Delete Registration
                            </button>
                          </section>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      {filteredRegistrations.length > pageSize && (
        <div className={styles.pager}>
          <button className="button secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
          <span>Page {page} of {pages} · {filteredRegistrations.length} total</span>
          <button className="button secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}

      <AlertModal
        open={!!alertState.message}
        title={alertState.title}
        message={alertState.message}
        onClose={() => setAlertState({ title: 'Notice', message: '' })}
      />
      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Registration?"
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.registrationNumber} (${participantNames(deleteTarget)})?\n\nThis will permanently remove the registration and payment screenshot and cannot be undone.` : ''}
        confirmLabel="Yes, Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </main>
  );
}
