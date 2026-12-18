import EmptyState from './EmptyState'
import Spinner from './Spinner'

export function Table({ children, className = '' }) {
  return (
    <div className={`overflow-x-auto rounded-3xl border border-slate-200/70 bg-white shadow-sm shadow-slate-200/40 ${className}`}>
      <table className="min-w-full text-left text-xs">{children}</table>
    </div>
  )
}

export function THead({ columns }) {
  return (
    <thead className="border-b border-slate-100 bg-slate-50/70 text-[10px] uppercase tracking-wider text-slate-400">
      <tr>
        {columns.map((c, i) => (
          <th
            key={c.key || i}
            className={`px-4 py-3.5 font-extrabold text-slate-400 ${c.align === 'right' ? 'text-right' : ''} ${c.className || ''}`}
            style={c.width ? { width: c.width } : undefined}
          >
            {c.label ?? c}
          </th>
        ))}
      </tr>
    </thead>
  )
}

export function TBody({ children }) {
  return <tbody className="divide-y divide-slate-50">{children}</tbody>
}

export function Tr({ children, onClick, className = '' }) {
  return (
    <tr
      className={`text-slate-700 transition-colors duration-150 ${
        onClick ? 'cursor-pointer hover:bg-rose-50/50' : 'hover:bg-rose-50/30'
      } ${className}`}
      onClick={onClick}
    >
      {children}
    </tr>
  )
}

export function Td({ children, className = '', align = 'left' }) {
  return (
    <td
      className={`border-b border-slate-50 px-4 py-3 text-xs font-medium text-slate-700 ${
        align === 'right' ? 'text-right font-semibold tabular-nums' : ''
      } ${className}`}
    >
      {children ?? '—'}
    </td>
  )
}

export function DataTable({ columns, rows, data, loading, emptyTitle, emptyMessage, onRowClick, rowKey = 'id', actions, footer }) {
  const tableRows = rows ?? data ?? []

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200/70 bg-white py-16 shadow-sm shadow-slate-200/40">
        <Spinner className="mb-2 h-8 w-8 text-[#F2544B]" />
        <span className="text-xs font-semibold text-slate-400">Loading records...</span>
      </div>
    )
  }

  if (!tableRows || tableRows.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm shadow-slate-200/40">
        <EmptyState title={emptyTitle} message={emptyMessage} />
      </div>
    )
  }

  const cols = actions ? [...columns, { key: '_actions', label: 'Actions', align: 'right', className: actions.alignClass }] : columns

  return (
    <Table>
      <THead columns={cols} />
      <TBody>
        {tableRows.map((row, idx) => (
          <Tr key={row[rowKey] ?? idx} onClick={onRowClick ? () => onRowClick(row) : undefined}>
            {columns.map((c, ci) => (
              <Td key={c.key || ci} align={c.align} className={c.cellClassName || ''}>
                {c.render ? c.render(row) : row[c.key]}
              </Td>
            ))}
            {actions && (
              <Td align="right" className={actions.alignClass || ''}>
                <div className="flex items-center justify-end gap-1">{actions.render ? actions.render(row) : null}</div>
              </Td>
            )}
          </Tr>
        ))}
      </TBody>
      {footer ? (
        <tfoot>
          <tr>
            <td colSpan={cols.length} className="px-4 py-3 text-xs text-slate-500">
              {footer}
            </td>
          </tr>
        </tfoot>
      ) : null}
    </Table>
  )
}

export default DataTable
