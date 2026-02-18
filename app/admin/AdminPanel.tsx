'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BetMarket } from '@/lib/constants';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Lock, CheckCircle, AlertTriangle, X } from 'lucide-react';

type MarketWithStats = BetMarket & { betCount: number; totalStaked: number };

export default function AdminPanel({ markets }: { markets: MarketWithStats[] }) {
  const router = useRouter();

  const [form, setForm] = useState({
    type: 'option' as 'option' | 'closest_value',
    title: '',
    description: '',
    options: ['', ''],
    close_time: '',
  });
  const [creating, setCreating] = useState(false);
  const [createMsg, setCreateMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const [resolveForm, setResolveForm] = useState<Record<string, { winning_option: string; actual_value: string }>>({});
  const [resolving, setResolving] = useState<string | null>(null);
  const [resolveMessages, setResolveMessages] = useState<Record<string, string>>({});
  const [locking, setLocking] = useState<string | null>(null);

  async function handleCreate() {
    if (!form.title.trim()) {
      setCreateMsg({ type: 'error', text: 'Title is required.' });
      return;
    }
    if (form.type === 'option') {
      const opts = form.options.filter((o) => o.trim());
      if (opts.length < 2) {
        setCreateMsg({ type: 'error', text: 'Option market needs at least 2 options.' });
        return;
      }
    }

    setCreating(true);
    setCreateMsg(null);
    try {
      const res = await fetch('/api/markets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: form.type,
          title: form.title.trim(),
          description: form.description.trim() || undefined,
          options: form.type === 'option' ? form.options.filter((o) => o.trim()) : undefined,
          close_time: form.close_time.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateMsg({ type: 'error', text: data.error || 'Failed to create' });
        return;
      }
      setCreateMsg({ type: 'success', text: 'Market created!' });
      setForm({ type: 'option', title: '', description: '', options: ['', ''], close_time: '' });
      router.refresh();
    } catch {
      setCreateMsg({ type: 'error', text: 'Network error.' });
    } finally {
      setCreating(false);
    }
  }

  async function handleLock(marketId: string) {
    setLocking(marketId);
    try {
      const res = await fetch('/api/admin/lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ market_id: marketId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResolveMessages((p) => ({ ...p, [marketId]: data.error || 'Failed to lock' }));
      } else {
        router.refresh();
      }
    } catch {
      setResolveMessages((p) => ({ ...p, [marketId]: 'Network error.' }));
    } finally {
      setLocking(null);
    }
  }

  async function handleResolve(marketId: string) {
    const market = markets.find((m) => m.id === marketId);
    if (!market) return;

    const rf = resolveForm[marketId] ?? { winning_option: '', actual_value: '' };

    if (market.type === 'option') {
      if (!rf.winning_option?.trim()) {
        setResolveMessages((p) => ({ ...p, [marketId]: 'Select winning option.' }));
        return;
      }
    } else {
      if (rf.actual_value === '' || Number.isNaN(Number(rf.actual_value))) {
        setResolveMessages((p) => ({ ...p, [marketId]: 'Enter actual value (number).' }));
        return;
      }
    }

    setResolving(marketId);
    try {
      const res = await fetch('/api/admin/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          market_id: marketId,
          winning_option: market.type === 'option' ? rf.winning_option : undefined,
          actual_value: market.type === 'closest_value' ? Number(rf.actual_value) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResolveMessages((p) => ({ ...p, [marketId]: data.error || 'Failed' }));
        return;
      }
      setResolveMessages((p) => ({ ...p, [marketId]: `Resolved! ${data.winners} winner(s) paid.` }));
      router.refresh();
    } catch {
      setResolveMessages((p) => ({ ...p, [marketId]: 'Network error.' }));
    } finally {
      setResolving(null);
    }
  }

  const openMarkets = markets.filter((m) => m.status === 'open');
  const lockedMarkets = markets.filter((m) => m.status === 'locked');

  return (
    <div className="space-y-6">
      {/* Create Market */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="h-4 w-4 text-green-400" />
            Create New Market
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Market Type</Label>
            <select
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as 'option' | 'closest_value' }))}
              className="mt-1.5 flex h-10 w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="option" className="bg-gray-900">Option (multiple choice)</option>
              <option value="closest_value" className="bg-gray-900">Closest Value (numeric)</option>
            </select>
          </div>

          <div>
            <Label>Title</Label>
            <Input
              className="mt-1.5"
              placeholder="e.g. Will we hit 10k MRR this month?"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>

          <div>
            <Label>Description (optional)</Label>
            <textarea
              rows={2}
              className="mt-1.5 flex w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              placeholder="Describe the market..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          {form.type === 'option' && (
            <div>
              <Label>Options (min 2)</Label>
              {form.options.map((opt, i) => (
                <div key={i} className="flex gap-2 mt-2">
                  <Input
                    placeholder={`Option ${i + 1}`}
                    value={opt}
                    onChange={(e) => {
                      const next = [...form.options];
                      next[i] = e.target.value;
                      setForm((f) => ({ ...f, options: next }));
                    }}
                  />
                  {form.options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, options: form.options.filter((_, j) => j !== i) }))}
                      className="text-red-400 hover:text-red-300"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => setForm((f) => ({ ...f, options: [...f.options, ''] }))}
              >
                Add option
              </Button>
            </div>
          )}

          <div>
            <Label>Close time (optional — leave empty for manual lock)</Label>
            <Input
              className="mt-1.5"
              type="datetime-local"
              value={form.close_time}
              onChange={(e) => setForm((f) => ({ ...f, close_time: e.target.value }))}
            />
          </div>

          {createMsg && (
            <p className={`text-sm px-3 py-2 rounded-lg ${createMsg.type === 'error' ? 'text-red-400 bg-red-500/10 border border-red-500/20' : 'text-green-400 bg-green-500/10 border border-green-500/20'}`}>
              {createMsg.type === 'error' ? <AlertTriangle className="inline h-3.5 w-3.5 mr-1" /> : <CheckCircle className="inline h-3.5 w-3.5 mr-1" />}
              {createMsg.text}
            </p>
          )}

          <Button
            onClick={handleCreate}
            disabled={creating || !form.title.trim()}
            className="w-full bg-green-600 hover:bg-green-700 text-white"
          >
            {creating ? 'Creating...' : 'Create Market'}
          </Button>
        </CardContent>
      </Card>

      {/* Open markets: Lock */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="h-4 w-4 text-amber-400" />
            Open Markets ({openMarkets.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {openMarkets.length === 0 && (
            <p className="text-sm text-muted-foreground">No open markets.</p>
          )}
          {openMarkets.map((market) => (
            <div key={market.id} className="rounded-xl border border-white/10 bg-white/5 p-4 flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">{market.title}</p>
                <p className="text-xs text-muted-foreground">
                  {market.type === 'option' ? 'Option' : 'Closest Value'} · {market.betCount} participants · {market.totalStaked} tokens in pot
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={locking === market.id}
                onClick={() => handleLock(market.id)}
              >
                {locking === market.id ? 'Locking...' : 'Lock'}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Locked markets: Resolve */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CheckCircle className="h-4 w-4 text-green-400" />
            Locked — Resolve & Payout ({lockedMarkets.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {lockedMarkets.length === 0 && (
            <p className="text-sm text-muted-foreground">No locked markets to resolve.</p>
          )}
          {lockedMarkets.map((market) => {
            const rf = resolveForm[market.id] ?? { winning_option: '', actual_value: '' };
            return (
              <div key={market.id} className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-3">
                <div>
                  <p className="font-medium text-sm">{market.title}</p>
                  <p className="text-xs text-muted-foreground">{market.betCount} bets · {market.totalStaked} tokens in pot</p>
                </div>
                {market.type === 'option' ? (
                  <div>
                    <Label className="text-xs">Winning option</Label>
                    <select
                      value={rf.winning_option}
                      onChange={(e) => setResolveForm((p) => ({ ...p, [market.id]: { ...rf, winning_option: e.target.value } }))}
                      className="mt-1 flex h-9 w-full rounded-md border border-white/10 bg-white/5 px-3 text-sm"
                    >
                      <option value="">Select...</option>
                      {(market.options || []).map((opt) => (
                        <option key={opt} value={opt} className="bg-gray-900">{opt}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <Label className="text-xs">Actual value (number)</Label>
                    <Input
                      type="number"
                      className="mt-1 h-9"
                      placeholder="42.5"
                      value={rf.actual_value}
                      onChange={(e) => setResolveForm((p) => ({ ...p, [market.id]: { ...rf, actual_value: e.target.value } }))}
                    />
                  </div>
                )}
                {resolveMessages[market.id] && (
                  <p className={`text-xs px-3 py-1.5 rounded ${resolveMessages[market.id].startsWith('Error') ? 'text-red-400 bg-red-500/10' : 'text-green-400 bg-green-500/10'}`}>
                    {resolveMessages[market.id]}
                  </p>
                )}
                <Button
                  onClick={() => handleResolve(market.id)}
                  disabled={resolving === market.id || (market.type === 'option' ? !rf.winning_option : rf.actual_value === '' || Number.isNaN(Number(rf.actual_value)))}
                  size="sm"
                  className="bg-amber-600 hover:bg-amber-700 text-white"
                >
                  {resolving === market.id ? 'Resolving...' : 'Resolve & distribute payouts'}
                </Button>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
