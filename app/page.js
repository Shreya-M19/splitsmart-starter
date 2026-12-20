'use client';

import { useEffect, useState } from 'react';

const SEED = [
  { id: 'seed-1', emoji: '🍽️', name: 'Dinner', paidBy: 'Aisha', amount: 1800 },
  { id: 'seed-2', emoji: '🚕', name: 'Cab to Airport', paidBy: 'Raj', amount: 400 },
  { id: 'seed-3', emoji: '☕', name: 'Filter Coffee & Snacks', paidBy: 'Shreya', amount: 360 },
];

const QUICK_EXAMPLES = [
  '🍕 Pizza night 1200 paid by Priya',
  '🎬 Movie tickets 900 paid by Raj',
  '🛒 Groceries 1500 paid by Aisha',
];

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

function pickEmoji(label) {
  const lower = label.toLowerCase();
  if (/dinner|lunch|food|meal|restaurant|biryani|thali/.test(lower)) return '🍽️';
  if (/pizza|burger|snack/.test(lower)) return '🍕';
  if (/cab|uber|ola|taxi|auto|flight|train|fuel/.test(lower)) return '🚕';
  if (/coffee|tea|chai|cafe/.test(lower)) return '☕';
  if (/movie|cinema|concert|ticket/.test(lower)) return '🎬';
  if (/grocery|groceries|mart|milk/.test(lower)) return '🛒';
  if (/hotel|stay|airbnb|room/.test(lower)) return '🏨';
  return '🧾';
}

function parseExpense(rawText) {
  let working = rawText.trim();
  if (/^[\p{Emoji}]/u.test(working)) {
    working = working.replace(/^[\p{Emoji}\uFE0F\u200D]+\s*/u, '');
  }

  let paidBy = 'You';
  const paidMatch = working.match(/\b(?:paid\s+by|by)\s+([A-Za-z][A-Za-z0-9_-]*)/i);
  if (paidMatch) {
    paidBy = paidMatch[1].charAt(0).toUpperCase() + paidMatch[1].slice(1);
    working = working.replace(paidMatch[0], ' ');
  }

  const amountMatch = working.match(/(?:₹|rs\.?|inr|\$)?\s*(\d[\d,]*(?:\.\d+)?)/i);
  const amount = amountMatch ? Number(amountMatch[1].replace(/,/g, '')) : 0;
  if (amountMatch) {
    working = working.replace(amountMatch[0], ' ');
  }

  const cleanName = working.replace(/\s+/g, ' ').replace(/^[-–—:,\s]+|[-–—:,\s]+$/g, '').trim() || 'Expense';
  const titleName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
  return {
    id: 'e-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    emoji: pickEmoji(titleName),
    name: titleName,
    paidBy,
    amount,
  };
}

function computeBalances(expenses) {
  const membersSet = new Set(['Aisha', 'Raj', 'Shreya']);
  expenses.forEach((e) => {
    if (e.paidBy) membersSet.add(e.paidBy);
  });
  const members = Array.from(membersSet);
  const total = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const share = members.length > 0 ? total / members.length : 0;

  const paidMap = {};
  members.forEach((m) => { paidMap[m] = 0; });
  expenses.forEach((e) => {
    paidMap[e.paidBy] = (paidMap[e.paidBy] || 0) + Number(e.amount || 0);
  });

  return {
    members,
    share,
    balances: members.map((m) => ({
      member: m,
      paid: paidMap[m] || 0,
      net: (paidMap[m] || 0) - share,
    })),
  };
}

export default function Home() {
  const [expenses, setExpenses] = useState(SEED);
  const [text, setText] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('splitsmart.expenses');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setExpenses(parsed);
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) {
      try { localStorage.setItem('splitsmart.expenses', JSON.stringify(expenses)); } catch {}
    }
  }, [expenses, ready]);

  const total = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const { members, share, balances } = computeBalances(expenses);

  const addExpense = (overrideText) => {
    const candidate = typeof overrideText === 'string' ? overrideText : text;
    const t = candidate.trim();
    if (!t) return;
    setExpenses((list) => [...list, parseExpense(t)]);
    if (typeof overrideText !== 'string') setText('');
  };

  const removeExpense = (id) => setExpenses((list) => list.filter((e) => e.id !== id));
  const resetDemo = () => {
    setExpenses(SEED);
    try { localStorage.removeItem('splitsmart.expenses'); } catch {}
  };

  return (
    <main style={styles.page}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div style={styles.brand}>
            <div style={styles.logo}>S</div>
            <div>
              <div style={styles.title}>SplitSmart</div>
              <div style={styles.subtitle}>{members.length} members · {inr(share)} each</div>
            </div>
          </div>
          <div style={styles.headerRight}>
            <div style={styles.groupPill}>My Group</div>
            <button style={styles.resetBtn} onClick={resetDemo} title="Reset sample expenses">Reset</button>
          </div>
        </div>

        <div style={styles.addRow}>
          <input
            style={styles.input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addExpense()}
            placeholder="e.g. Dinner 1200 paid by Aisha"
            aria-label="Add an expense"
          />
          <button style={styles.addBtn} onClick={() => addExpense()} aria-label="Add">+</button>
        </div>

        <div style={styles.chipsRow}>
          {QUICK_EXAMPLES.map((ex) => (
            <button key={ex} style={styles.chip} onClick={() => addExpense(ex)}>
              + {ex}
            </button>
          ))}
        </div>

        <div style={styles.list}>
          {expenses.length === 0 && (
            <div style={styles.empty}>No expenses yet — add one above or click a preset chip.</div>
          )}
          {expenses.map((e) => (
            <div key={e.id} style={styles.item}>
              <div style={styles.itemEmoji}>{e.emoji}</div>
              <div style={styles.itemMain}>
                <div style={styles.itemName}>{e.name}</div>
                <div style={styles.itemPaid}>paid by {e.paidBy}</div>
              </div>
              <div style={styles.itemAmount}>{inr(e.amount)}</div>
              <button style={styles.remove} onClick={() => removeExpense(e.id)} aria-label={`Remove ${e.name}`}>×</button>
            </div>
          ))}
        </div>

        <div style={styles.totalRow}>
          <span>Total Group Spend</span>
          <strong>{inr(total)}</strong>
        </div>

        {expenses.length > 0 && (
          <div style={styles.balanceSection}>
            <div style={styles.balanceHeader}>Group Balance Breakdown</div>
            {balances.map((b) => (
              <div key={b.member} style={styles.balanceRow}>
                <span style={{ fontWeight: 600 }}>{b.member}</span>
                <span style={{
                  fontWeight: 700,
                  fontSize: 13,
                  color: b.net >= 0.5 ? '#059669' : b.net <= -0.5 ? '#dc2626' : '#64748b'
                }}>
                  {b.net >= 0.5
                    ? `gets back ${inr(b.net)}`
                    : b.net <= -0.5
                      ? `owes ${inr(Math.abs(b.net))}`
                      : 'settled'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <p style={styles.footnote}>
        SplitSmart Starter · Next.js 14 App Router + localStorage persistence
      </p>
    </main>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'flex-start',
    padding: '28px 16px 48px',
  },
  card: {
    width: '100%',
    maxWidth: 460,
    background: 'var(--card)',
    borderRadius: 24,
    boxShadow: '0 24px 60px -24px rgba(13,27,62,.28)',
    border: '1px solid var(--line)',
    padding: 22,
    marginTop: 12,
  },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  headerRight: { display: 'flex', alignItems: 'center', gap: 8 },
  brand: { display: 'flex', alignItems: 'center', gap: 10 },
  logo: {
    width: 38, height: 38, borderRadius: 11, display: 'grid', placeItems: 'center',
    color: '#fff', fontWeight: 800, fontSize: 18,
    background: 'linear-gradient(135deg, var(--blue), var(--cyan))',
    boxShadow: '0 8px 18px -6px rgba(28,95,212,.55)',
  },
  title: { fontSize: 20, fontWeight: 800, letterSpacing: '-0.01em' },
  subtitle: { fontSize: 12, color: 'var(--muted)', marginTop: 1 },
  groupPill: {
    fontSize: 12, fontWeight: 800, color: 'var(--blue)',
    background: 'rgba(28,95,212,.1)', padding: '6px 11px', borderRadius: 999,
  },
  resetBtn: {
    fontSize: 11.5, fontWeight: 700, color: 'var(--muted)',
    background: '#f1f5f9', border: '1px solid var(--line)', padding: '5px 10px', borderRadius: 999,
  },
  addRow: { display: 'flex', gap: 10, marginBottom: 10 },
  input: {
    flex: 1, border: '1px solid var(--line)', borderRadius: 14, padding: '13px 15px',
    fontSize: 14.5, outline: 'none', background: '#f7f9fc', color: 'var(--ink)',
  },
  addBtn: {
    flex: 'none', width: 48, borderRadius: 14, border: 'none', color: '#fff', fontSize: 24, fontWeight: 700,
    background: 'linear-gradient(135deg, var(--blue), var(--cyan))',
    boxShadow: '0 10px 22px -8px rgba(28,95,212,.6)',
  },
  chipsRow: { display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 },
  chip: {
    fontSize: 11.5, fontWeight: 600, color: 'var(--blue)',
    background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 999, padding: '5px 10px',
  },
  list: { display: 'flex', flexDirection: 'column', gap: 10, minHeight: 60 },
  empty: { color: 'var(--muted)', fontSize: 14, textAlign: 'center', padding: '24px 0' },
  item: {
    display: 'flex', alignItems: 'center', gap: 12,
    background: '#f7f9fc', border: '1px solid var(--line)', borderRadius: 16, padding: '12px 14px',
  },
  itemEmoji: {
    width: 38, height: 38, borderRadius: 11, display: 'grid', placeItems: 'center',
    background: '#fff', border: '1px solid var(--line)', fontSize: 19, flex: 'none',
  },
  itemMain: { flex: 1, minWidth: 0 },
  itemName: { fontWeight: 700, fontSize: 15 },
  itemPaid: { color: 'var(--muted)', fontSize: 12.5, marginTop: 1 },
  itemAmount: { fontWeight: 800, fontSize: 15.5, fontVariantNumeric: 'tabular-nums' },
  remove: {
    flex: 'none', width: 26, height: 26, borderRadius: 8, border: 'none',
    background: 'transparent', color: 'var(--muted)', fontSize: 20, lineHeight: 1,
  },
  totalRow: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--line)',
    fontSize: 15.5, color: 'var(--ink)',
  },
  balanceSection: {
    marginTop: 14, padding: '12px 14px', borderRadius: 14,
    background: '#f8fafc', border: '1px solid var(--line)',
  },
  balanceHeader: {
    fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase',
    letterSpacing: '0.06em', color: 'var(--muted)', marginBottom: 8,
  },
  balanceRow: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '4px 0', fontSize: 13.5,
  },
  footnote: { color: 'var(--muted)', fontSize: 12.5, textAlign: 'center', lineHeight: 1.6, marginTop: 18, maxWidth: 420 },
};
