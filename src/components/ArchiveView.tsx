import { useState } from 'react';
import { CHARACTERS, CITY_NODES, LEDGER_ENTRIES } from '../data/novel/archive';

type ArchiveTab = 'characters' | 'ledger' | 'network';

export function ArchiveView() {
  const [activeTab, setActiveTab] = useState<ArchiveTab>('characters');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('bunker');

  const selectedNode =
    CITY_NODES.find((n) => n.id === selectedNodeId) ?? CITY_NODES[0];

  const tabs: Array<{ id: ArchiveTab; label: string }> = [
    { id: 'characters', label: 'Персонажи' },
    { id: 'ledger', label: 'Реестр переводов' },
    { id: 'network', label: 'Схема узлов' }
  ];

  return (
    <main className="mx-auto max-w-[1120px] px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
      <div
        className="flex flex-col justify-between gap-6 border-b pb-8 sm:flex-row sm:items-end"
        style={{ borderColor: 'var(--hairline)' }}
      >
        <div>
          <p
            className="text-xs tracking-wide"
            style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
          >
            Материалы к роману · Овражная, 14
          </p>
          <h1
            className="mt-3 font-[var(--font-display)] text-4xl font-medium sm:text-5xl"
            style={{ color: 'var(--ink)' }}
          >
            Архив дела
          </h1>
        </div>

        {/* Interactive segmented filter control */}
        <div
          className="inline-flex rounded-sm border p-1"
          style={{
            borderColor: 'var(--hairline)',
            backgroundColor: 'var(--surface)'
          }}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="shrink-0 whitespace-nowrap rounded-sm px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--ink)' : 'transparent',
                  color: active ? 'var(--canvas)' : 'var(--ink-muted)',
                  fontFamily: 'var(--font-mono)'
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Characters */}
      {activeTab === 'characters' && (
        <section className="mt-10 divide-y" style={{ borderColor: 'var(--hairline)' }}>
          {CHARACTERS.map((char) => (
            <article
              key={char.id}
              className="grid gap-4 py-7 sm:grid-cols-12 sm:gap-8"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <div className="sm:col-span-4">
                <h2
                  className="font-[var(--font-display)] text-2xl font-medium"
                  style={{ color: 'var(--ink)' }}
                >
                  {char.name}
                </h2>
                <p
                  className="mt-1 text-xs"
                  style={{
                    color: 'var(--accent)',
                    fontFamily: 'var(--font-mono)'
                  }}
                >
                  Позывной: {char.alias}
                </p>
              </div>
              <div className="sm:col-span-6">
                <p
                  className="text-xs"
                  style={{
                    color: 'var(--ink-subtle)',
                    fontFamily: 'var(--font-mono)'
                  }}
                >
                  {char.role}
                </p>
                <p
                  className="mt-2 text-sm leading-relaxed"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {char.summary}
                </p>
              </div>
              <div className="sm:col-span-2 sm:text-right">
                <span
                  className="text-xs"
                  style={{
                    color: 'var(--ink-subtle)',
                    fontFamily: 'var(--font-mono)'
                  }}
                >
                  {char.firstAppearance}
                </span>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Tab 2: Cold Wallet Ledger */}
      {activeTab === 'ledger' && (
        <section className="mt-10 overflow-x-auto">
          <p className="mb-6 max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
            Избранные переводы из холодного кошелька, иллюстрирующие рост
            авансов и момент, когда экономика доверия дала трещину.
          </p>
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr
                className="border-b text-xs"
                style={{
                  borderColor: 'var(--hairline)',
                  color: 'var(--ink-subtle)',
                  fontFamily: 'var(--font-mono)'
                }}
              >
                <th className="py-3 pr-4 font-normal">Дата</th>
                <th className="py-3 pr-4 font-normal">Получатель</th>
                <th className="py-3 pr-4 text-right font-normal">Сумма (BTC)</th>
                <th className="py-3 pr-4 font-normal">Назначение</th>
                <th className="py-3 font-normal text-right">Состояние</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--hairline)' }}>
              {LEDGER_ENTRIES.map((row) => (
                <tr
                  key={row.id}
                  className="text-sm"
                  style={{ borderColor: 'var(--hairline)' }}
                >
                  <td
                    className="whitespace-nowrap py-4 pr-4 text-xs tabular-nums"
                    style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
                  >
                    {row.date}
                  </td>
                  <td className="py-4 pr-4" style={{ color: 'var(--ink)' }}>
                    {row.recipient}
                  </td>
                  <td
                    className="whitespace-nowrap py-4 pr-4 text-right text-xs font-medium tabular-nums"
                    style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}
                  >
                    {row.amountBtc}
                  </td>
                  <td className="py-4 pr-4 text-sm" style={{ color: 'var(--ink-muted)' }}>
                    {row.purpose}
                  </td>
                  <td
                    className="whitespace-nowrap py-4 text-right text-xs"
                    style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
                  >
                    {row.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Tab 3: Interactive City Node Network SVG */}
      {activeTab === 'network' && (
        <section className="mt-10 grid gap-10 lg:grid-cols-12">
          <div
            className="rounded-sm border p-6 lg:col-span-8"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--hairline)'
            }}
          >
            <svg
              viewBox="0 0 100 100"
              className="h-[360px] w-full sm:h-[420px]"
              role="img"
              aria-label="Схема связей между подвалом и городскими информаторами"
            >
              {/* Connection lines */}
              {CITY_NODES.flatMap((node) =>
                node.connections
                  .filter((targetId) => node.id < targetId)
                  .map((targetId) => {
                    const target = CITY_NODES.find((n) => n.id === targetId);
                    if (!target) return null;
                    const highlighted =
                      selectedNodeId === node.id || selectedNodeId === target.id;
                    return (
                      <line
                        key={`${node.id}-${target.id}`}
                        x1={node.x}
                        y1={node.y}
                        x2={target.x}
                        y2={target.y}
                        stroke={highlighted ? 'var(--accent)' : 'var(--hairline)'}
                        strokeWidth={highlighted ? 0.65 : 0.35}
                        strokeDasharray={node.id === 'bunker' || target.id === 'bunker' ? 'none' : '1.4 1.4'}
                      />
                    );
                  })
              )}

              {/* Nodes */}
              {CITY_NODES.map((node) => {
                const isSelected = node.id === selectedNodeId;
                const isCenter = node.id === 'bunker';
                return (
                  <g
                    key={node.id}
                    onClick={() => setSelectedNodeId(node.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={isCenter ? 3.8 : 2.6}
                      fill={
                        isSelected
                          ? 'var(--accent)'
                          : isCenter
                          ? 'var(--ink)'
                          : 'var(--surface-elevated)'
                      }
                      stroke={isSelected ? 'var(--accent)' : 'var(--ink)'}
                      strokeWidth={0.45}
                    />
                    <text
                      x={node.x}
                      y={node.y - 5.2}
                      textAnchor="middle"
                      fill="var(--ink)"
                      fontSize="3.1"
                      fontFamily="var(--font-mono)"
                      fontWeight={isSelected || isCenter ? '500' : '400'}
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <aside className="flex flex-col justify-center lg:col-span-4">
            <p
              className="text-xs tracking-wide"
              style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}
            >
              Выбранный узел
            </p>
            <h2
              className="mt-2 font-[var(--font-display)] text-3xl font-medium"
              style={{ color: 'var(--ink)' }}
            >
              {selectedNode.label}
            </h2>
            <p
              className="mt-1 text-sm"
              style={{ color: 'var(--ink-muted)' }}
            >
              {selectedNode.role}
            </p>
            <div
              className="my-6 h-px w-full"
              style={{ backgroundColor: 'var(--hairline)' }}
            />
            <p
              className="text-xs"
              style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
            >
              Прямые связи
            </p>
            <ul className="mt-3 space-y-2">
              {selectedNode.connections.map((connId) => {
                const target = CITY_NODES.find((n) => n.id === connId);
                if (!target) return null;
                return (
                  <li key={connId}>
                    <button
                      type="button"
                      onClick={() => setSelectedNodeId(target.id)}
                      className="border-b text-sm transition-opacity hover:opacity-75 cursor-pointer"
                      style={{
                        color: 'var(--ink)',
                        borderColor: 'var(--hairline)'
                      }}
                    >
                      {target.label} — {target.role}
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>
        </section>
      )}
    </main>
  );
}
