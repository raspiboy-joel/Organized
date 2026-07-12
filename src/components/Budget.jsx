import { useState } from 'react'
import { Wallet, Plus, Trash2, ShoppingCart } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { fmtMoney, budgetSpent, cx } from '../lib/utils'
import { Progress, EmptyState, ConfirmDialog, Badge } from './ui'
import { PURCHASE_STATUS } from '../lib/constants'

export default function Budget({ project: p }) {
  const { addBudgetRow, updateBudgetRow, deleteBudgetRow, setBudgetTotal } = useApp()
  const [confirmRow, setConfirmRow] = useState(null)

  const spent = budgetSpent(p)
  const remaining = p.budgetTotal - spent
  const pct = p.budgetTotal > 0 ? Math.min(100, Math.round((spent / p.budgetTotal) * 100)) : 0
  const over = p.budgetTotal > 0 && spent > p.budgetTotal

  return (
    <div className="space-y-5">
      {/* resumen superior */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4 animate-fade-up">
          <p className="text-xs font-medium text-ink-500 dark:text-zinc-400">Presupuesto asignado</p>
          <div className="mt-1 flex items-center gap-1 text-xl font-bold tabular-nums">
            <span className="text-ink-400 dark:text-zinc-500">B/.</span>
            <input
              type="number"
              min="0"
              step="0.01"
              defaultValue={p.budgetTotal || ''}
              placeholder="0.00"
              onBlur={(e) => setBudgetTotal(p.id, e.target.value)}
              disabled={!p.canEdit}
              className="w-full bg-transparent font-bold outline-none placeholder:text-ink-300 dark:placeholder:text-zinc-600"
            />
          </div>
          <p className="mt-1 text-[11px] text-ink-400 dark:text-zinc-500">Edítalo aquí — opcional</p>
        </div>
        <div className="card p-4 animate-fade-up" style={{ animationDelay: '60ms' }}>
          <p className="text-xs font-medium text-ink-500 dark:text-zinc-400">Costo total (utilizado)</p>
          <p className="mt-1 text-xl font-bold tabular-nums">{fmtMoney(spent)}</p>
          {p.budgetTotal > 0 && <Progress value={pct} className="mt-2.5" tone={over ? 'bg-rose-500' : pct > 80 ? 'bg-amber-500' : 'bg-emerald-500'} />}
        </div>
        <div className="card p-4 animate-fade-up" style={{ animationDelay: '120ms' }}>
          <p className="text-xs font-medium text-ink-500 dark:text-zinc-400">Restante</p>
          <p className={cx('mt-1 text-xl font-bold tabular-nums', p.budgetTotal <= 0 ? 'text-ink-400 dark:text-zinc-500' : over ? 'text-rose-500' : 'text-emerald-500')}>
            {p.budgetTotal > 0 ? fmtMoney(remaining) : '—'}
          </p>
          {over && <p className="mt-1 text-[11px] font-medium text-rose-500">Te pasaste del presupuesto asignado</p>}
        </div>
      </div>

      {/* tabla */}
      {p.budget.length ? (
        <div className="card overflow-hidden animate-fade-up">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-black/[0.06] bg-black/[0.02] dark:border-white/[0.07] dark:bg-white/[0.03]">
                <tr>
                  <th className="th">Componente</th>
                  <th className="th w-[9%]">Cantidad</th>
                  <th className="th w-[15%]">Precio unitario</th>
                  <th className="th w-[14%]">Estado</th>
                  <th className="th w-[16%]">Responsable</th>
                  <th className="th w-[13%] text-right">Subtotal</th>
                  <th className="th w-[4%]"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {p.budget.map((r) => {
                  const sub = (Number(r.qty) || 0) * (Number(r.unitPrice) || 0)
                  return (
                    <tr key={r.id} className="group transition-colors hover:bg-black/[0.015] dark:hover:bg-white/[0.02]">
                      <td className="td">
                        <input
                          defaultValue={r.component}
                          placeholder="Ej. Panel solar 20W"
                          onBlur={(e) => updateBudgetRow(p.id, r.id, { component: e.target.value })}
                          className="w-full bg-transparent py-1 outline-none placeholder:text-ink-300 dark:placeholder:text-zinc-600"
                        />
                      </td>
                      <td className="td">
                        <input
                          type="number"
                          min="0"
                          defaultValue={r.qty}
                          onBlur={(e) => updateBudgetRow(p.id, r.id, { qty: Number(e.target.value) || 0 })}
                          className="w-full bg-transparent py-1 tabular-nums outline-none"
                        />
                      </td>
                      <td className="td">
                        <div className="flex items-center gap-1">
                          <span className="text-ink-400 dark:text-zinc-500">B/.</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            defaultValue={r.unitPrice}
                            onBlur={(e) => updateBudgetRow(p.id, r.id, { unitPrice: Number(e.target.value) || 0 })}
                            className="w-full bg-transparent py-1 tabular-nums outline-none"
                          />
                        </div>
                      </td>
                      <td className="td">
                        <button
                          onClick={() => updateBudgetRow(p.id, r.id, { status: r.status === 'comprado' ? 'pendiente' : 'comprado' })}
                          title="Cambiar estado de compra"
                        >
                          <Badge config={PURCHASE_STATUS[r.status || 'pendiente']?.badge}>
                            {PURCHASE_STATUS[r.status || 'pendiente']?.label}
                          </Badge>
                        </button>
                      </td>
                      <td className="td">
                        <select
                          value={r.assigneeId || ''}
                          onChange={(e) => updateBudgetRow(p.id, r.id, { assigneeId: e.target.value || null })}
                          className="w-full cursor-pointer bg-transparent py-1 text-[13px] outline-none"
                          aria-label="Responsable de la compra"
                        >
                          <option value="">—</option>
                          {p.members.map((m) => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="td text-right font-semibold tabular-nums">{fmtMoney(sub)}</td>
                      <td className="td">
                        <button
                          onClick={() => setConfirmRow(r)}
                          className="rounded-lg p-1.5 text-ink-300 opacity-0 transition-all hover:bg-rose-500/10 hover:text-rose-500 group-hover:opacity-100 dark:text-zinc-600"
                          aria-label="Eliminar fila"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-black/[0.08] bg-black/[0.02] dark:border-white/[0.09] dark:bg-white/[0.03]">
                  <td className="td py-3 font-semibold" colSpan={5}>
                    Costo total del proyecto
                    <span className="ml-2 font-normal text-[12px] text-ink-400 dark:text-zinc-500">
                      ({p.budget.filter((r) => r.status === 'comprado').length} de {p.budget.length} comprados)
                    </span>
                  </td>
                  <td className="td py-3 text-right text-lg font-bold tabular-nums text-accent dark:text-accent-dark">{fmtMoney(spent)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Wallet}
          title="Sin componentes de costo"
          hint="Agrega filas con componente, cantidad y precio; los subtotales y el total se calculan solos."
        />
      )}

      {p.canEdit && (<button onClick={() => addBudgetRow(p.id)} className="btn-outline">
        <Plus size={16} /> Agregar fila
      </button>)}

      <ConfirmDialog
        open={!!confirmRow}
        onClose={() => setConfirmRow(null)}
        onConfirm={() => deleteBudgetRow(p.id, confirmRow.id)}
        title="Eliminar fila"
        message={`Se eliminará «${confirmRow?.component || 'esta fila'}» del presupuesto. Esta acción no se puede deshacer.`}
      />
    </div>
  )
}
